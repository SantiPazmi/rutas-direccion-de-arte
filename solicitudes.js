/* Solicitudes con formulario, guardadas en Supabase (copia sin publicar).
   «Solicitar tutoría» y «Solicitar entrega atrasada» abren un formulario que pide solo apellidos y nombres y correo UTE;
   asignatura, ruta (sesión), tipo y tema o entrega van puestos solos. En la entrega atrasada, el motivo y el certificado
   (IESS o centro médico de la universidad, foto o PDF) son obligatorios; el archivo va a un bucket privado. En la tutoría pide también «Tu inquietud o pregunta sobre el tema» (columna mensaje).
   La solicitud se guarda en public.solicitudes y la ve el docente en su app. Ya no se usa Outlook.
   ACTIVO: false → el formulario se abre pero avisa que aún no está activo y no envía nada.
   PRUEBA: true marca cada solicitud como de prueba («PRUEBA · » en el nombre y «[PRUEBA]» en el mensaje). Tabla compartida del proyecto «rutas-asignaturas» (esquema del canal rutas-docente). */
var SOLICITUDES = { ACTIVO: true, PRUEBA: false, URL: 'https://xmhlgstretuuusgwexgz.supabase.co', CLAVE: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhtaGxnc3RyZXR1dXVzZ3dleGd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5Mzk1NzUsImV4cCI6MjExMzUxNTU3NX0.KtGDAhxUw4xJvDD9tuZztD_kGd_lKxF0aeYnoF--tGI', ASIGNATURA: 'Dirección de Arte', BUCKET: 'certificados' };
(function () {
  var S = SOLICITUDES, MAXMB = 5;
  var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var css = '#solf{position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.82);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px}' +
    '#solf form{background:#0b0b0b;color:#f2f2f2;border:2px solid #f2f2f2;max-width:560px;width:100%;padding:20px 20px 16px;font:16px/1.5 Archivo,system-ui,sans-serif}' +
    '#solf h3{margin:0 0 4px;font-size:22px}#solf .fx{font-size:14px;color:#a8a8a8;margin:0 0 6px}' +
    '#solf dl{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;margin:10px 0 4px;font-size:15px}#solf dt{color:#a8a8a8}#solf dd{margin:0;font-weight:700}' +
    '#solf label{display:block;font-weight:700;font-size:14px;margin:12px 0 0}#solf label small{font-weight:400;color:#a8a8a8}' +
    '#solf input,#solf select,#solf textarea{display:block;width:100%;margin-top:5px;padding:9px 11px;font:inherit;color:#f2f2f2;background:#000;border:2px solid #f2f2f2;border-radius:0}' +
    '#solf input[type=file]{border-style:dashed;font-size:14px}#solf textarea{min-height:80px}' +
    '#solf .bt{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;align-items:center}' +
    '#solf button{display:inline-block;border:2px solid #f2f2f2;border-radius:999px;padding:7px 16px;font:inherit;font-weight:800;cursor:pointer;background:transparent;color:#f2f2f2}' +
    '#solf button.ok{background:#ffd400;border-color:#ffd400;color:#0b0b0b}#solf .msg{margin:12px 0 0;font-size:14px}#solf .err{color:#ff6b81}' +
    '#solf .pr{display:inline-block;background:#ff2d4f;color:#fff;font-size:12px;font-weight:800;padding:1px 8px;margin-left:8px;vertical-align:middle}';

  // Sin Outlook ni «Copiar texto» en esta versión: se quitan los restos que agrega rutas-estado.js.
  function limpiar() {
    document.querySelectorAll('#entregas button.atc').forEach(function (b) { b.remove(); });
    document.querySelectorAll('#entregas .atrn').forEach(function (p) { if (!p.closest('.ent')) return; p.textContent = 'Se abre un formulario: solo escribes tus apellidos, nombres y correo UTE.'; });
    document.querySelectorAll('#entregas a.atr, a.tutb').forEach(function (a) { a.setAttribute('href', '#solicitar'); a.removeAttribute('target'); });
  }
  limpiar();

  function datosBoton(a) {
    if (a.classList.contains('tutb')) {
      var n = +(document.body.getAttribute('data-ruta') || 0) || null;
      var h = document.querySelector('main h2'), titulo = h ? h.textContent.trim() : '';
      return { tipo: 'tutoria', ruta: n, tema: 'Ruta ' + n + (titulo ? ': ' + titulo : '') };
    }
    var c = a.closest('.ent');
    return { tipo: 'atrasada', ruta: c ? (+c.getAttribute('data-r') || null) : null, entrega: a.getAttribute('data-e') || '' };
  }

  function subir(file) {
    var limpio = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').slice(-60);
    var ruta = 'direccion-de-arte/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '-' + limpio;
    return fetch(S.URL.replace(/\/$/, '') + '/storage/v1/object/' + S.BUCKET + '/' + ruta, {
      method: 'POST', headers: { apikey: S.CLAVE, Authorization: 'Bearer ' + S.CLAVE, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' }, body: file
    }).then(function (r) { if (!r.ok) throw new Error('adjunto ' + r.status); return ruta; });
  }

  function abrir(d) {
    if (!document.getElementById('solf-css')) { var st = document.createElement('style'); st.id = 'solf-css'; st.textContent = css; document.head.appendChild(st); }
    var at = d.tipo === 'atrasada';
    var w = document.createElement('div'); w.id = 'solf'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = '<form novalidate><h3>' + (at ? 'Solicitar entrega atrasada' : 'Solicitar tutoría') + (S.PRUEBA ? '<span class="pr">PRUEBA</span>' : '') + '</h3>' +
      '<p class="fx">' + (at ? 'Escribe tus datos y el motivo, y sube el certificado.' : 'Escribe tus datos y tu inquietud.') + ' Lo demás ya va puesto y le llega al profesor.</p>' +
      '<dl><dt>Asignatura</dt><dd>' + esc(S.ASIGNATURA) + '</dd><dt>Sesión</dt><dd>Ruta ' + esc(d.ruta) + '</dd><dt>Solicitud</dt><dd>' + (at ? 'Entrega atrasada' : 'Tutoría') + '</dd>' +
      '<dt>' + (at ? 'Tarea' : 'Tema') + '</dt><dd>' + esc(at ? d.entrega : d.tema) + '</dd></dl>' +
      '<label>Apellidos y nombres<input name="nombre" required minlength="3" maxlength="120" autocomplete="name"></label>' +
      '<label>Correo UTE (el de Moodle)<input name="correo" type="email" required maxlength="120" placeholder="usuario@ute.edu.ec" autocomplete="email"></label>' +
      (at ? '<label>Motivo<textarea name="mensaje" required maxlength="1000"></textarea></label>' +
        '<label>Certificado emitido por<select name="justificacion" required><option value="">Elige uno</option><option>Centro médico de la universidad</option><option>IESS</option></select></label>' +
        '<label>Certificado <small>(foto o PDF, hasta ' + MAXMB + ' MB; solo lo ve el profesor)</small><input name="adjunto" type="file" required accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" capture="environment"></label>'
        : '<label>Tu inquietud o pregunta sobre el tema<textarea name="mensaje" required maxlength="1000" placeholder="Por ejemplo: cómo se maneja una herramienta del programa, o entender mejor un concepto de la ruta."></textarea></label>') +
      '<div class="bt"><button class="ok" type="submit">Enviar solicitud</button><button type="button" data-x>Cancelar</button></div>' +
      '<p class="msg" aria-live="polite"></p></form>';
    document.body.appendChild(w);
    var f = w.querySelector('form'), msg = w.querySelector('.msg');
    var g = function (n) { return f.querySelector('[name=' + n + ']'); };
    var cerrar = function () { w.remove(); };
    w.addEventListener('click', function (e) { if (e.target === w || (e.target.hasAttribute && e.target.hasAttribute('data-x'))) cerrar(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { cerrar(); document.removeEventListener('keydown', k); } });
    g('nombre').focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var nom = g('nombre').value.trim().replace(/\s+/g, ' '), cor = g('correo').value.trim().toLowerCase();
      var file = at && g('adjunto').files && g('adjunto').files[0];
      var fallo = nom.length < 3 ? 'Escribe tus apellidos y nombres.' :
        !/^[^\s@]+@ute\.edu\.ec$/.test(cor) ? 'Usa tu correo UTE (termina en @ute.edu.ec).' :
        !g('mensaje').value.trim() ? (at ? 'Escribe el motivo.' : 'Cuéntale al profesor tu inquietud o pregunta.') :
        at && !g('justificacion').value ? 'Elige quién emitió el certificado.' :
        at && !file ? 'Adjunta el certificado (foto o PDF).' :
        file && file.size > MAXMB * 1048576 ? 'El certificado pesa más de ' + MAXMB + ' MB.' :
        file && !/\.(pdf|jpe?g|png)$/i.test(file.name) ? 'El certificado debe ser PDF, JPG o PNG.' : '';
      if (fallo) { msg.className = 'msg err'; msg.textContent = fallo; return; }
      if (!S.ACTIVO || !S.URL || !S.CLAVE) { msg.className = 'msg err'; msg.textContent = 'Las solicitudes en línea todavía no están activas.'; return; }
      var pr = S.PRUEBA ? '[PRUEBA] ' : '';
      var fila = { asignatura: S.ASIGNATURA, tipo: d.tipo, ruta: d.ruta, nombre: ((S.PRUEBA ? 'PRUEBA · ' : '') + nom).slice(0, 120), correo: cor };
      if (at) { fila.entrega = d.entrega.slice(0, 120); fila.mensaje = (pr + 'Certificado: ' + g('justificacion').value + '. Motivo: ' + g('mensaje').value.trim()).slice(0, 1000); }
      else { fila.tema = d.tema.slice(0, 200); fila.mensaje = (pr + g('mensaje').value.trim()).slice(0, 1000); }
      var b = f.querySelector('button.ok'); b.disabled = true; msg.className = 'msg'; msg.textContent = file ? 'Subiendo el certificado…' : 'Enviando…';
      (file ? subir(file) : Promise.resolve(null)).then(function (ruta) {
        if (ruta) fila.adjunto = ruta;
        msg.textContent = 'Enviando…';
        return fetch(S.URL.replace(/\/$/, '') + '/rest/v1/solicitudes', {
          method: 'POST', headers: { apikey: S.CLAVE, Authorization: 'Bearer ' + S.CLAVE, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(fila)
        });
      }).then(function (r) {
        if (r.status === 401 || r.status === 403) { var e = new Error('inscrito'); e.inscrito = true; throw e; }
        if (!r.ok) throw new Error(r.status);
        f.innerHTML = '<h3>Solicitud enviada' + (S.PRUEBA ? '<span class="pr">PRUEBA</span>' : '') + '</h3><p>El profesor la verá en su app, con tu nombre, tu correo y la ' + (at ? 'tarea' : 'ruta') + '.' + (fila.adjunto ? ' El certificado quedó adjunto y solo lo ve el profesor.' : '') + '</p>' +
          '<div class="bt"><button type="button" class="ok" data-x>Listo</button></div>';
      }).catch(function (e) { b.disabled = false; msg.className = 'msg err'; msg.textContent = e && e.inscrito ? 'Usa el correo UTE con el que estás inscrito en Moodle en esta asignatura. Si ese es tu correo, avísale al profesor.' : 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.'; });
    });
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a.tutb, #entregas a.atr');
    if (!a) return;
    ev.preventDefault();
    abrir(datosBoton(a));
  });
})();
