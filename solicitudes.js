/* Solicitudes con formulario, guardadas en Supabase (copia sin publicar).
   «Solicitar tutoría» y «Solicitar entrega atrasada» abren un formulario que pide solo apellidos y nombres y correo UTE;
   asignatura, ruta (sesión), tipo y tema o entrega van puestos solos. En la entrega atrasada, el motivo y el certificado
   (IESS o centro médico de la universidad, foto o PDF) son obligatorios; el archivo va a un bucket privado. En la tutoría pide también «Tu inquietud o pregunta sobre el tema» (columna mensaje).
   La solicitud se guarda en public.solicitudes y la ve el docente en su app. Ya no se usa Outlook.
   Al enviar se muestra un comprobante (RD- + 8 primeros caracteres del id, igual que la columna «comprobante» de la base) con botón para descargarlo en PDF; no se envía correo.
   ACTIVO: false → el formulario se abre pero avisa que aún no está activo y no envía nada.
   PRUEBA: true marca cada solicitud como de prueba («PRUEBA · » en el nombre y «[PRUEBA]» en el mensaje). Tabla compartida del proyecto «rutas-asignaturas» (esquema del canal rutas-docente). */
var SOLICITUDES = { ACTIVO: true, PRUEBA: false, URL: 'https://xmhlgstretuuusgwexgz.supabase.co', CLAVE: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhtaGxnc3RyZXR1dXVzZ3dleGd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5Mzk1NzUsImV4cCI6MjExMzUxNTU3NX0.KtGDAhxUw4xJvDD9tuZztD_kGd_lKxF0aeYnoF--tGI', ASIGNATURA: 'Dirección de Arte', BUCKET: 'certificados' };
(function () {
  var S = SOLICITUDES, MAXMB = 5;
  var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var css = '#solf{position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.82);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px}' +
    '#solf form{background:#0b0b0b;color:#f2f2f2;border:2px solid #f2f2f2;max-width:560px;width:100%;padding:20px 20px 16px;font:16px/1.5 Archivo,system-ui,sans-serif}' +
    '#solf h3{margin:0 0 4px;font-size:22px}#solf .fx{font-size:14px;color:#a8a8a8;margin:0 0 6px}' +
    '#solf dl{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;margin:10px 0 4px;font-size:15px}#solf dt{color:#a8a8a8}#solf dd{margin:0;font-weight:700;overflow-wrap:anywhere}#solf dl.comp{font-size:14px;gap:4px 12px}#solf dl.comp dd{font-weight:600}' +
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

  // Envía la fila con su propio id; si la base responde 409 (id repetido), reintenta con otro id.
  function insertar(fila, quedan) {
    return fetch(S.URL.replace(/\/$/, '') + '/rest/v1/solicitudes', {
      method: 'POST', headers: { apikey: S.CLAVE, Authorization: 'Bearer ' + S.CLAVE, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(fila)
    }).then(function (r) {
      if (r.status === 409 && quedan > 1) { fila.id = uuid(); return insertar(fila, quedan - 1); }
      return r;
    });
  }

  /* ---- Comprobante: número RD-XXXXXXXX (igual que la columna «comprobante» de la base), pantalla y PDF A4 sin librerías ni red. ---- */
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = (window.crypto && crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(1))[0] : Math.random() * 256) & 15; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }
  var numero = function (id) { return 'RD-' + String(id).replace(/-/g, '').slice(0, 8).toUpperCase(); };
  var NOTA = 'Este comprobante confirma que tu solicitud llegó a la bandeja del profesor. No es una aprobación: el profesor la revisa y te responde. Guárdalo por si necesitas el número.';
  function datosComp(fila, info, cuando, at) {
    var fecha = cuando.toLocaleString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    var d = [['Comprobante N.º', numero(fila.id)], ['Fecha y hora', fecha], ['Tipo', at ? 'Entrega atrasada' : 'Tutoría'], ['Asignatura', fila.asignatura],
      ['Ruta', fila.ruta ? 'Ruta ' + fila.ruta : 'Sin ruta'], ['Estudiante', info.nombre], ['Correo UTE', info.correo]];
    if (at) { d.push(['Entrega', fila.entrega || '']); d.push(['Motivo', info.motivo]); d.push(['Certificado emitido por', info.emisor]); d.push(['Certificado', fila.adjunto ? 'Adjuntado (solo lo ve el profesor)' : 'No adjuntado']); }
    else { d.push(['Tema', fila.tema || '']); d.push(['Inquietud o pregunta', info.motivo]); }
    return d;
  }
  // PDF mínimo: Helvetica con WinAnsi (acentos y ñ), tamaño A4, franja azul UTE.
  function pdf(titulo, datos, nota) {
    var W = { 0x2013: 0x96, 0x2014: 0x97, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2026: 0x85, 0x20AC: 0x80 };
    var win = function (t) { return Array.from(String(t).normalize('NFC')).map(function (ch) { var c = ch.codePointAt(0); return String.fromCharCode(c < 0x80 || (c >= 0xA0 && c <= 0xFF) ? c : W[c] || 0x3F); }).join(''); };
    var lit = function (t) { return '(' + win(t).replace(/[\\()]/g, function (m) { return '\\' + m; }).replace(/[\r\n\t]/g, ' ') + ')'; };
    var parte = function (t, tam, ancho) { var max = Math.floor(ancho / (tam * 0.52)), out = []; String(t).split(/\n+/).forEach(function (par) { var l = ''; par.split(/\s+/).forEach(function (w) { while (w.length > max) { if (l) { out.push(l); l = ''; } out.push(w.slice(0, max)); w = w.slice(max); } if ((l + ' ' + w).trim().length > max && l) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); }); if (l) out.push(l); }); return out.length ? out : ['']; };
    var c = '', y;
    var txt = function (x, yy, t, tam, neg, col) { c += (col || '0.14 0.22 0.27') + ' rg BT /' + (neg ? 'F2' : 'F1') + ' ' + tam + ' Tf ' + x + ' ' + yy + ' Td ' + lit(t) + ' Tj ET\n'; };
    c += '0 0.369 0.624 rg 0 790 595 52 re f\n'; txt(40, 810, 'UNIVERSIDAD UTE  |  DISEÑO GRÁFICO', 12, true, '1 1 1');
    y = 750; txt(40, y, titulo, 20, true, '0.09 0.23 0.31'); y -= 30;
    for (var i = 0; i < datos.length; i++) {
      var k = datos[i][0], lineas = parte(datos[i][1], 11, 340);
      if (y - lineas.length * 15 < 110) { lineas = lineas.slice(0, Math.max(1, Math.floor((y - 110) / 15))); lineas[lineas.length - 1] += ' …'; }
      txt(40, y, k, 10, true, '0.29 0.36 0.4');
      lineas.forEach(function (l, j) { txt(210, y - j * 15, l, 11, j === 0 && k === 'Comprobante N.º'); });
      y -= lineas.length * 15 + 8; c += '0.85 0.88 0.9 RG 0.5 w 40 ' + (y + 4) + ' m 555 ' + (y + 4) + ' l S\n'; y -= 6;
      if (y < 120) break;
    }
    y -= 10; parte(nota, 9, 515).forEach(function (l) { txt(40, y, l, 9, false, '0.29 0.36 0.4'); y -= 13; });
    var objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      '<< /Length ' + c.length + ' >>\nstream\n' + c + 'endstream'];
    var s = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', pos = [];
    objs.forEach(function (o, i) { pos.push(s.length); s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var xref = s.length; s += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + pos.map(function (p) { return String(p).padStart(10, '0') + ' 00000 n \n'; }).join('');
    s += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    var b = new Uint8Array(s.length); for (var n = 0; n < s.length; n++) b[n] = s.charCodeAt(n) & 255;
    return new Blob([b], { type: 'application/pdf' });
  }
  function comprobante(f, fila, info, cuando, at) {
    var datos = datosComp(fila, info, cuando, at);
    f.innerHTML = '<h3>Listo, tu solicitud llegó' + (S.PRUEBA ? '<span class="pr">PRUEBA</span>' : '') + '</h3>' +
      '<p class="fx">El profesor la ve en su bandeja de ' + esc(S.ASIGNATURA) + (fila.ruta ? ', en la Ruta ' + esc(fila.ruta) : '') + '.' + (fila.adjunto ? ' El certificado quedó adjunto y solo lo ve el profesor.' : '') + ' Guarda tu comprobante.</p>' +
      '<dl class="comp">' + datos.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>' +
      '<p class="fx">' + esc(NOTA) + '</p>' +
      '<div class="bt"><button type="button" class="ok" data-comp>Descargar comprobante (PDF)</button><button type="button" data-x>Cerrar</button></div>';
    f.querySelector('[data-comp]').addEventListener('click', function () {
      var a = document.createElement('a'); a.href = URL.createObjectURL(pdf((S.PRUEBA ? 'PRUEBA · ' : '') + 'Comprobante de solicitud', datos, NOTA)); a.download = 'Comprobante ' + numero(fila.id) + '.pdf';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
    });
  }
  window.SOL_COMPROBANTE = { numero: numero, datos: datosComp, pdf: pdf };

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
      var fila = { id: uuid(), asignatura: S.ASIGNATURA, tipo: d.tipo, ruta: d.ruta, nombre: ((S.PRUEBA ? 'PRUEBA · ' : '') + nom).slice(0, 120), correo: cor };
      if (at) { fila.entrega = d.entrega.slice(0, 120); fila.mensaje = (pr + 'Certificado: ' + g('justificacion').value + '. Motivo: ' + g('mensaje').value.trim()).slice(0, 1000); }
      else { fila.tema = d.tema.slice(0, 200); fila.mensaje = (pr + g('mensaje').value.trim()).slice(0, 1000); }
      var b = f.querySelector('button.ok'); b.disabled = true; msg.className = 'msg'; msg.textContent = file ? 'Subiendo el certificado…' : 'Enviando…';
      (file ? subir(file) : Promise.resolve(null)).then(function (ruta) {
        if (ruta) fila.adjunto = ruta;
        msg.textContent = 'Enviando…';
        return insertar(fila, 3);
      }).then(function (r) {
        if (r.status === 401 || r.status === 403) { var e = new Error('inscrito'); e.inscrito = true; throw e; }
        if (!r.ok) throw new Error(r.status);
        var info = { nombre: nom, correo: cor, motivo: g('mensaje').value.trim(), emisor: at ? g('justificacion').value : '' };
        comprobante(f, fila, info, new Date(), at);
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
