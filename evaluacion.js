/* Evaluación formativa (autoevaluación y coevaluación del estudiante, y su reporte final) · APAGADO.
   Con ACTIVO: false la página solo avisa que la evaluación en línea aún no está activa y no se conecta a nada.
   Para activarla: misma URL y clave pública de Supabase que solicitudes.js, ACTIVO: true y PRUEBA: false.
   Tabla, reglas y la función mi_reporte: docente/supabase/evaluaciones.sql. Rúbricas: evaluacion-datos.js. */
var EVALUACION = { ACTIVO: true, PRUEBA: false, URL: 'https://xmhlgstretuuusgwexgz.supabase.co', CLAVE: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhtaGxnc3RyZXR1dXVzZ3dleGd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5Mzk1NzUsImV4cCI6MjExMzUxNTU3NX0.KtGDAhxUw4xJvDD9tuZztD_kGd_lKxF0aeYnoF--tGI', ASIGNATURA: 'Dirección de Arte', MODO: 'contrato' };
/* MODO 'contrato': base compartida «rutas-asignaturas» (contrato del canal rutas-docente): el estudiante solo envía su auto y su coevaluación
   con su correo UTE de Moodle; no inicia sesión ni lee resultados. El reporte final lo descarga el profesor. MODO 'sesion': diseño anterior con código por correo. */
(function () {
  var E = EVALUACION, R = window.RUBRICAS, $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var raiz = $('#eval'); if (!raiz || !R) return;
  var ruta = +(new URLSearchParams(location.search).get('ruta') || 24);
  var cierre = R.cierres.filter(function (c) { return c.ruta === ruta; })[0] || R.cierres[0];
  var NOTA = cierre.nota, KEY = 'eval-sesion';
  var base = (E.URL || '').replace(/\/$/, '');
  var S = null; try { S = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
  var guardaS = function () { sessionStorage.setItem(KEY, JSON.stringify(S)); };
  $('#eval-titulo').textContent = 'Evaluación formativa · Nota ' + NOTA;
  $('#eval-sub').textContent = 'Ruta ' + cierre.ruta + ' · ' + cierre.nombre;

  // Criterios de cada rúbrica, aplanados en el orden de guardado.
  function itemsDe(tipo) {
    if (tipo === 'auto') return R.autoevaluacion.secciones;
    if (tipo === 'hetero') return R.heteroevaluacion.secciones;
    var g = [{ seccion: R.coevaluacion.generales.seccion, items: R.coevaluacion.generales.items.map(function (x) { return { texto: x.criterio + ': ' + x.texto }; }) }];
    var esp = (R.coevaluacion.por_nota && R.coevaluacion.por_nota[NOTA]) || (NOTA === R.coevaluacion.especificos.solo_nota || E.MODO === 'contrato' ? R.coevaluacion.especificos : null);
    if (esp) g.push({ seccion: esp.seccion, items: esp.items.map(function (x) { return { texto: x.criterio + ': ' + x.texto }; }) });
    return g;
  }
  var total = function (secs) { return secs.reduce(function (a, s) { return a + s.items.length; }, 0); };
  var PESO = { hetero: 6, auto: 2, co: 2 };

  function api(ruta, op) {
    op = op || {}; op.headers = Object.assign({ apikey: E.CLAVE, Authorization: 'Bearer ' + (S && S.token || E.CLAVE), 'Content-Type': 'application/json' }, op.headers || {});
    return fetch(base + ruta, op).then(function (r) {
      if (r.status === 401) { S = null; sessionStorage.removeItem(KEY); pinta(); throw new Error('Tu sesión venció. Vuelve a ingresar.'); }
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { var e = new Error(j.message || ('Error ' + r.status)); e.status = r.status; throw e; });
      return r.status === 204 || r.status === 201 ? null : r.json();
    });
  }

  function pinta(html) { raiz.innerHTML = html || ''; if (!html) inicio(); }

  function inicio() {
    if (!E.ACTIVO || !base || !E.CLAVE) { raiz.innerHTML = '<div class="box"><h3>La evaluación en línea todavía no está activa</h3><p>Cuando el profesor la active, aquí harás tu autoevaluación y la coevaluación de un compañero, y podrás descargar tu reporte.</p></div>'; return; }
    if (E.MODO === 'contrato') return cInicio();
    if (!S || !S.token) return ingreso();
    tablero();
  }

  function ingreso() {
    raiz.innerHTML = '<form class="box" id="f-correo" novalidate><h3>Ingresa con tu correo UTE</h3><p>Te llega un código a tu correo institucional.</p>' +
      '<label>Apellidos y nombres<input name="nombre" required minlength="3" maxlength="120" autocomplete="name"></label>' +
      '<label>Correo UTE<input name="correo" type="email" required placeholder="usuario@ute.edu.ec" autocomplete="email"></label>' +
      '<div class="bt"><button class="ok" type="submit">Enviarme el código</button></div><p class="msg" aria-live="polite"></p></form>';
    var f = $('#f-correo'), m = $('.msg', f);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nom = $('[name=nombre]', f).value.trim().replace(/\s+/g, ' '), cor = $('[name=correo]', f).value.trim().toLowerCase();
      if (nom.length < 3) { m.className = 'msg err'; m.textContent = 'Escribe tus apellidos y nombres.'; return; }
      if (!/^[^\s@]+@ute\.edu\.ec$/.test(cor)) { m.className = 'msg err'; m.textContent = 'Usa tu correo UTE (termina en @ute.edu.ec).'; return; }
      m.className = 'msg'; m.textContent = 'Enviando el código…';
      api('/auth/v1/otp', { method: 'POST', body: JSON.stringify({ email: cor, create_user: true }) }).then(function () {
        raiz.innerHTML = '<form class="box" id="f-codigo" novalidate><h3>Escribe el código</h3><p>Lo enviamos a ' + esc(cor) + '. Revisa también la carpeta de correo no deseado.</p>' +
          '<label>Código<input name="codigo" inputmode="numeric" autocomplete="one-time-code" required maxlength="10"></label>' +
          '<div class="bt"><button class="ok" type="submit">Entrar</button><button type="button" data-volver>Cambiar correo</button></div><p class="msg" aria-live="polite"></p></form>';
        var g = $('#f-codigo'), m2 = $('.msg', g);
        $('[data-volver]', g).addEventListener('click', ingreso);
        g.addEventListener('submit', function (e2) {
          e2.preventDefault(); m2.className = 'msg'; m2.textContent = 'Verificando…';
          api('/auth/v1/verify', { method: 'POST', body: JSON.stringify({ type: 'email', email: cor, token: $('[name=codigo]', g).value.trim() }) })
            .then(function (j) { S = { token: j.access_token, correo: cor, nombre: nom }; guardaS(); tablero(); })
            .catch(function () { m2.className = 'msg err'; m2.textContent = 'El código no es válido o ya venció.'; });
        });
      }).catch(function () { m.className = 'msg err'; m.textContent = 'No se pudo enviar el código. Inténtalo de nuevo.'; });
    });
  }

  function tablero() {
    raiz.innerHTML = '<p class="mut">Cargando…</p>';
    var q = '?select=id,tipo,evaluado_correo,evaluado_nombre,puntaje,maximo&asignatura=eq.' + encodeURIComponent(E.ASIGNATURA) + '&nota=eq.' + NOTA + '&evaluador_correo=eq.' + encodeURIComponent(S.correo);
    Promise.all([api('/rest/v1/evaluaciones' + q), api('/rest/v1/rpc/mi_reporte', { method: 'POST', body: JSON.stringify({ p_asignatura: E.ASIGNATURA, p_nota: NOTA }) })])
      .then(function (r) {
        var mias = r[0] || [], rep = r[1] || [];
        var auto = mias.filter(function (x) { return x.tipo === 'auto'; })[0];
        var cos = mias.filter(function (x) { return x.tipo === 'co'; });
        var got = {}; rep.forEach(function (x) { got[x.tipo] = x; });
        var listo = !!(got.auto && got.co && got.hetero);
        var ck = function (b, t, d) { return '<li class="' + (b ? 'si' : 'no') + '"><b>' + (b ? '✓' : '○') + '</b> ' + t + (d ? ' <span class="mut">· ' + d + '</span>' : '') + '</li>'; };
        raiz.innerHTML = (E.PRUEBA ? '<p class="pr">PRUEBA · estas evaluaciones se guardan marcadas como prueba</p>' : '') +
          '<p class="mut">' + esc(S.nombre) + ' · ' + esc(S.correo) + ' · <a href="#" data-salir>Salir</a></p>' +
          '<div class="box"><h3>Tu avance en la Nota ' + NOTA + '</h3><ul class="ck">' +
          ck(!!auto, 'Autoevaluación hecha') +
          ck(!!got.co, 'Coevaluación recibida', got.co ? '' : 'la hace un compañero') +
          ck(!!got.hetero, 'Heteroevaluación del profesor', got.hetero ? '' : 'la hace el profesor') +
          '</ul><p class="mut">Coevaluaciones que hiciste: ' + cos.length + (cos.length ? ' (' + cos.map(function (c) { return esc(c.evaluado_nombre || c.evaluado_correo); }).join(', ') + ')' : '') + '</p>' +
          '<div class="bt">' + (auto ? '<button type="button" data-editar="' + esc(auto.id) + '">Corregir mi autoevaluación</button>' : '<button class="ok" type="button" data-hacer="auto">Hacer mi autoevaluación</button>') +
          '<button type="button" class="' + (auto ? 'ok' : '') + '" data-hacer="co">Coevaluar a un compañero</button>' +
          '<button type="button" data-reporte ' + (listo ? '' : 'disabled title="Se habilita cuando las tres están hechas"') + '>Ver y descargar mi reporte</button></div>' +
          (listo ? '' : '<p class="mut small">El reporte se habilita cuando las tres casillas están marcadas.</p>') + '</div>';
        raiz.onclick = function (ev) {
          var t = ev.target;
          if (t.hasAttribute('data-salir')) { ev.preventDefault(); S = null; sessionStorage.removeItem(KEY); inicio(); }
          else if (t.hasAttribute('data-hacer')) formulario(t.getAttribute('data-hacer'));
          else if (t.hasAttribute('data-editar')) formulario('auto', t.getAttribute('data-editar'));
          else if (t.hasAttribute('data-reporte') && listo) reporte(got);
        };
      }).catch(function (e) { raiz.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; });
  }

  function formulario(tipo, editarId) {
    var secs = itemsDe(tipo), n = total(secs), max = n * 3, k = 0;
    var tit = tipo === 'auto' ? R.autoevaluacion.titulo : R.coevaluacion.titulo;
    var h = '<form class="box" id="f-eval" novalidate><h3>' + esc(tit) + (E.PRUEBA ? ' <span class="pr">PRUEBA</span>' : '') + '</h3>' +
      (tipo === 'co' ? '<p>' + esc(R.coevaluacion.instruccion) + '</p><label>Apellidos y nombres del compañero que evalúas<input name="ev_nombre" required minlength="3" maxlength="120"></label><label>Su correo UTE<input name="ev_correo" type="email" required placeholder="usuario@ute.edu.ec"></label>' : '<p>Elige el nivel que mejor te describe en cada aspecto.</p>') +
      '<p class="mut small">' + R.escala.map(function (e) { return e.valor + ' = ' + esc(e.nombre); }).join(' · ') + '</p>';
    secs.forEach(function (s) {
      h += '<fieldset><legend>' + esc(s.seccion) + '</legend>';
      s.items.forEach(function (it) {
        h += '<div class="it"><p>' + esc(it.texto) + '</p><div class="niv" role="radiogroup">' + R.escala.map(function (e) {
          return '<label title="' + esc(e.nombre + ': ' + e.detalle) + '"><input type="radio" name="c' + k + '" value="' + e.valor + '" required> ' + e.valor + '</label>';
        }).join('') + '</div></div>'; k++;
      });
      h += '</fieldset>';
    });
    if (tipo === 'co') R.coevaluacion.comentarios.forEach(function (c) { h += '<label>' + esc(c.texto) + '<textarea name="' + c.campo + '" maxlength="600"></textarea></label>'; });
    h += '<p class="tot" aria-live="polite">Puntaje: 0 de ' + max + '</p><div class="bt"><button class="ok" type="submit">Guardar</button><button type="button" data-volver>Volver</button></div><p class="msg" aria-live="polite"></p></form>';
    raiz.innerHTML = h;
    var f = $('#f-eval'), m = $('.msg', f);
    var lee = function () { var v = []; for (var i = 0; i < n; i++) { var x = $('input[name=c' + i + ']:checked', f); v.push(x ? +x.value : null); } return v; };
    f.addEventListener('change', function () { var v = lee(), p = v.reduce(function (a, b) { return a + (b || 0); }, 0), hechas = v.filter(function (x) { return x !== null; }).length;
      $('.tot', f).textContent = 'Puntaje: ' + p + ' de ' + max + ' · aporta ' + (p * PESO[tipo] / max).toFixed(2) + ' de ' + PESO[tipo] + ' puntos a la nota' + (hechas < n ? ' · faltan ' + (n - hechas) + ' aspectos' : ''); });
    $('[data-volver]', f).addEventListener('click', tablero);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = lee();
      if (v.indexOf(null) >= 0) { m.className = 'msg err'; m.textContent = 'Falta elegir el nivel en ' + v.filter(function (x) { return x === null; }).length + ' aspectos.'; return; }
      var fila = { asignatura: E.ASIGNATURA, nota: NOTA, ruta: cierre.ruta, tipo: tipo, evaluador_correo: S.correo, evaluador_nombre: S.nombre,
        evaluado_correo: S.correo, evaluado_nombre: S.nombre, respuestas: v, puntaje: v.reduce(function (a, b) { return a + b; }, 0), maximo: max, prueba: !!E.PRUEBA };
      if (tipo === 'co') {
        var ec = $('[name=ev_correo]', f).value.trim().toLowerCase(), en = $('[name=ev_nombre]', f).value.trim().replace(/\s+/g, ' ');
        if (en.length < 3) { m.className = 'msg err'; m.textContent = 'Escribe el nombre del compañero.'; return; }
        if (!/^[^\s@]+@ute\.edu\.ec$/.test(ec)) { m.className = 'msg err'; m.textContent = 'Escribe el correo UTE del compañero.'; return; }
        if (ec === S.correo) { m.className = 'msg err'; m.textContent = 'La coevaluación es para un compañero, no para ti.'; return; }
        fila.evaluado_correo = ec; fila.evaluado_nombre = en; fila.comentarios = {};
        R.coevaluacion.comentarios.forEach(function (c) { fila.comentarios[c.campo] = $('[name=' + c.campo + ']', f).value.trim(); });
      }
      m.className = 'msg'; m.textContent = 'Guardando…';
      var hecho = editarId
        ? api('/rest/v1/evaluaciones?id=eq.' + encodeURIComponent(editarId), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ respuestas: fila.respuestas, puntaje: fila.puntaje }) })
        : api('/rest/v1/evaluaciones', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(fila) });
      hecho.then(tablero).catch(function (e) { m.className = 'msg err'; m.textContent = e.status === 409 ? 'Ya evaluaste a esa persona en esta nota.' : 'No se pudo guardar: ' + e.message; });
    });
  }

  function reporte(got) {
    var fila = function (t, nom) { var g = got[t], aporte = g.puntaje * PESO[t] / g.maximo; return { t: t, nom: nom, peso: PESO[t] * 10, p: g.puntaje, max: g.maximo, n: g.cuantas, aporte: aporte }; };
    var filas = [fila('hetero', 'Heteroevaluación'), fila('auto', 'Autoevaluación'), fila('co', 'Coevaluación')];
    var nota = filas.reduce(function (a, f) { return a + f.aporte; }, 0);
    var fmt = function (x) { return (Math.round(x * 100) / 100).toFixed(2); };
    var det = function (t, secs) {
      var v = got[t].respuestas || [], k = 0, h = '<h3>' + (t === 'hetero' ? 'Heteroevaluación' : t === 'auto' ? 'Autoevaluación' : 'Coevaluación' + (got.co.cuantas > 1 ? ' (promedio de ' + got.co.cuantas + ')' : '')) + '</h3><table class="det">';
      secs.forEach(function (s) { h += '<tr class="sec"><th colspan="2">' + esc(s.seccion) + '</th></tr>'; s.items.forEach(function (it) { h += '<tr><td>' + esc(it.texto) + '</td><td class="n">' + (v[k] == null ? '—' : fmt(+v[k]).replace(/\.00$/, '')) + '</td></tr>'; k++; }); });
      return h + '</table>';
    };
    var hoy = new Date().toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'long', year: 'numeric' });
    raiz.innerHTML = '<div class="bt noimp"><button class="ok" type="button" data-pdf>Descargar en PDF</button><button type="button" data-volver>Volver</button></div>' +
      '<p class="mut small noimp">Se abre la ventana de impresión: elige «Guardar como PDF».</p>' +
      '<article id="reporte"' + (E.PRUEBA ? ' class="prueba"' : '') + '><header><img src="logo-ute.png" alt="Universidad UTE"><div><p class="mb">' + esc(R.marca.encabezado) + '</p>' +
      '<h2>Reporte de evaluación formativa</h2><p>' + esc(E.ASIGNATURA) + ' · Nota ' + NOTA + ' · ' + esc(cierre.nombre) + '</p></div></header>' +
      '<table class="dat"><tr><th>Estudiante</th><td>' + esc(S.nombre) + '</td><th>Fecha</th><td>' + esc(hoy) + '</td></tr><tr><th>Correo</th><td>' + esc(S.correo) + '</td><th>Ruta</th><td>' + cierre.ruta + '</td></tr></table>' +
      '<table class="res"><tr><th>Rúbrica</th><th>Ponderación</th><th>Puntaje</th><th>Nota</th></tr>' +
      filas.map(function (f) { return '<tr><td>' + f.nom + '</td><td>' + f.peso + ' %</td><td>' + fmt(f.p).replace(/\.00$/, '') + ' / ' + f.max + '</td><td>' + fmt(f.aporte) + '</td></tr>'; }).join('') +
      '<tr class="tot"><td colspan="3">Total evaluación formativa</td><td>' + fmt(nota) + ' / 10</td></tr></table>' +
      det('hetero', R.heteroevaluacion.secciones) + det('auto', R.autoevaluacion.secciones) + det('co', itemsDe('co')) +
      '<p class="esc">Escala: ' + R.escala.map(function (e) { return e.valor + ' = ' + esc(e.nombre); }).join(' · ') + '</p>' +
      '<footer>Universidad UTE · Carrera de Diseño Gráfico · Rutas de Dirección de Arte' + (E.PRUEBA ? ' · PRUEBA' : '') + '</footer></article>';
    $('[data-pdf]').addEventListener('click', function () { window.print(); });
    $('[data-volver]').addEventListener('click', tablero);
  }

  // ---------- Modo contrato (base compartida): solo envío, sin sesión ----------
  var CK = 'eval-enviadas';
  var cLee = function () { try { return JSON.parse(localStorage.getItem(CK) || '{}'); } catch (e) { return {}; } };
  var cGuarda = function (o) { try { localStorage.setItem(CK, JSON.stringify(o)); } catch (e) {} };
  var cClave = function (c) { return E.ASIGNATURA + '|' + NOTA + '|' + c.toLowerCase(); };
  var C = null; try { C = JSON.parse(sessionStorage.getItem('eval-correo') || 'null'); } catch (e) {}
  function cInicio() {
    if (C) return cTablero();
    raiz.innerHTML = '<form class="box" id="f-ing" novalidate><h3>Tu correo UTE' + (E.PRUEBA ? ' <span class="pr">PRUEBA</span>' : '') + '</h3>' +
      '<p>Escribe el correo UTE con el que estás inscrito en Moodle. Con él se guarda tu autoevaluación y la coevaluación que hagas.</p>' +
      '<label>Correo UTE<input name="correo" type="email" required placeholder="usuario@ute.edu.ec"></label>' +
      '<div class="bt"><button class="ok" type="submit">Continuar</button></div><p class="msg" aria-live="polite"></p></form>';
    var f = $('#f-ing'); f.addEventListener('submit', function (ev) {
      ev.preventDefault(); var cor = $('[name=correo]', f).value.trim().toLowerCase();
      if (!/^[^@\s]+@ute\.edu\.ec$/i.test(cor)) { var m = $('.msg', f); m.className = 'msg err'; m.textContent = 'Usa tu correo UTE (termina en @ute.edu.ec).'; return; }
      C = { correo: cor }; sessionStorage.setItem('eval-correo', JSON.stringify(C)); cTablero();
    });
  }
  function cTablero() {
    var st = cLee()[cClave(C.correo)] || { auto: false, co: [] };
    var ck = function (b, t, d) { return '<li class="' + (b ? 'si' : 'no') + '"><b>' + (b ? '✓' : '○') + '</b> ' + t + (d ? ' <span class="mut">· ' + d + '</span>' : '') + '</li>'; };
    raiz.innerHTML = '<div class="box"><h3>Tu evaluación de la Nota ' + NOTA + (E.PRUEBA ? ' <span class="pr">PRUEBA</span>' : '') + '</h3>' +
      '<p class="mut">Correo: ' + esc(C.correo) + ' · <a href="#" data-cambiar>cambiar</a></p><ul class="chk">' +
      ck(st.auto, 'Autoevaluación enviada', st.auto ? 'desde este dispositivo' : '') +
      ck(st.co.length > 0, 'Coevaluación de un compañero enviada', st.co.length ? st.co.map(esc).join(', ') : '') +
      ck(false, 'Heteroevaluación del profesor', 'la registra el profesor') + '</ul>' +
      '<div class="bt">' + (st.auto ? '' : '<button class="ok" data-f="auto">Hacer mi autoevaluación</button>') + '<button data-f="co">Coevaluar a un compañero</button></div>' +
      '<p class="mut small">El reporte final con las tres evaluaciones lo descarga el profesor desde su app. Si necesitas corregir algo que ya enviaste, avísale al profesor.</p></div>';
    raiz.onclick = function (ev) {
      var b = ev.target.closest('[data-f]'); if (b) { ev.preventDefault(); return cForm(b.getAttribute('data-f')); }
      if (ev.target.closest('[data-cambiar]')) { ev.preventDefault(); C = null; sessionStorage.removeItem('eval-correo'); cInicio(); }
    };
  }
  function cForm(tipo) {
    raiz.onclick = null;
    var secs = itemsDe(tipo), n = total(secs), max = n * 3, k = 0;
    var tit = tipo === 'auto' ? R.autoevaluacion.titulo : R.coevaluacion.titulo;
    var h = '<form class="box" id="f-eval" novalidate><h3>' + esc(tit) + (E.PRUEBA ? ' <span class="pr">PRUEBA</span>' : '') + '</h3>' +
      (tipo === 'co' ? '<p>' + esc(R.coevaluacion.instruccion) + '</p><label>Correo UTE del compañero que evalúas (el de Moodle)<input name="ev_correo" type="email" required placeholder="usuario@ute.edu.ec"></label>' : '<p>Elige el nivel que mejor te describe en cada aspecto.</p>') +
      '<p class="mut small">' + R.escala.map(function (e) { return e.valor + ' = ' + esc(e.nombre); }).join(' · ') + '</p>';
    secs.forEach(function (s) {
      h += '<fieldset><legend>' + esc(s.seccion) + '</legend>';
      s.items.forEach(function (it) {
        h += '<div class="it"><p>' + esc(it.texto) + '</p><div class="niv" role="radiogroup">' + R.escala.map(function (e) {
          return '<label title="' + esc(e.nombre + ': ' + e.detalle) + '"><input type="radio" name="c' + k + '" value="' + e.valor + '" required> ' + e.valor + '</label>';
        }).join('') + '</div></div>'; k++;
      });
      h += '</fieldset>';
    });
    if (tipo === 'co') R.coevaluacion.comentarios.forEach(function (c) { h += '<label>' + esc(c.texto) + '<textarea name="' + c.campo + '" maxlength="300"></textarea></label>'; });
    h += '<p class="tot" aria-live="polite">Puntaje: 0 de ' + max + '</p><div class="bt"><button class="ok" type="submit">Enviar</button><button type="button" data-volver>Volver</button></div><p class="msg" aria-live="polite"></p></form>';
    raiz.innerHTML = h;
    var f = $('#f-eval'), m = $('.msg', f);
    var lee = function () { var v = []; for (var i = 0; i < n; i++) { var x = $('input[name=c' + i + ']:checked', f); v.push(x ? +x.value : null); } return v; };
    f.addEventListener('change', function () { var v = lee(), p = v.reduce(function (a, b) { return a + (b || 0); }, 0), hechas = v.filter(function (x) { return x !== null; }).length;
      $('.tot', f).textContent = 'Puntaje: ' + p + ' de ' + max + ' · aporta ' + (p * PESO[tipo] / max).toFixed(2) + ' de ' + PESO[tipo] + ' puntos a la nota' + (hechas < n ? ' · faltan ' + (n - hechas) + ' aspectos' : ''); });
    $('[data-volver]', f).addEventListener('click', cTablero);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); var v = lee(), evc = C.correo;
      if (tipo === 'co') {
        evc = $('[name=ev_correo]', f).value.trim().toLowerCase();
        if (!/^[^@\s]+@ute\.edu\.ec$/i.test(evc)) { m.className = 'msg err'; m.textContent = 'Escribe el correo UTE de tu compañero.'; return; }
        if (evc === C.correo) { m.className = 'msg err'; m.textContent = 'En la coevaluación evalúas a un compañero, no a ti.'; return; }
      }
      if (v.indexOf(null) >= 0) { m.className = 'msg err'; m.textContent = 'Falta elegir el nivel en ' + v.filter(function (x) { return x === null; }).length + ' aspectos.'; return; }
      var obs = E.PRUEBA ? '[PRUEBA]' : '';
      if (tipo === 'co') R.coevaluacion.comentarios.forEach(function (c) { var t = $('[name=' + c.campo + ']', f).value.trim(); if (t) obs += (obs ? ' ' : '') + c.campo.charAt(0).toUpperCase() + c.campo.slice(1) + ': ' + t; });
      var fila = { asignatura: E.ASIGNATURA, nota: 'Nota ' + NOTA, tipo: tipo, evaluador_correo: C.correo, evaluado_correo: evc, respuestas: v };
      if (obs) fila.observaciones = obs.slice(0, 1000);
      m.className = 'msg'; m.textContent = 'Enviando…';
      fetch(base + '/rest/v1/evaluaciones', { method: 'POST', headers: { apikey: E.CLAVE, Authorization: 'Bearer ' + E.CLAVE, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(fila) })
        .then(function (r) {
          if (r.status === 201 || r.status === 204) {
            var o = cLee(), key = cClave(C.correo), st = o[key] || { auto: false, co: [] };
            if (tipo === 'auto') st.auto = true; else if (st.co.indexOf(evc) < 0) st.co.push(evc);
            o[key] = st; cGuarda(o); return cTablero();
          }
          m.className = 'msg err';
          m.textContent = r.status === 409 ? 'Ya enviaste esta evaluación; si necesitas corregirla, avísale al profesor.' :
            (r.status === 401 || r.status === 403) ? 'Revisa tu correo y el de tu compañero; deben ser los de Moodle.' : 'No se pudo enviar (error ' + r.status + '). Inténtalo de nuevo.';
        }).catch(function () { m.className = 'msg err'; m.textContent = 'No hay conexión. Inténtalo de nuevo.'; });
    });
  }

  inicio();
})();
