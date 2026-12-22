/* ═══════════════════════════════════════════════════════════════════════════
   e360-banco-v1.js — _E360_BANCO_V1 (22-dic-2026) · Evaluacion 360: BANCO DE PREGUNTAS
   ---------------------------------------------------------------------------
   Boton "🗂️ Banco de preguntas" en la barra del ranking. Solo lo ve quien el servidor marca como editable
   (jtimoteo, decision de Joel); el servidor tambien rechaza a cualquier otro.
   · Agregar, cambiar el texto, ordenar (↑ ↓) y activar / desactivar competencias y preguntas.
   · Una pregunta ya guardada no se borra: se desactiva (las evaluaciones guardan el texto de cada pregunta,
     asi que el historial no cambia). Lo agregado y aun no guardado si se puede quitar.
   · Cada guardado es una version nueva en Supabase (rl.e360_banco). Si otro guardo antes, avisa y no pisa.
   Apagar el boton: localStorage.e360_banco_boton = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._E360_BANCO_V1) return; window._E360_BANCO_V1 = true;
  var EDGE = (window.RL_EDGE_URL || 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api') + '/e360/guardar/';
  var KPIS = [['', 'Sin indicador'], ['K1', '📊 Conflictos ≤5 días (K1)'], ['K2', '📊 Gestión documentaria (K2)'], ['K3', '📊 Capacitaciones ETI (K3)'],
    ['CUMPL', '📊 Cumplimiento general'], ['VENC', '📊 Atrasos (casos vencidos)']];
  var INFO = null, ED = null, GUARDADOS = {};

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tk() { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } }
  function aviso(m, t) { try { (window.mostrarToast || alert)(m, t); } catch (e) {} }
  function slug(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'comp'; }
  function rnd() { return Math.random().toString(36).slice(2, 7); }
  function copia(v) { return JSON.parse(JSON.stringify(v)); }

  var css = document.createElement('style');
  css.textContent = [
    '#e3bFondo{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9500;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}',
    '#e3bCaja{background:#fff;border-radius:16px;width:min(980px,100%);box-shadow:0 20px 50px -10px rgba(0,0,0,.4);display:flex;flex-direction:column;max-height:calc(100vh - 48px)}',
    '#e3bCaja .h{padding:16px 20px;border-bottom:1px solid #e2e8f0;display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
    '#e3bCaja .h b{font-size:16px;color:#0b1e45}#e3bCaja .h small{color:#64748b;font-size:12px}',
    '#e3bCuerpo{padding:14px 20px;overflow:auto;flex:1}',
    '.e3b-nota{background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:10px;padding:8px 12px;font-size:12px;margin-bottom:12px;line-height:1.45}',
    '.e3b-nota.mal{background:#fef2f2;border-color:#fecaca;color:#991b1b}',
    '.e3b-comp{border:1px solid #e2e8f0;border-radius:12px;margin-bottom:12px;background:#f8fafc}',
    '.e3b-comp.off{opacity:.55}',
    '.e3b-ch{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid #e2e8f0;flex-wrap:wrap}',
    '.e3b-ch input[type=text]{flex:1;min-width:200px;font-weight:800;color:#0b1e45}',
    '.e3b-p{display:flex;gap:8px;align-items:flex-start;padding:8px 12px;border-bottom:1px dashed #e2e8f0;flex-wrap:wrap}',
    '.e3b-p:last-child{border-bottom:0}.e3b-p.off textarea{text-decoration:line-through;color:#94a3b8}',
    '.e3b-p .n{font-size:11px;font-weight:800;color:#64748b;width:22px;padding-top:8px}',
    '.e3b-p textarea{flex:1;min-width:240px;font-size:12.5px;resize:vertical;min-height:38px}',
    '#e3bCaja input[type=text],#e3bCaja textarea,#e3bCaja select{border:1px solid #cbd5e1;border-radius:8px;padding:7px 9px;font-family:inherit;font-size:12.5px;background:#fff}',
    '#e3bCaja select{max-width:220px}',
    '.e3b-b{border:0;border-radius:8px;padding:6px 10px;font-weight:700;font-size:12px;cursor:pointer;background:#eef2ff;color:#1e3a8a}',
    '.e3b-b:disabled{opacity:.35;cursor:default}.e3b-b.r{background:#fee2e2;color:#991b1b}.e3b-b.v{background:#dcfce7;color:#166534}',
    '.e3b-sw{display:flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;color:#475569;white-space:nowrap}',
    '#e3bCaja .f{padding:12px 20px;border-top:1px solid #e2e8f0;display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
    '#e3bCaja .f .sum{font-size:12px;color:#475569;font-weight:700;flex:1;min-width:180px}',
    '#e3bCaja .f input{flex:1;min-width:200px}',
    '.e3b-g{background:#16a34a;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:800;cursor:pointer}.e3b-g:disabled{opacity:.5;cursor:default}',
    '.e3b-c{background:#f1f5f9;color:#334155;border:0;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---- boton ---- */
  function ponerBoton() {
    if (!INFO || !INFO.editable || $('e3bBoton')) return;
    try { if (localStorage.getItem('e360_banco_boton') === 'off') return; } catch (e) {}
    var ref = document.querySelector('button[onclick="abrir(\'mSupCustom\')"]');   /* "+ Agregar Supervisor" de la barra del ranking */
    if (!ref || !ref.parentNode) return;
    var b = document.createElement('button');
    b.id = 'e3bBoton'; b.className = 'btn-blue'; b.type = 'button'; b.textContent = '🗂️ Banco de preguntas';
    b.title = 'Agregar o modificar las competencias y preguntas de la Evaluación 360';
    b.onclick = abrir;
    ref.parentNode.insertBefore(b, ref.nextSibling);
  }
  function alRecibir(d) { INFO = d; ponerBoton(); }
  document.addEventListener('e360-banco', function (ev) { alRecibir(ev.detail); });
  if (window.E360_BANCO_INFO) alRecibir(window.E360_BANCO_INFO);

  /* ---- editor ---- */
  function abrir() {
    if (!INFO) return;
    ED = copia(INFO.competencias || []);
    GUARDADOS = {};
    ED.forEach(function (c) { GUARDADOS['c:' + c.id] = 1; (c.preguntas || []).forEach(function (p) { GUARDADOS['p:' + p.id] = 1; }); });
    var f = document.createElement('div');
    f.id = 'e3bFondo';
    f.innerHTML = '<div id="e3bCaja" role="dialog" aria-label="Banco de preguntas">'
      + '<div class="h"><b>🗂️ Banco de preguntas · Evaluación 360°</b><small id="e3bVer"></small></div>'
      + '<div id="e3bCuerpo"></div>'
      + '<div class="f"><span class="sum" id="e3bSum"></span>'
      + '<button type="button" class="e3b-b" id="e3bNuevaC">➕ Nueva competencia</button></div>'
      + '<div class="f"><input type="text" id="e3bNota" maxlength="300" placeholder="Motivo del cambio (opcional)">'
      + '<button type="button" class="e3b-c" id="e3bCerrar">Cancelar</button>'
      + '<button type="button" class="e3b-g" id="e3bGuardar">💾 Guardar banco</button></div></div>';
    document.body.appendChild(f);
    $('e3bCerrar').onclick = cerrar;
    $('e3bNuevaC').onclick = function () { var n = ED.length + 1, id = 'c_' + rnd(); ED.push({ id: id, nombre: '', activa: true, preguntas: [{ id: id + '_' + rnd(), texto: '', activa: true, kpi: '' }] }); pintar(); var ins = document.querySelectorAll('.e3b-ch input[type=text]'); if (ins.length) ins[ins.length - 1].focus(); };
    $('e3bGuardar').onclick = guardar;
    f.addEventListener('click', function (e) { if (e.target === f) cerrar(); });
    pintar();
  }
  function cerrar() { var f = $('e3bFondo'); if (f) f.remove(); ED = null; }

  function pintar() {
    var v = $('e3bVer');
    if (v) v.textContent = INFO.base ? '· banco base (aún sin cambios guardados)' : '· versión ' + INFO.version + (INFO.creado ? ' del ' + INFO.creado : '') + (INFO.usuario ? ' por ' + INFO.usuario : '');
    var h = [];
    h.push('<div class="e3b-nota">Las evaluaciones ya guardadas <b>no cambian</b>: cada una guarda el texto de sus preguntas. Lo que guardes aquí se usa en las evaluaciones nuevas. '
      + 'Una pregunta ya guardada no se borra: se <b>desactiva</b>. Todas las preguntas pesan igual y el evaluador puede marcar <b>N/A</b> cuando no aplica.</div>');
    if (INFO.activo === false) h.push('<div class="e3b-nota mal">⚠️ Falta activar el banco en Supabase (migración <b>e360-banco.sql</b>). Puedes revisar, pero todavía no se puede guardar.</div>');
    ED.forEach(function (c, ci) {
      var nueva = !GUARDADOS['c:' + c.id];
      h.push('<div class="e3b-comp' + (c.activa === false ? ' off' : '') + '" data-ci="' + ci + '"><div class="e3b-ch">'
        + '<input type="text" maxlength="80" data-k="cn" value="' + esc(c.nombre) + '" placeholder="Nombre de la competencia">'
        + '<label class="e3b-sw"><input type="checkbox" data-k="ca"' + (c.activa === false ? '' : ' checked') + '> Activa</label>'
        + '<button type="button" class="e3b-b" data-k="cu"' + (ci === 0 ? ' disabled' : '') + ' title="Subir">↑</button>'
        + '<button type="button" class="e3b-b" data-k="cd"' + (ci === ED.length - 1 ? ' disabled' : '') + ' title="Bajar">↓</button>'
        + '<button type="button" class="e3b-b v" data-k="pn">➕ Pregunta</button>'
        + (nueva ? '<button type="button" class="e3b-b r" data-k="cx" title="Quitar (aún no guardada)">🗑️</button>' : '')
        + '</div>');
      (c.preguntas || []).forEach(function (p, pi) {
        var pnueva = !GUARDADOS['p:' + p.id];
        h.push('<div class="e3b-p' + (p.activa === false ? ' off' : '') + '" data-pi="' + pi + '"><span class="n">' + (pi + 1) + '</span>'
          + '<textarea maxlength="250" data-k="pt" placeholder="Escribe la conducta observable a evaluar">' + esc(p.texto) + '</textarea>'
          + '<select data-k="pk" title="Indicador del mes que sugiere la nota">' + KPIS.map(function (k) { return '<option value="' + k[0] + '"' + ((p.kpi || '') === k[0] ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') + '</select>'
          + '<label class="e3b-sw"><input type="checkbox" data-k="pa"' + (p.activa === false ? '' : ' checked') + '> Activa</label>'
          + '<button type="button" class="e3b-b" data-k="pu"' + (pi === 0 ? ' disabled' : '') + ' title="Subir">↑</button>'
          + '<button type="button" class="e3b-b" data-k="pd"' + (pi === c.preguntas.length - 1 ? ' disabled' : '') + ' title="Bajar">↓</button>'
          + (pnueva ? '<button type="button" class="e3b-b r" data-k="px" title="Quitar (aún no guardada)">🗑️</button>' : '')
          + '</div>');
      });
      h.push('</div>');
    });
    var cu = $('e3bCuerpo'); cu.innerHTML = h.join('');
    cu.querySelectorAll('[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k'), bc = el.closest('.e3b-comp'), ci = +bc.getAttribute('data-ci'), bp = el.closest('.e3b-p'), pi = bp ? +bp.getAttribute('data-pi') : -1;
      var c = ED[ci], p = pi >= 0 ? c.preguntas[pi] : null;
      if (k === 'cn') el.oninput = function () { c.nombre = el.value; resumen(); };
      else if (k === 'pt') el.oninput = function () { p.texto = el.value; resumen(); };
      else if (k === 'pk') el.onchange = function () { p.kpi = el.value; };
      else if (k === 'ca') el.onchange = function () { c.activa = el.checked; pintar(); };
      else if (k === 'pa') el.onchange = function () { p.activa = el.checked; pintar(); };
      else el.onclick = function () {
        if (k === 'cu' || k === 'cd') { var j = ci + (k === 'cu' ? -1 : 1); ED.splice(j, 0, ED.splice(ci, 1)[0]); }
        else if (k === 'pu' || k === 'pd') { var q = pi + (k === 'pu' ? -1 : 1); c.preguntas.splice(q, 0, c.preguntas.splice(pi, 1)[0]); }
        else if (k === 'pn') c.preguntas.push({ id: c.id.slice(0, 30) + '_' + rnd(), texto: '', activa: true, kpi: '' });
        else if (k === 'cx') ED.splice(ci, 1);
        else if (k === 'px') c.preguntas.splice(pi, 1);
        pintar();
        if (k === 'pn') { var tas = $('e3bCuerpo').querySelectorAll('.e3b-comp[data-ci="' + ci + '"] textarea');   /* bc ya fue reemplazado por pintar() */ if (tas.length) tas[tas.length - 1].focus(); }
      };
    });
    resumen();
  }
  function resumen() {
    var nc = 0, np = 0;
    ED.forEach(function (c) { if (c.activa === false) return; var a = (c.preguntas || []).filter(function (p) { return p.activa !== false; }).length; if (a) { nc++; np += a; } });
    var s = $('e3bSum'); if (s) s.textContent = nc + ' competencias activas · ' + np + ' preguntas activas';
    var g = $('e3bGuardar'); if (g) g.disabled = INFO.activo === false;
  }
  function revisar() {
    for (var i = 0; i < ED.length; i++) {
      var c = ED[i];
      if (String(c.nombre || '').trim().length < 3) return 'Falta el nombre de la competencia n.º ' + (i + 1) + '.';
      for (var j = 0; j < c.preguntas.length; j++) if (String(c.preguntas[j].texto || '').trim().length < 5) return 'Hay una pregunta vacía o muy corta en "' + c.nombre + '" (n.º ' + (j + 1) + ').';
      if (!c.preguntas.length) return 'La competencia "' + c.nombre + '" no tiene preguntas.';
      if (c.activa !== false && !c.preguntas.some(function (p) { return p.activa !== false; })) return 'La competencia "' + c.nombre + '" está activa pero todas sus preguntas están desactivadas.';
    }
    return '';
  }
  async function guardar() {
    var e = revisar(); if (e) { aviso('❌ ' + e, 'error'); return; }
    /* id definitivo de las competencias nuevas a partir de su nombre */
    ED.forEach(function (c) { if (!GUARDADOS['c:' + c.id] && /^c_/.test(c.id)) { var nid = slug(c.nombre) + '_' + rnd(); c.preguntas.forEach(function (p) { if (!GUARDADOS['p:' + p.id]) p.id = nid.slice(0, 30) + '_' + rnd(); }); c.id = nid; } });
    var g = $('e3bGuardar'); g.disabled = true; g.textContent = '⏳ Guardando...';
    try {
      var r = await fetch(EDGE + 'e360BancoGuardar', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk() },
        body: JSON.stringify({ competencias: ED, base_version: INFO.version || 0, nota: ($('e3bNota') || {}).value || '' }) });
      var d = await r.json().catch(function () { return null; });
      if (!d || !d.success) { aviso('❌ ' + ((d && d.error) || 'No se pudo guardar el banco (' + r.status + ').'), 'error'); g.disabled = false; g.textContent = '💾 Guardar banco'; return; }
      if (d.sinCambios) { aviso('No hubo cambios que guardar.'); cerrar(); return; }
      INFO = Object.assign({}, INFO, { version: d.version, competencias: d.competencias, base: false, usuario: 'jtimoteo', creado: '' });
      window.E360_BANCO_INFO = INFO;
      try { if (typeof aplicarBancoE360 === 'function') aplicarBancoE360(INFO); } catch (e2) {}
      var pf = $('panelFormulario'), abierto = pf && pf.style.display !== 'none';
      if (abierto && !document.querySelector('#competeciasContainer input[type=radio]:checked')) { try { generarFormulario(); calcularResultado(); } catch (e3) {} }
      cerrar();
      aviso('✅ Banco guardado (versión ' + d.version + '). Se usa desde la próxima evaluación' + (abierto ? '; la que tienes abierta queda con las preguntas anteriores si ya marcaste notas.' : '.'));
    } catch (e4) {
      aviso('❌ Sin conexión con el servidor: ' + e4.message, 'error'); g.disabled = false; g.textContent = '💾 Guardar banco';
    }
  }
  window.E360Banco = { abrir: abrir };
})();
