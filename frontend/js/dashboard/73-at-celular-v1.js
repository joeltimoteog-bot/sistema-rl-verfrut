/* ═══════════════════════════════════════════════════════════════════════════
   _CELULAR_VALIDO_V1 (29-dic-2026, pedido de Joel) — Nueva atención: celular del trabajador
   1) VALIDACIÓN: 9 dígitos, empieza en 9, solo números, sin dígitos iguales, secuencias ni patrones ficticios.
      Un número sospechoso que resulte ser real se acepta marcando "Lo verifiqué con el trabajador" (queda anotado).
   2) SIN NÚMERO: no cuenta / no recuerda / no proporciona / pendiente. Bloquea el campo y pide una observación.
   Se guarda sin columnas nuevas: el motivo va en Celular (texto corto, sale en la tabla y en el Excel) y la observación en
   Observaciones, entre corchetes: [Celular: ...].
   Al EDITAR solo se exige si se cambia el celular: lo ya guardado no se toca ni impide cerrar una atención.
   Las mismas reglas, para el autollenado, están en el servidor (bundle.mjs, _CELULAR_VALIDO_V1).
   Apagar en un navegador: localStorage.rl_celular = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._CELULAR_VALIDO_V1) return; window._CELULAR_VALIDO_V1 = true;
  function apagado() { try { return localStorage.getItem('rl_celular') === 'off'; } catch (e) { return false; } }
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return String(($(id) || {}).value || '').trim(); };

  /* ── 1) Reglas (función pura) ── devuelve { ok, motivo, excepcion } */
  function secuencia(n, paso) {
    for (var i = 0, r = 1; i < n.length - 1; i++) {
      r = (n.charCodeAt(i + 1) - n.charCodeAt(i) === paso) ? r + 1 : 1;
      if (r >= 5) return true;
    }
    return false;
  }
  function revisar(v) {
    var n = String(v == null ? '' : v), NO = function (m, ex) { return { ok: false, motivo: m, excepcion: !!ex }; };
    if (!n) return NO('Falta el número');
    if (/\D/.test(n)) return NO('Solo se permiten números, sin letras, espacios ni símbolos');
    if (n.charAt(0) !== '9') return NO('Inicio incorrecto: debe empezar en 9');
    if (n.length !== 9) return NO('Debe tener 9 dígitos y lleva ' + n.length);
    if (/^(\d)\1{8}$/.test(n)) return NO('Dígitos iguales');
    if (/0{6}/.test(n)) return NO('Patrón ficticio');
    if (/^(\d\d)\1{3}\d$/.test(n) || /(\d\d)\1{3}$/.test(n) && !/(\d)\1{5}/.test(n)) return NO('Patrón alternado', true);
    if (/(\d)\1{5}/.test(n)) return NO('Repetición excesiva', true);
    if (new Set(n.split('')).size <= 2 || /^(\d{3})\1\1$/.test(n)) return NO('Patrón repetitivo', true);
    if (/(\d)\1{4}/.test(n)) return NO('Repetición excesiva', true);
    if (secuencia(n, 1)) return NO('Secuencia consecutiva', true);
    if (secuencia(n, -1)) return NO('Secuencia descendente', true);
    return { ok: true, motivo: '', excepcion: false };
  }
  window._celularRevisar = revisar;
  /* lo que se pega o llega de otra atención: +51 987 654 321 -> 987654321 */
  function limpiar(v) { var n = String(v || '').replace(/\D/g, ''); return n.length === 11 && n.slice(0, 3) === '519' ? n.slice(2) : n; }

  /* ── 2) Sin número ── */
  var MOTIVOS = [
    { cod: 'NO TIENE CELULAR', txt: 'Trabajador no cuenta con celular' },
    { cod: 'NO RECUERDA', txt: 'Trabajador no recuerda su número' },
    { cod: 'NO PROPORCIONA', txt: 'Trabajador no proporciona su número' },
    { cod: 'PENDIENTE', txt: 'Número pendiente de actualización' }
  ];
  function motivoDe(v) { v = String(v || '').trim().toUpperCase(); return MOTIVOS.filter(function (m) { return m.cod === v; })[0] || null; }
  var RE_NOTA = /\s*\|?\s*\[Celular[^\]]*\]/g, VERIF = 'verificado con el trabajador';
  var st = { motivo: '', orig: '', edit: '', dni: '', tecleo: false, origObs: '' };

  function armar() {
    if ($('at_cel_caja')) return true;
    var inp = $('at_cel'), fc = inp && inp.closest('.fc'); if (!fc) return false;
    var css = document.createElement('style'); css.id = 'atCelCss';
    css.textContent = '#at_cel_caja{grid-column:1/-1!important;border:1px solid #cbd5e1;border-radius:8px;padding:6px 12px;background:#f8fafc;font-size:12.5px;color:#334155;display:block!important}' +
      '#at_cel_caja .cel-fila{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center}' +
      '#mAt #at_cel_caja label{display:inline-flex;align-items:center;gap:6px;margin:0;font-size:12.5px!important;font-weight:600!important;letter-spacing:0!important;text-transform:none!important;color:#334155!important;cursor:pointer}' +
      '#mAt #at_cel_caja input[type=checkbox]{width:16px;height:16px;min-width:16px;margin:0;padding:0;flex:none}' +
      '#at_cel_msg{font-weight:700;margin-bottom:4px}#at_cel_msg:empty{display:none}' +
      '#mAt #at_cel_obs{width:100%;margin-top:7px;box-sizing:border-box}#mAt #at_cel:disabled{background:#e2e8f0!important;color:#475569!important}#mAt #at_cel.cel-mal{border-color:#B42318!important;box-shadow:0 0 0 1px #B42318!important}';
    document.head.appendChild(css);
    var c = document.createElement('div'); c.className = 'fc'; c.id = 'at_cel_caja';
    c.innerHTML = '<div id="at_cel_msg" role="alert"></div>' +
      '<label id="at_cel_ver_l" style="display:none;margin-bottom:5px"><input type="checkbox" id="at_cel_ver"> Es su número real: lo verifiqué con el trabajador</label>' +
      '<div class="cel-fila" role="group" aria-label="Trabajador sin número celular"><span>¿Sin número celular?</span>' +
      MOTIVOS.map(function (m, i) { return '<label><input type="checkbox" class="at_cel_mot" id="at_cel_m' + i + '" value="' + m.cod + '"> ' + m.txt + '</label>'; }).join('') + '</div>' +
      '<input type="text" id="at_cel_obs" maxlength="150" style="display:none" placeholder="Observación obligatoria: explica por qué no se registra el número">';
    var padre = fc.parentNode, sig = fc.nextElementSibling; padre.insertBefore(c, sig);
    inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('autocomplete', 'off'); inp.placeholder = '9 dígitos, empieza en 9';
    c.addEventListener('change', function (e) {
      if (e.target.classList.contains('at_cel_mot')) { poner(e.target.checked ? e.target.value : ''); if (st.motivo) $('at_cel_obs').focus(); else inp.focus(); }
      pintar();
    });
    $('at_cel_obs').addEventListener('input', pintar);
    $('at_cel_obs').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var d = $('at_doc_txt'); if (d) d.focus(); } });
    return true;
  }
  /* elegir o quitar un motivo */
  function poner(cod) {
    var inp = $('at_cel'), o = $('at_cel_obs'); if (!inp) return;
    st.motivo = cod || '';
    [].forEach.call(document.querySelectorAll('.at_cel_mot'), function (x) { x.checked = !!cod && x.value === cod; });
    inp.disabled = !!cod;
    if (cod) { inp.value = cod; $('at_cel_ver').checked = false; } else if (motivoDe(inp.value)) inp.value = '';
    o.style.display = cod ? '' : 'none'; if (!cod) o.value = '';
  }
  function editando() { return !!val('at_nro_edit'); }
  function cambio() { return !editando() || val('at_cel') !== st.orig; }
  function estado() {   /* { ok, msg, foco, tono } */
    var v = val('at_cel');
    if (st.motivo) {
      if (editando() && !cambio()) return { ok: true, msg: '' };
      var o = val('at_cel_obs');
      return o.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/g, '').length >= 5 ? { ok: true, msg: '' } : { ok: false, msg: 'Escribe la observación: es obligatoria cuando no se registra el número', foco: 'at_cel_obs', tono: 'aviso' };
    }
    var r = revisar(v);
    if (r.ok) return { ok: true, msg: '✓ Número válido', tono: 'bien' };
    if (!cambio()) return { ok: true, msg: v ? 'El celular guardado no es válido (' + r.motivo + '). Si tienes el correcto, corrígelo.' : '', tono: 'aviso' };
    if (!v) return { ok: false, msg: 'Escribe el celular o marca por qué no se registra', foco: 'at_cel', tono: 'aviso', vacio: true };
    if (r.excepcion && $('at_cel_ver').checked) return { ok: true, msg: '✓ Aceptado: verificado con el trabajador', tono: 'bien' };
    return { ok: false, msg: '✕ El número ' + v + ' no es válido: ' + r.motivo, foco: 'at_cel', tono: 'mal', excepcion: r.excepcion };
  }
  var COL = { mal: '#B42318', aviso: '#8a4b08', bien: '#0F6B3A' };
  function pintar(forzar) {
    try {
      if (apagado() || !armar()) return;
      var e = estado(), m = $('at_cel_msg'), inp = $('at_cel'), v = val('at_cel');
      /* mientras escribe los primeros dígitos no se le marca error */
      var escribiendo = forzar !== true && document.activeElement === inp && /^9\d{0,7}$/.test(v);
      var txt = escribiendo || (e.vacio && forzar !== true) ? '' : e.msg;
      if (m.textContent !== txt) m.textContent = txt;
      m.style.color = COL[e.tono] || '#334155';
      inp.classList.toggle('cel-mal', !!txt && e.tono === 'mal');
      inp.setAttribute('aria-invalid', txt && e.tono === 'mal' ? 'true' : 'false');
      $('at_cel_ver_l').style.display = (!st.motivo && cambio() && revisar(v).excepcion) ? 'inline-flex' : 'none';
    } catch (x) {}
  }
  /* al abrir: nueva -> limpio; editar -> se recuerda lo guardado */
  function abrirFormulario() {
    if (apagado() || !armar()) return;
    st.edit = val('at_nro_edit'); st.dni = val('at_dni'); st.tecleo = false;
    var v = val('at_cel'), m = motivoDe(v);
    st.orig = st.edit ? v : '';
    $('at_cel_ver').checked = false; poner(m ? m.cod : '');
    if (m) { var nota = (val('at_obs').match(/\[Celular: [^\]]*? — ([^\]]*)\]/) || [])[1]; $('at_cel_obs').value = nota || ''; }
    pintar();
  }
  function envolver() {
    ['abrirAt', 'editarAt'].forEach(function (fn) {
      var o = window[fn]; if (typeof o !== 'function' || o._celVal) return;
      var w = function () { var r = o.apply(this, arguments); try { abrirFormulario(); } catch (e) {} return r; };
      Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w._celVal = true; window[fn] = w;
    });
    var g = window.guardarAt;
    if (typeof g === 'function' && !g._celVal) {
      var wg = function () { if (!puedeGuardar()) return; return g.apply(this, arguments); };
      Object.keys(g).forEach(function (k) { wg[k] = g[k]; }); wg._celVal = true; window.guardarAt = wg;
    }
  }
  /* anota en Observaciones el motivo o la verificación (sin repetir si se intenta guardar dos veces) */
  function anotar() {
    var ob = $('at_obs'); if (!ob || !cambio()) return;
    var nota = '', m = motivoDe(st.motivo);
    if (m) nota = '[Celular: ' + m.txt.toLowerCase().replace(/^trabajador /, '') + ' — ' + val('at_cel_obs').replace(/[\[\]]/g, '') + ']';
    else if (revisar(val('at_cel')).excepcion) nota = '[Celular ' + VERIF + ']';
    var base = String(ob.value || '').replace(RE_NOTA, '').trim(), nuevo = nota ? (base ? base + ' | ' + nota : nota) : base;
    if (nuevo !== ob.value) ob.value = nuevo;
  }
  function puedeGuardar() {
    if (apagado() || !armar() || window._savingAt) return true;
    normalizar(); var e = estado();
    if (e.ok) { anotar(); return true; }
    pintar(true);
    var f = $(e.foco); if (f) { try { f.scrollIntoView({ block: 'center' }); } catch (x) {} f.focus(); }
    pintar(true);
    if (typeof mostrarToast === 'function') mostrarToast('Celular: ' + e.msg.replace(/^✕ /, ''), 'error');
    return false;
  }
  window._celPuedeGuardar = puedeGuardar;
  function normalizar() {
    var inp = $('at_cel'); if (!inp || st.motivo) return;
    if (editando() && val('at_cel') === st.orig) return;   /* lo guardado no se toca */
    var n = limpiar(inp.value); if (/\d/.test(inp.value) && n !== inp.value) inp.value = n;
  }
  document.addEventListener('input', function (e) {
    if (apagado() || !e.target || e.target.id !== 'at_cel' || !e.isTrusted) return;
    st.tecleo = true; $('at_cel_ver') && ($('at_cel_ver').checked = false);
    var n = limpiar(e.target.value).slice(0, 9), letras = n !== e.target.value;
    if (letras) e.target.value = n;
    pintar();
    if (letras && !n) { var m = $('at_cel_msg'); if (m) { m.textContent = 'Solo se permiten números, sin letras, espacios ni símbolos'; m.style.color = COL.aviso; } }
  }, true);
  document.addEventListener('focusout', function (e) { if (e.target && e.target.id === 'at_cel') setTimeout(pintar, 0); }, true);

  envolver(); setTimeout(envolver, 1500); setTimeout(envolver, 4000); setInterval(envolver, 3000);
  /* el sistema llena el celular solo (padrón, atenciones anteriores): se revisa también */
  var ult = null;
  setInterval(function () {
    try {
      if (apagado()) return;
      var mo = $('mAt'); if (!mo || !mo.offsetParent && getComputedStyle(mo).display === 'none') return;
      if (!armar()) return;
      var ed = val('at_nro_edit'), dni = val('at_dni'), inp = $('at_cel');
      if (ed !== st.edit) { abrirFormulario(); return; }
      if (!ed && dni !== st.dni) { st.dni = dni; if (st.motivo) { poner(''); } $('at_cel_ver').checked = false; }   /* otro trabajador: el motivo del anterior no vale */
      if (st.motivo && inp.value !== st.motivo) { if (limpiar(inp.value)) { var nv = inp.value; poner(''); inp.value = nv; } else inp.value = st.motivo; }
      if (!st.motivo && motivoDe(inp.value) && !ed) inp.value = '';
      if (document.activeElement !== inp) normalizar();
      var k = [ed, dni, inp.value, st.motivo].join('|'); if (k !== ult) { ult = k; pintar(); }
    } catch (e) {}
  }, 400);
  console.log('[_CELULAR_VALIDO_V1] listo (apagar: localStorage.rl_celular = "off")');
})();
