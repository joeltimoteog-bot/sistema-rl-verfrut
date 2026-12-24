/* ═══════════════════════════════════════════════════════════════════════════
   at-subsidio-panel.js — _SUBSIDIO_PANEL_V1 (23-dic-2026, pedido de Joel)
   Tarjeta "🏥 Alertas de subsidio EsSalud" arriba de la lista de Mis Atenciones.
   Los datos los calcula el servidor (GET /atenciones/subsidio): dias UNICOS de incapacidad del ano por
   trabajador, al dia de hoy, con la misma regla del aviso de Nueva atencion (dia 21 = subsidio).
   Quien ve que (lo decide el servidor): cada supervisor y cada usuario de Bienestar, los trabajadores de
   SUS atenciones; jtimoteo y los administradores con la casilla at_subsidio_todos, todos. Sede: siempre.
   Solo lectura. Se pide al entrar a Mis Atenciones y como maximo una vez cada 2 minutos.
   Apagar en un navegador: localStorage.rl_subsidio_panel = 'off' · en el servidor: SUBSIDIO_PANEL=off
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  try { if (localStorage.getItem('rl_subsidio_panel') === 'off') return; } catch (e) {}
  if (window._rlSubsidioPanelOk) return; window._rlSubsidioPanelOk = true;
  var ID = 'subsidioPanel', MAX_FILAS = 8, ESPERA = 120000;
  var S = { t: 0, datos: null, pidiendo: false, abierto: false, verTodos: false };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var dm = function (s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) : ''; };
  var dmy = function (s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; };
  function base() { try { return (typeof AZURE_FN_BASE !== 'undefined' && AZURE_FN_BASE) ? AZURE_FN_BASE : 'https://rl-fn-verfrut.azurewebsites.net/api'; } catch (e) { return 'https://rl-fn-verfrut.azurewebsites.net/api'; } }

  var CSS = '#subsidioPanel{margin:0 0 12px;border:1.5px solid #dbe3f0;border-radius:12px;background:#fff;overflow:hidden;font-size:13px}' +
    '#subsidioPanel .sp-h{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;background:#f8fafc;border-bottom:1px solid #eef2f7}' +
    '#subsidioPanel .sp-t{font-weight:800;color:#0a2463;font-size:14px;flex:1 1 auto}' +
    '#subsidioPanel .sp-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:10px 14px}' +
    '#subsidioPanel .sp-k div{border-radius:10px;padding:8px 10px;border:1.5px solid #dbe3f0}#subsidioPanel .sp-k b{display:block;font-size:22px;line-height:1.1}' +
    '#subsidioPanel .sp-k span{font-size:11.5px;color:#334155}' +
    '#subsidioPanel table{width:100%;border-collapse:collapse;font-size:12px}#subsidioPanel th{background:#f1f5f9;text-align:left;padding:6px 8px;font-size:11px;color:#334155;text-transform:uppercase}' +
    '#subsidioPanel td{padding:6px 8px;border-top:1px solid #eef2f7;vertical-align:middle}' +
    '#subsidioPanel .sp-chip{display:inline-block;white-space:nowrap;border-radius:999px;padding:2px 8px;font-weight:700;font-size:11.5px}' +
    '#subsidioPanel .sp-pie{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 14px;border-top:1px solid #eef2f7;font-size:11.5px;color:#475569}' +
    '#subsidioPanel button{font:inherit;font-size:12px;font-weight:700;border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;min-height:32px}' +
    '@media (max-width:700px){#subsidioPanel .sp-k{grid-template-columns:repeat(2,minmax(0,1fr))}#subsidioPanel .sp-oc{display:none}}';

  function chip(t) {
    if (t.estado === 'rojo') return '<span class="sp-chip" style="background:#fee2e2;color:#b91c1c">🔴 ' + t.dias + ' días</span>';
    if (t.estado === 'ambar') return '<span class="sp-chip" style="background:#fef3c7;color:#b45309">🟡 ' + t.dias + ' días</span>';
    return '<span class="sp-chip" style="background:#eff6ff;color:#1d4ed8">' + (t.maternidad ? '🤱 Maternidad' : '🦺 SCTR') + '</span>';
  }
  function desde(t) {
    if (t.estado === 'rojo') return dmy(t.desde) + (t.enQuincena ? ' <span class="sp-chip" style="background:#ede9fe;color:#6d28d9">esta quincena</span>' : '');
    if (t.estado === 'ambar') return 'Faltan ' + t.faltan + ' día' + (t.faltan === 1 ? '' : 's');
    return t.maternidad ? 'Subsidio por maternidad desde el día 1' : 'Por el SCTR (no suma a los 20)';
  }
  function pintar() {
    var box = document.getElementById(ID); if (!box) return;
    var d = S.datos;
    if (!d) { box.innerHTML = '<div class="sp-h"><span class="sp-t">🏥 Alertas de subsidio EsSalud</span><span style="color:#64748b">Calculando…</span></div>'; return; }
    if (!d.success) { box.innerHTML = '<div class="sp-h"><span class="sp-t">🏥 Alertas de subsidio EsSalud</span><span style="color:#b45309">No se pudo calcular ahora. Vuelve a entrar en unos minutos.</span></div>'; return; }
    if (d.apagado) { box.style.display = 'none'; return; }
    box.style.display = '';
    var L = d.trabajadores || [], k = d.kpis || {};
    var quien = d.verTodo ? 'Todos los trabajadores' : 'Trabajadores de tus atenciones';
    if (!L.length) {
      box.innerHTML = '<div class="sp-h"><span class="sp-t">🏥 Alertas de subsidio EsSalud ' + esc(d.anio) + '</span><span style="color:#15803d;font-weight:600">✔ ' + esc(quien) + ': nadie cerca de los 20 días de incapacidad.</span></div>';
      return;
    }
    var ver = S.verTodos ? L : L.slice(0, MAX_FILAS);
    box.innerHTML =
      '<div class="sp-h"><span class="sp-t">🏥 Alertas de subsidio EsSalud ' + esc(d.anio) + '</span><span style="color:#475569">' + esc(quien) + ' · al ' + esc(dmy(d.hoy)) + '</span>' +
      '<button type="button" data-sp="abrir" aria-expanded="' + (S.abierto ? 'true' : 'false') + '">' + (S.abierto ? 'Ocultar lista' : 'Ver lista') + '</button></div>' +
      '<div class="sp-k">' +
        '<div style="border-color:#fecaca"><b style="color:#b91c1c">' + (k.rojo || 0) + '</b><span>🔴 Ya en subsidio (más de 20 días)</span></div>' +
        '<div style="border-color:#fde68a"><b style="color:#b45309">' + (k.ambar || 0) + '</b><span>🟡 Cerca del límite (15 a 20 días)</span></div>' +
        '<div style="border-color:#bfdbfe"><b style="color:#1d4ed8">' + (k.matSctr || 0) + '</b><span>🤱 Maternidad · 🦺 SCTR vigentes</span></div>' +
        '<div style="border-color:#ddd6fe"><b style="color:#6d28d9">' + (k.quincena || 0) + '</b><span>Pasaron a subsidio esta quincena</span></div>' +
      '</div>' +
      (S.abierto ? '<div style="overflow-x:auto"><table><thead><tr><th>DNI</th><th>Trabajador</th><th class="sp-oc">Empresa</th><th>Días ' + esc(d.anio) + '</th><th>Subsidio desde (día 21)</th><th class="sp-oc">Último descanso</th><th class="sp-oc">Supervisor</th></tr></thead><tbody>' +
        ver.map(function (t) {
          var u = t.ultimo || {};
          return '<tr><td><b>' + esc(t.dni) + '</b></td><td>' + esc(t.nombre) + '</td><td class="sp-oc">' + esc(t.empresa) + '</td><td>' + chip(t) + '</td><td>' + desde(t) + '</td>' +
            '<td class="sp-oc" title="' + esc(u.doc) + '">' + esc(dm(u.ini)) + (u.fin && u.fin !== u.ini ? '–' + esc(dm(u.fin)) : '') + '</td><td class="sp-oc">' + esc(t.supervisor) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="sp-pie"><span>Cuenta los días únicos de CITT, descanso médico y certificado médico particular del año, según lo registrado en el sistema. Los primeros 20 los paga la empresa.</span>' +
        (L.length > MAX_FILAS ? '<button type="button" data-sp="todos">' + (S.verTodos ? 'Ver menos' : 'Ver los ' + L.length) + '</button>' : '') + '</div>' : '');
  }
  async function pedir(forzar) {
    if (S.pidiendo || (!forzar && S.datos && Date.now() - S.t < ESPERA)) return;
    S.pidiendo = true;
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, 25000);
    try {
      var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
      var r = await fetch(base() + '/atenciones/subsidio', { method: 'GET', headers: tk ? { Authorization: 'Bearer ' + tk } : {}, signal: ctl ? ctl.signal : undefined });
      var j = await r.json().catch(function () { return null; });
      S.datos = j && (j.success || j.apagado) ? j : { success: false };
      if (S.datos.success) S.t = Date.now();
    } catch (e) { S.datos = { success: false }; }
    finally { clearTimeout(to); S.pidiendo = false; pintar(); }
  }
  function poner() {
    try {
      var sec = document.getElementById('sec-atenciones'); if (!sec) return false;
      if (typeof USER === 'undefined' || !USER || !USER.usuario) return false;
      var box = document.getElementById(ID);
      if (!box) {
        var ref = sec.querySelector('#fAQ'); if (!ref) return false;
        var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        box = document.createElement('div'); box.id = ID; box.setAttribute('aria-live', 'polite');
        ref.parentNode.insertBefore(box, ref);
        box.addEventListener('click', function (e) {
          var b = e.target.closest && e.target.closest('button[data-sp]'); if (!b) return;
          if (b.getAttribute('data-sp') === 'abrir') S.abierto = !S.abierto; else S.verTodos = !S.verTodos;
          pintar();
        });
      }
      pintar();
      var vis = sec.offsetParent !== null || getComputedStyle(sec).display !== 'none';
      if (vis) pedir(false);
      return true;
    } catch (e) { return false; }
  }
  /* USER se llena despues del arranque y la seccion puede abrirse despues: se reintenta y se vuelve a pedir al entrar */
  var n = 0, t = setInterval(function () { if (poner() || ++n > 40) clearInterval(t); }, 1500);
  document.addEventListener('click', function (e) {
    try { var el = e.target.closest && e.target.closest('[onclick*="atenciones"],#navAt'); if (el) setTimeout(function () { poner(); }, 400); } catch (x) {}
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poner); else poner();
  window._rlSubsidioPanel = { pedir: pedir, estado: S };
  console.log('[_SUBSIDIO_PANEL_V1] listo');
})();
