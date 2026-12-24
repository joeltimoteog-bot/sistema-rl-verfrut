/* ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
   at-ambas-bs.js — _AT_AMBAS_BS_V1 (24-dic-2026, decision de Joel)
   En el modulo Atenciones, el ADMINISTRADOR de Bienestar Social puede ver TODAS las atenciones, de RR.LL. y de Bienestar:
   boton "👁️ RL + Bienestar" (junto al Excel). Abre una vista de SOLO LECTURA por rango de fechas, con busqueda y filtro
   por area. Su panel, sus estadisticas y los demas modulos siguen mostrando solo a su gente de Bienestar (no se toca la
   memoria del panel). La sede (Piura/Olmos) la aplica el servidor igual que siempre.
   · Quien lo ve: rol administrador cuya area es Bienestar (lo dice el servidor con con_area=1). Nadie mas.
   · Servidor: /atenciones con ambas_areas=1 (solo da ambas areas a ese usuario; marca cada fila con su area).
   · 24-dic (2): ademas, la LISTA de Mis Atenciones de ese usuario trae las dos areas (window._rlAtAmbasBs): las de RR.LL. salen con la
     etiqueta "RR.LL." y sin editar ni eliminar. Los graficos y cifras del panel las dejan fuera (_atMiArea en el nucleo).
   No guarda ni cambia nada. Apagar en un navegador: localStorage.rl_at_ambas_bs = 'off' · servidor: AT_AMBAS_BS=off
   ═════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  try { if (localStorage.getItem('rl_at_ambas_bs') === 'off') return; } catch (e) {}
  if (window._rlAtAmbasOk) return; window._rlAtAmbasOk = true;
  var ID_BTN = 'btnAtAmbasBs', ID_OV = 'atAmbasOv', MAX_PAG = 20, MAX_VISTA = 1000;
  var ROLES = ['administrador', 'administrador 01', 'administrador 02', 'coordinador', 'jefa_rl'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var dos = function (n) { return (n < 10 ? '0' : '') + n; };
  var hoyL = function () { var d = new Date(); return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); };
  var dmy = function (s) { s = String(s || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : s; };
  var N = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var base = function () { return (typeof AZURE_FN_BASE !== 'undefined' && AZURE_FN_BASE) ? AZURE_FN_BASE : 'https://rl-fn-verfrut.azurewebsites.net/api'; };
  function yo() {
    try { if (typeof USER !== 'undefined' && USER && USER.usuario) return USER; } catch (e) {}
    try { var u = JSON.parse(sessionStorage.getItem('user') || 'null'); return u && u.usuario ? u : null; } catch (e) { return null; }
  }
  function rolAdmin() { var u = yo(); return !!(u && ROLES.indexOf(String(u.rol || '').trim().toLowerCase()) >= 0); }

  /* area del usuario: la dice el servidor (con_area=1). Se guarda en la sesion por usuario. */
  var _area = null, _pidiendo = null;
  function areaGuardada() {
    var u = yo(); if (!u) return null;
    try { var g = JSON.parse(sessionStorage.getItem('rl_area_vista') || 'null'); if (g && g.u === String(u.usuario || '').toLowerCase()) return g.a; } catch (e) {}
    return null;
  }
  function pedirArea() {
    if (_pidiendo) return _pidiendo;
    _pidiendo = fetch(base() + '/atenciones?limit=1&page=1&con_area=1').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      _pidiendo = null;
      var a = (j && j.success && j.area_vista) ? String(j.area_vista).toUpperCase() : '';
      if (a) { _area = a; try { sessionStorage.setItem('rl_area_vista', JSON.stringify({ u: String((yo() || {}).usuario || '').toLowerCase(), a: a })); } catch (e) {} }
      return a;
    }, function () { _pidiendo = null; return ''; });
    return _pidiendo;
  }
  function puede() { return rolAdmin() && (_area || areaGuardada()) === 'BIENESTAR'; }
  /* la lista de Mis Atenciones trae las dos areas. Si se activa con la lista ya cargada (primer ingreso), se recarga. */
  function marcar() {
    var antes = window._rlAtAmbasBs === true, ahora = puede();
    window._rlAtAmbasBs = ahora;
    if (ahora && !antes) {
      try { if (typeof window._azLimpiarCache === 'function') window._azLimpiarCache(); } catch (e) {}
      recargarLista();
      setTimeout(recargarLista, 5000);   // por si una carga sin las dos areas estaba en camino
    }
  }
  function recargarLista() {
    try {
      if (window._rlAtAmbasBs !== true) return;
      if (typeof CACHE !== 'undefined' && CACHE && Array.isArray(CACHE.atenciones) && CACHE.atenciones.length && !CACHE.atenciones.some(function (a) { return a && a.area_registro; })) {
        try { if (typeof window._azLimpiarCache === 'function') window._azLimpiarCache(); } catch (e) {}
        CACHE.atenciones = null;
        var sec = document.getElementById('sec-atenciones');
        if (sec && sec.offsetParent !== null && typeof cargarAtenciones === 'function') cargarAtenciones();
      }
    } catch (e) {}
  }

  async function pagina(d, h, pag) {
    var u = base() + '/atenciones?limit=1000&page=' + pag + '&desde=' + encodeURIComponent(d) + '&hasta=' + encodeURIComponent(h) + '&ambas_areas=1';
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, 30000);
    try {
      var r = await fetch(u, ctl ? { signal: ctl.signal } : undefined);
      if (!r.ok) throw new Error('el servidor respondió ' + r.status);
      var j = await r.json(); if (!j || !j.success || !Array.isArray(j.data)) throw new Error('respuesta sin datos');
      return j;
    } finally { clearTimeout(to); }
  }
  async function traer(d, h) {
    var j1 = await pagina(d, h, 1), total = Number(j1.total);
    if (!isFinite(total) || total < 0) total = j1.data.length;
    var pags = Math.ceil(total / 1000);
    if (pags > MAX_PAG) throw new Error('son ' + total + ' atenciones: usa un rango de fechas más corto.');
    var lista = j1.data.slice();
    for (var p = 2; p <= pags; p++) lista = lista.concat((await pagina(d, h, p)).data);
    var vistos = {}; lista = lista.filter(function (a) { var k = String(a.id != null ? a.id : a.anio + '-' + a.nro + '-' + a.dni); if (vistos[k]) return false; vistos[k] = 1; return true; });
    return lista;
  }
  var _datos = [];
  function areaDe(a) { return a.area_registro === 'RRLL' ? 'RRLL' : a.area_registro === 'BIENESTAR' ? 'BIENESTAR' : ''; }
  function dibujar() {
    var ov = document.getElementById(ID_OV); if (!ov) return;
    var q = N(ov.querySelector('#aabQ').value).trim(), ar = ov.querySelector('#aabArea').value;
    var fil = _datos.filter(function (a) {
      if (ar && areaDe(a) !== ar) return false;
      if (q && N(a.dni).indexOf(q) < 0 && N(a.nombre).indexOf(q) < 0 && N(a.supervisor).indexOf(q) < 0) return false;
      return true;
    });
    var nB = 0, nR = 0; _datos.forEach(function (a) { var x = areaDe(a); if (x === 'BIENESTAR') nB++; else if (x === 'RRLL') nR++; });
    ov.querySelector('#aabRes').textContent = _datos.length + ' atenciones en el rango · Bienestar: ' + nB + ' · RR.LL.: ' + nR +
      (fil.length !== _datos.length ? ' · mostrando ' + fil.length : '') + (fil.length > MAX_VISTA ? ' (se muestran las primeras ' + MAX_VISTA + ')' : '');
    var filas = fil.slice(0, MAX_VISTA).map(function (a) {
      var x = areaDe(a), tag = x === 'RRLL' ? '<span style="background:#dbeafe;color:#1e3a8a;border-radius:5px;padding:1px 6px;font-size:11px">RR.LL.</span>'
        : x === 'BIENESTAR' ? '<span style="background:#dcfce7;color:#166534;border-radius:5px;padding:1px 6px;font-size:11px">Bienestar</span>' : '';
      return '<tr><td>' + esc(dmy(a.fecha_atencion)) + '</td><td>' + tag + '</td><td>' + esc(a.dni) + '</td><td>' + esc(a.nombre) + '</td><td>' + esc(a.empresa) +
        '</td><td>' + esc(a.fundo) + '</td><td>' + esc(a.detalle_documento) + '</td><td>' + esc(dmy(a.fecha_inicio_doc)) + '</td><td>' + esc(dmy(a.fecha_termino_doc)) +
        '</td><td>' + esc(a.supervisor) + '</td><td>' + esc(a.estado) + '</td></tr>';
    }).join('');
    ov.querySelector('#aabTb').innerHTML = filas || '<tr><td colspan="11" style="text-align:center;color:#64748b;padding:14px">Sin atenciones para mostrar</td></tr>';
  }
  async function consultar() {
    var ov = document.getElementById(ID_OV); if (!ov) return;
    var d = ov.querySelector('#aabD').value, h = ov.querySelector('#aabH').value, msg = ov.querySelector('#aabRes'), bt = ov.querySelector('#aabIr');
    if (!d || !h || d > h) { msg.textContent = 'Revisa las fechas: "Desde" no puede ser mayor que "Hasta".'; return; }
    bt.disabled = true; msg.textContent = '⏳ Consultando...';
    try { _datos = await traer(d, h); dibujar(); }
    catch (e) { _datos = []; ov.querySelector('#aabTb').innerHTML = ''; msg.textContent = 'No se pudo consultar: ' + (e && e.name === 'AbortError' ? 'el servidor tardó demasiado' : (e && e.message) || 'error'); }
    finally { bt.disabled = false; }
  }
  function abrir() {
    if (!puede()) return;
    var ov = document.getElementById(ID_OV); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = ID_OV;
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:24px 10px;overflow:auto';
    var h = hoyL(), th = 'style="text-align:left;padding:6px 8px;background:#f1f5f9;font-size:12px;white-space:nowrap"';
    ov.innerHTML = '<div style="background:#fff;border-radius:12px;max-width:1200px;width:100%;padding:16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-family:inherit">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="font-size:16px;flex:1">👁️ Atenciones de RR.LL. y Bienestar (solo lectura)</b>' +
      '<button type="button" id="aabX" style="border:0;background:#e2e8f0;border-radius:7px;padding:6px 12px;cursor:pointer">✕ Cerrar</button></div>' +
      '<div style="font-size:12.5px;color:#475569;margin-bottom:10px">Todas las atenciones de tu sede, de las dos áreas. Para registrar o editar, usa la lista de Mis Atenciones.</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px">' +
      '<label style="font-size:13px">Desde <input type="date" id="aabD" value="' + h + '"></label>' +
      '<label style="font-size:13px">Hasta <input type="date" id="aabH" value="' + h + '"></label>' +
      '<button type="button" id="aabIr" style="background:#0f766e;color:#fff;border:0;border-radius:7px;padding:7px 14px;cursor:pointer">Consultar</button>' +
      '<select id="aabArea" style="padding:6px"><option value="">Las dos áreas</option><option value="BIENESTAR">Solo Bienestar</option><option value="RRLL">Solo RR.LL.</option></select>' +
      '<input type="text" id="aabQ" placeholder="🔍 DNI, nombre o supervisor" style="flex:1;min-width:180px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px"></div>' +
      '<div id="aabRes" style="font-size:13px;color:#1e3a8a;margin-bottom:8px"></div>' +
      '<div style="overflow:auto;max-height:65vh"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr>' +
      ['Fecha', 'Área', 'DNI', 'Nombre', 'Empresa', 'Fundo', 'Documento', 'F. inicio', 'F. término', 'Supervisor', 'Estado'].map(function (t) { return '<th ' + th + '>' + t + '</th>'; }).join('') +
      '</tr></thead><tbody id="aabTb"></tbody></table></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#aabX').onclick = function () { ov.remove(); };
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
    ov.querySelector('#aabIr').onclick = consultar;
    ov.querySelector('#aabQ').oninput = dibujar;
    ov.querySelector('#aabArea').onchange = dibujar;
    consultar();
  }
  function poner() {
    try {
      var b = document.getElementById(ID_BTN);
      if (!puede()) { if (b) b.remove(); return; }
      if (b) return;
      var ref = document.querySelector('#sec-atenciones button[onclick="exportarAtenciones()"]'); if (!ref) return;
      b = document.createElement('button'); b.type = 'button'; b.id = ID_BTN; b.className = ref.className; b.textContent = '👁️ RL + Bienestar';
      b.title = 'Ver todas las atenciones de RR.LL. y Bienestar (solo lectura)';
      b.style.cssText = 'background:#0f766e'; b.onclick = abrir;
      ref.parentNode.insertBefore(b, ref.nextSibling);
    } catch (e) {}
  }
  function revisar() {
    if (!rolAdmin()) { marcar(); poner(); return Promise.resolve(false); }
    if (_area || areaGuardada()) { marcar(); poner(); return Promise.resolve(puede()); }
    return pedirArea().then(function () { marcar(); poner(); return puede(); });
  }
  marcar();   // con el area ya guardada en esta sesion, la lista sale con las dos areas desde la primera carga
  var n = 0, t = setInterval(function () { if (yo() && yo().usuario) { revisar(); clearInterval(t); } else if (++n > 40) clearInterval(t); }, 1500);
  setInterval(poner, 3000);   // la seccion puede redibujarse
  window._rlAtAmbas = { revisar: revisar, abrir: abrir, consultar: consultar, _reset: function () { _area = null; window._rlAtAmbasBs = false; try { sessionStorage.removeItem('rl_area_vista'); } catch (e) {} } };
  console.log('[_AT_AMBAS_BS_V1] listo');
})();
