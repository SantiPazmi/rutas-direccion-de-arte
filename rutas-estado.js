/* Candados y rutas ya dadas. Lee el calendario de calendario.js. */
(function () {
  var C = window.RUTAS_CALENDARIO || {};
  if (!C.PRIMERA_CLASE) return;                     // sin calendario: todo abierto
  var TOTAL = 48;
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var aFecha = function (s) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); };
  var aTexto = function (d) { return d.toISOString().slice(0, 10); };
  var diaSem = function (d) { return d.getUTCDay() === 0 ? 7 : d.getUTCDay(); };
  var largo = function (s) { var d = aFecha(s); return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()]; };
  var fer = {}; (C.FERIADOS || []).forEach(function (f) { fer[f] = 1; });
  var fijas = C.FECHAS_FIJAS || {};
  var esClase = function (d) { return C.DIAS_DE_CLASE.indexOf(diaSem(d)) >= 0 && !fer[aTexto(d)]; };
  // Fecha de cada ruta
  var F = {}, d = aFecha(C.PRIMERA_CLASE);
  for (var n = 1; n <= TOTAL; n++) {
    if (fijas[n]) d = aFecha(fijas[n]);
    else { if (n > 1) d = new Date(d.getTime() + 864e5); while (!esClase(d)) d = new Date(d.getTime() + 864e5); }
    F[n] = aTexto(d);
  }
  var HOY = window.RUTAS_HOY_PRUEBA || new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10); // hora de Ecuador
  var ABIERTAS = 2;                               // rutas próximas que se ven abiertas
  var abre = function (n) { return n <= ABIERTAS ? null : F[n - ABIERTAS]; };
  var cerrada = function (n) { return n > ABIERTAS && HOY < abre(n); };
  var dada = function (n) { return HOY > F[n]; };
  var hora = function (n) { return (C.HORARIO || {})[diaSem(aFecha(F[n]))] || ''; };
  window.RUTAS_ESTADO = { F: F, HOY: HOY, cerrada: cerrada, dada: dada, abre: abre };

  var LK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>';
  var css = document.createElement('style');
  css.textContent = '.lk{display:inline-block;width:1em;height:1em;vertical-align:-.12em;margin-right:6px}' +
    '.abre{color:var(--yel);font-weight:700}.dada{color:#8a8a8a;font-weight:500}' +
    '.repasar{display:inline-block;color:#ff9a1f;border:2px solid #ff9a1f;border-radius:999px;padding:2px 12px;font-weight:800;text-decoration:none;white-space:nowrap;font-size:16px}' +
    '.repasar:hover,.repasar:focus-visible{background:#ff9a1f;color:#0b0b0b}' +
    '.week .item{display:grid;grid-template-columns:42px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid #333}' +
    '.week .item:first-of-type{border-top:0}.week a.cerrada b,.week .item.dadaw b{color:#8a8a8a}' +
    '.candado{border:2px dashed var(--yel);padding:22px 24px;margin-top:24px}.candado p{max-width:60ch}' +
    '.dada-t{display:block;font-size:19px;line-height:1.25;margin-top:6px}.estado{margin:4px 0 8px;max-width:none}';
  document.head.appendChild(css);
  var num = function (href) { var m = /ruta-(\d+)\.html/.exec(href || ''); return m ? +m[1] : 0; };

  // Barra de rutas y mapa
  document.querySelectorAll('nav a').forEach(function (a) {
    var n = num(a.getAttribute('href')); if (!n) return;
    a.title = (a.title || '') + ' · ' + largo(F[n]);
    if (cerrada(n)) { a.classList.add('off'); a.innerHTML = LK + a.textContent; }
  });
  document.querySelectorAll('svg.map a').forEach(function (a) {
    var n = num(a.getAttribute('href')); if (!n || !cerrada(n)) return;
    var c = a.querySelector('circle'), t = a.querySelector('text');
    if (c) c.setAttribute('stroke-dasharray', '4 3'); if (t) t.setAttribute('fill', '#8a8a8a');
  });

  // Índice: cada ruta con su fecha, candado o «Ya dada en clase»
  document.querySelectorAll('.week a[href^="ruta-"]').forEach(function (a) {
    var n = num(a.getAttribute('href')); if (!n) return;
    var small = a.querySelector('small');
    if (cerrada(n)) {
      a.classList.add('cerrada');
      if (small) small.innerHTML = '<span class="abre">' + LK + 'Se abre el ' + largo(abre(n)) + '</span>';
    } else if (dada(n)) {
      var div = document.createElement('div'); div.className = 'item dadaw';
      var b = a.querySelector('b');
      div.innerHTML = a.querySelector('.n').outerHTML + '<span><b>' + (b ? b.innerHTML : '') + '</b><span class="dada dada-t">Ya dada en clase</span>' +
        '<p class="estado"><a class="repasar" href="ruta-' + String(n).padStart(2, '0') + '.html">Quiero repasar →</a></p></span>';
      a.replaceWith(div);
    } else if (small) {
      small.textContent = largo(F[n]).replace(/^./, function (c) { return c.toUpperCase(); }) + ' · ' + hora(n) + ' · ' + small.textContent.split(' · ').slice(-1)[0];
    }
  });

  // Inicio: tarjetas por semana con su estado (como en las otras apps)
  var cap = function (t) { return t.replace(/^./, function (c) { return c.toUpperCase(); }); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var estado = function (n) { return dada(n) ? 'd' : cerrada(n) ? 'c' : 'a'; };
  document.querySelectorAll('.rc[data-n]').forEach(function (c) {
    var n = +c.getAttribute('data-n'), f = c.querySelector('.f'), st = c.querySelector('.st'), m = c.querySelector('.m');
    if (f) f.textContent = cap(largo(F[n])) + ' · ' + hora(n) + ' (2 h)';
    if (dada(n)) {
      c.classList.add('dadac');
      if (m && f) { m.removeChild(f); m.innerHTML = m.innerHTML.replace(/^\s*·\s*/, ''); }
      st.innerHTML = '<h3 class="dada dada-t" style="margin:2px 0 6px">Ya dada en clase</h3><p class="estado"><a class="repasar" href="ruta-' + pad(n) + '.html">Quiero repasar →</a></p>';
    } else if (cerrada(n)) {
      c.classList.add('cerrada');
      if (m && f) m.innerHTML = '<span class="f">' + f.textContent + '</span>';
      st.innerHTML = '<p class="abre" style="margin:0">' + LK + 'Se abre el ' + largo(abre(n)) + '</p>';
    }
  });
  var lista = function (ns) {
    var ds = ns.map(function (n) { return aFecha(F[n]); }), mes = ds.every(function (d) { return d.getUTCMonth() === ds[0].getUTCMonth(); });
    var p = ds.map(function (d) { return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + (mes ? '' : ' de ' + MESES[d.getUTCMonth()]); });
    return p.slice(0, -1).join(', ') + ' y ' + p[p.length - 1] + (mes ? ' de ' + MESES[ds[0].getUTCMonth()] : '');
  };
  document.querySelectorAll('.sem[data-w]').forEach(function (h) {
    var w = +h.getAttribute('data-w'), ns = [3 * w - 2, 3 * w - 1, 3 * w];
    h.querySelector('small').textContent = '· ' + (ns.every(dada) ? 'ya dada en clase' : lista(ns));
  });
  // Consola del recorrido: un fader que sube por las 48 rutas
  var fad = document.getElementById('fad'), leds = document.getElementById('leds'), lect = document.getElementById('lect');
  if (fad && leds && lect && window.RUTAS_DATOS) {
    var DAT = window.RUTAS_DATOS, UN = window.RUTAS_UNIDADES || {}, RANGO = { 1: [1, 15], 2: [16, 30], 3: [31, 48] };
    var hoyN = 1; for (var k = 1; k <= TOTAL; k++) { if (!dada(k)) { hoyN = k; break; } hoyN = TOTAL; }
    var inp = fad.querySelector('input'), per = fad.querySelector('.perilla'), lleno = fad.querySelector('.lleno');
    var B = {};
    [1, 2, 3].forEach(function (u) {
      var fila = document.createElement('div'); fila.className = 'fila'; fila.style.setProperty('--uc', 'var(--u' + u + ')');
      fila.innerHTML = '<b>U' + u + '</b><div class="celdas"></div>';
      var cs = fila.querySelector('.celdas');
      for (var n = RANGO[u][0]; n <= RANGO[u][1]; n++) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'led ' + estado(n) + (n === hoyN ? ' hoy' : '');
        b.setAttribute('aria-label', 'Ruta ' + n); b.setAttribute('data-n', n); B[n] = b; cs.appendChild(b);
      }
      leds.appendChild(fila);
      var mk = document.createElement('div'); mk.className = 'marca u'; mk.style.setProperty('--uc', 'var(--u' + u + ')');
      mk.style.top = 'calc(10px + (100% - 20px) * ' + ((TOTAL - RANGO[u][0]) / (TOTAL - 1)) + ')'; mk.textContent = 'U' + u; fad.appendChild(mk);
    });
    var pon = function (n) {
      n = Math.max(1, Math.min(TOTAL, n)); inp.value = n;
      var y = (TOTAL - n) / (TOTAL - 1);
      per.style.top = 'calc(10px + (100% - 20px) * ' + y + ')'; lleno.style.top = 'calc(10px + (100% - 20px) * ' + y + ')';
      Object.keys(B).forEach(function (k) { B[k].classList.toggle('sel', +k === n); });
      var u = DAT[n][0], e = estado(n), w = Math.ceil(n / 3), acc;
      if (e === 'd') acc = '<p class="dada" style="margin:0 0 6px">Ya dada en clase</p><p class="estado"><a class="repasar" href="ruta-' + pad(n) + '.html">Quiero repasar →</a></p>';
      else if (e === 'c') acc = '<p class="abre">' + LK + 'Se abre el ' + largo(abre(n)) + '</p>';
      else acc = '<p class="estado"><a class="repasar abrir" href="ruta-' + pad(n) + '.html">Abrir la ruta →</a></p>';
      lect.style.setProperty('--uc', 'var(--u' + u + ')');
      lect.innerHTML = '<p class="k">Unidad ' + u + ' · ' + (UN[u] || '') + ' · rutas ' + RANGO[u][0] + ' a ' + RANGO[u][1] + '</p>' +
        '<h3>Ruta ' + n + ' · ' + DAT[n][1] + '</h3>' + (e === 'd' ? '' : '<p class="note">' + cap(largo(F[n])) + ' · ' + hora(n) + ' (2 h)</p>') + acc +
        '<p class="note" style="margin-top:8px"><a href="#semana-' + w + '">Ver la semana ' + w + ' en la lista ↓</a></p>';
    };
    var desdeY = function (ev) { var r = fad.getBoundingClientRect(), y = (ev.clientY - r.top - 10) / (r.height - 20); return Math.round(TOTAL - y * (TOTAL - 1)); };
    var arr = false;
    fad.addEventListener('pointerdown', function (ev) { arr = true; fad.setPointerCapture(ev.pointerId); inp.focus({ preventScroll: true }); pon(desdeY(ev)); });
    fad.addEventListener('pointermove', function (ev) { if (arr) pon(desdeY(ev)); });
    fad.addEventListener('pointerup', function () { arr = false; });
    fad.addEventListener('pointercancel', function () { arr = false; });
    inp.addEventListener('input', function () { pon(+inp.value); });
    leds.addEventListener('click', function (ev) { var b = ev.target.closest('.led'); if (b) pon(+b.getAttribute('data-n')); });
    pon(hoyN);
  }

  // Entregas por tema: se habilitan cuando se abre su ruta y se cierran en la fecha de entrega, 19:00 de Ecuador.
  var AHORA = window.RUTAS_AHORA_PRUEBA || new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 16);
  document.querySelectorAll('#entregas .ent[data-r]').forEach(function (e) {
    var r = +e.getAttribute('data-r'), v = e.getAttribute('data-vence'), ef = e.querySelector('.ef'), b = e.querySelector('.moodle');
    var desde = abre(r) || F[1], fin = v ? v + 'T19:00' : null;
    var est = AHORA.slice(0, 10) < desde ? 'p' : (fin ? (AHORA >= fin ? 'c' : 'a') : (dada(r) ? 'c' : 'a'));
    var cuando = v ? largo(v) + ', 19:00' : '';
    if (est === 'a') { ef.innerHTML = v ? '<b>Entrega hasta:</b> ' + cuando : 'Moodle no le pone fecha de entrega.'; e.classList.add('ya'); }
    else {
      e.classList.add('off'); b.classList.add('off'); b.removeAttribute('href'); b.setAttribute('aria-disabled', 'true');
      if (est === 'p') { b.textContent = 'Se habilita el ' + largo(desde); ef.innerHTML = '<b>Entrega:</b> ' + cuando; }
      else {
        b.textContent = 'Entrega cerrada'; ef.textContent = v ? 'Se cerró el ' + largo(v) + ', 19:00.' : 'Ya pasó su clase.';
        var at = document.createElement('a'); at.className = 'atr'; at.target = '_blank'; at.rel = 'noopener'; at.textContent = 'Solicitar entrega atrasada →';
        at.setAttribute('data-e', e.querySelector('.k').textContent.split(' · ')[0] + ' · ' + e.querySelector('h4').textContent);
        var nt = document.createElement('p'); nt.className = 'atrn'; nt.textContent = 'Adjunta la justificación antes de enviarlo. Si después de iniciar sesión no aparece el mensaje nuevo, vuelve a tocar el botón: con la sesión ya abierta, Outlook lo abre redactado. También puedes usar «Copiar texto».';
        var cp = document.createElement('button'); cp.type = 'button'; cp.className = 'atc'; cp.textContent = 'Copiar texto';
        b.insertAdjacentElement('afterend', nt); b.insertAdjacentElement('afterend', cp); b.insertAdjacentElement('afterend', at);
      }
    }
  });
  var atrs = function () {
    var m = '[APELLIDOS Y NOMBRES DEL ESTUDIANTE]';
    document.querySelectorAll('#entregas a.atr').forEach(function (a) {
      var en = a.getAttribute('data-e');
      var su = 'Solicitud de entrega atrasada – Dirección de Arte – ' + en;
      var bo = 'Yo, ' + m + ', solicito se revise y se reciba el trabajo atrasado ' + en + ' por los siguientes motivos: [escribe aquí el motivo].\n\nEn archivo adjunto, la justificación correspondiente, avalada por el centro médico de la universidad o por el IESS.';
      a.href = 'https://outlook.office.com/mail/deeplink/compose?to=' + encodeURIComponent('santiago.pazmino@ute.edu.ec') + '&subject=' + encodeURIComponent(su) + '&body=' + encodeURIComponent(bo);
      var c = a.nextElementSibling; if (c && c.className === 'atc') c.setAttribute('data-c', 'Para: santiago.pazmino@ute.edu.ec\nAsunto: ' + su + '\n\n' + bo);
    });
  };
  atrs();
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('#entregas button.atc'); if (!b) return;
    var t = b.getAttribute('data-c');
    var ok = function () { b.textContent = 'Copiado ✓'; setTimeout(function () { b.textContent = 'Copiar texto'; }, 2500); };
    var f = function () { var x = document.createElement('textarea'); x.value = t; x.setAttribute('readonly', ''); x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); ok(); } catch (e) {} document.body.removeChild(x); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, f); else f();
  });

  // Página de una ruta
  var n = +(document.body.getAttribute('data-ruta') || 0);
  if (!n) return;
  var wrap = document.querySelector('main .wrap'), meta = wrap && wrap.querySelector('.meta');
  if (meta) {
    meta.querySelectorAll('span')[1].innerHTML = '<b>' + largo(F[n]).replace(/^./, function (c) { return c.toUpperCase(); }) + '</b> · ' + hora(n);
  }
  if (cerrada(n)) {
    wrap.querySelectorAll('.sec,.brief,.chead .note').forEach(function (e) { e.remove(); });
    var box = document.createElement('div'); box.className = 'candado';
    box.innerHTML = '<p class="abre" style="font-size:22px;margin-bottom:8px">' + LK + 'Se abre el ' + largo(abre(n)) + '</p>' +
      '<p style="margin:0">Esta ruta se abre sola cuando sea una de las dos próximas clases. Mientras tanto puedes repasar las rutas anteriores.</p>';
    wrap.querySelector('.chead').after(box);
  } else if (dada(n)) {
    var t = document.createElement('span'); t.className = 'dada dada-t'; t.textContent = 'Ya dada en clase';
    var e = document.createElement('p'); e.className = 'estado';
    e.innerHTML = '<a class="repasar" href="#repaso">Quiero repasar →</a>';
    var h2 = wrap.querySelector('.chead h2'); h2.after(t); t.after(e);
    var s1 = wrap.querySelector('.sec'); if (s1) s1.id = 'repaso';
  }
})();
