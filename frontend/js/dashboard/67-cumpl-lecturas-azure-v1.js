/* ═══════════════════════════════════════════════════════════════════
   67-cumpl-lecturas-azure-v1.js — _CUMPL_LECTURAS_AZURE_V1 (31-oct-2026)
   Las dos ultimas lecturas que iban a Google de frente ahora salen de Azure (misma respuesta):
     · getCumplimiento       -> banner "⏰ Cumplimiento pendiente" al entrar      -> POST /api/cumpl/getCumplimiento
     · getCumplimientoCasos  -> modal "📊 Indicadores de Cumplimiento — Casos"   -> POST /api/cumpl/getCumplimientoCasos
   Si Azure no responde (14 s), devuelve error o aun no esta migrado (503) -> Google, como siempre.
   Mismo patron que 48-mod-simples. INTERRUPTOR: CUMPL_LECTURAS_AZURE
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  var CUMPL_LECTURAS_AZURE = true;
  if (!CUMPL_LECTURAS_AZURE || window._rlCumplLectOk) return;
  window._rlCumplLectOk = true;
  var BASE = (typeof AZURE_FN_BASE !== 'undefined' ? AZURE_FN_BASE : 'https://rl-fn-verfrut.azurewebsites.net/api') + '/';
  var ACCIONES = { getCumplimiento: 'cumpl/', getCumplimientoCasos: 'cumpl/', getEvaluaciones360: 'e360/guardar/' };   /* _E360_LEER_AZURE_V1: + evaluaciones 360 */
  var previo = window.apiGet;
  if (typeof previo !== 'function') return;
  window.apiGet = function (p) {
    if (!p || !ACCIONES[p.action]) return previo.apply(this, arguments);
    var self = this, args = arguments;
    return (async function () {
      var cuerpo = {}; Object.keys(p).forEach(function (k) { if (k !== 'action') cuerpo[k] = p[k]; });
      var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 14000);
      try {
        var op = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk }, body: JSON.stringify(cuerpo) };
        if (ctrl) op.signal = ctrl.signal;
        var r = await fetch(BASE + ACCIONES[p.action] + p.action, op);
        var j = await r.json().catch(function () { return null; });
        clearTimeout(reloj);
        if (r.status === 200 && j && j.success) return j;
        console.warn('[_CUMPL_LECTURAS_AZURE_V1] ' + p.action + ': Supabase HTTP ' + r.status + ((j && j.error) ? ' (' + j.error + ')' : '') + ' -> Google (respaldo)');
      } catch (e) { clearTimeout(reloj); console.warn('[_CUMPL_LECTURAS_AZURE_V1] ' + p.action + ': Supabase sin respuesta -> Google (respaldo)'); }
      return previo.apply(self, args);
    })();
  };
  try { apiGet = window.apiGet; } catch (e) {}
  console.log('[_CUMPL_LECTURAS_AZURE_V1] listo: banner, Indicadores de Cumplimiento y Evaluaciones 360 desde Supabase');
})();

/* _CUMPL_HIST_SB_V1 (07-dic-2026, decision de Joel: "todo en Supabase"): la pestana Historial del panel de cumplimiento
   (cumplHistorial) se lee del servidor (POST /api/cumpl/cumplHistorial). Si el servidor responde 503 (el historial aun esta
   en Google: interruptor cumpl_hist_sb apagado) o no responde, sigue por el camino de siempre. */
(function () {
  if (window._rlCumplHistOk) return;
  var previoP = window.apiPost;
  if (typeof previoP !== 'function') return;
  window._rlCumplHistOk = true;
  var BASE = (typeof AZURE_FN_BASE !== 'undefined' ? AZURE_FN_BASE : 'https://rl-fn-verfrut.azurewebsites.net/api') + '/';
  /* _CUMPL_LECT_SB_V1 (07-dic-2026): + pestanas Justificaciones y Configuracion (interruptor cumpl_lect_sb; 503 -> camino de siempre) */
  var ACC_POST = { cumplHistorial: 1, cumplJustificaciones: 1, cumplConfigListar: 1 };
  window.apiPost = function (b) {
    if (!b || !ACC_POST[b.action]) return previoP.apply(this, arguments);
    var self = this, args = arguments;
    return (async function () {
      var cuerpo = {}; Object.keys(b).forEach(function (k) { if (k !== 'action') cuerpo[k] = b[k]; });
      var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 14000);
      try {
        var op = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk }, body: JSON.stringify(cuerpo) };
        if (ctrl) op.signal = ctrl.signal;
        var r = await fetch(BASE + 'cumpl/' + b.action, op);
        var j = await r.json().catch(function () { return null; });
        clearTimeout(reloj);
        if (r.status === 200 && j && j.success) return j;
        if (r.status === 200 && j && j.success === false && j.error) return j;   /* respuesta valida del servidor (p. ej. sin permiso) */
        if (r.status !== 503) console.warn('[_CUMPL_HIST_SB_V1] ' + b.action + ': Supabase HTTP ' + r.status + ' -> camino de siempre');
      } catch (e) { clearTimeout(reloj); console.warn('[_CUMPL_HIST_SB_V1] ' + b.action + ': Supabase sin respuesta -> camino de siempre'); }
      return previoP.apply(self, args);
    })();
  };
  try { apiPost = window.apiPost; } catch (e) {}
})();
