/* ═══════════════════════════════════════════════════════════════════════════
   _ALM_AZURE_V1 (24-oct-2026) — PROGRAMADOR DE ALMUERZOS: Azure primero
   · Agregar, editar y la bitacora del envio van directo a las tablas de Azure. En 2do plano
     Google copia la operacion a las hojas del libro de Almuerzos.
   · La lista se lee de Azure (mas rapido); si Azure no responde, de Google.
   · Huella del envio (client_id): doble clic o reintento no duplican.
   · Azure apagado (503), sin sesion (401) o sin respuesta -> Google, como siempre.
   INTERRUPTOR: ALM_AZURE_PRIMERO = false  (o almAzurePrimeroApagar() en el Apps Script).
   Misma estructura que js/preav-azure.js.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var ALM_AZURE_PRIMERO = true;
  if (window.rlAlmAzure) return;
  var BASE = 'https://rl-fn-verfrut.azurewebsites.net/api/alm/';
  var ESCRIBE = { addAlmuerzo: 1, updateAlmuerzo: 1, registrarEnvioAlmuerzos: 1, deleteAlmuerzo: 1 };
  /* _ALM_ELIMINAR_V1 (17-dic-2026): eliminar solo existe en Supabase; si Supabase no responde se avisa (no va a Google) */
  var SOLO_SB = { deleteAlmuerzo: 1 };
  /* _ALM_CONTROL_V1 (17-dic-2026): novedades con fecha, falta del dia e indicadores: solo Supabase y sin copia a la hoja */
  var CONTROL = { almNovedades: 1, almNovedadGuardar: 1, almNovedadQuitar: 1, almFalta: 1, almIndicadores: 1 };
  Object.keys(CONTROL).forEach(function (k) { ESCRIBE[k] = 1; SOLO_SB[k] = 1; });
  var apagadoHasta = 0, enCurso = {};
  function tok() { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } }
  function activo() { return ALM_AZURE_PRIMERO && !!tok() && Date.now() >= apagadoHasta; }
  function h32(s, seed) { var h = seed >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function huella(b) {
    var o = {}; Object.keys(b).sort().forEach(function (k) { if (k !== 'client_id') o[k] = b[k]; });
    var s = JSON.stringify(o); return 'al-' + h32(s, 2166136261) + h32(s, 5381) + '-' + s.length.toString(36);
  }
  function llamar(accion, cuerpo, ms) {
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, ms);
    var op = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tok() }, body: JSON.stringify(cuerpo) };
    if (ctrl) op.signal = ctrl.signal;
    return fetch(BASE + accion, op).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { clearTimeout(reloj); return { status: r.status, j: j }; });
    }, function (e) { clearTimeout(reloj); throw e; });
  }
  function decideGoogle(r) { return r && (r.status === 503 || r.status === 401 || r.status === 400 || r.status === 403 || r.status === 404); }

  async function post(b, google0) {
    var google = (b && SOLO_SB[b.action]) ? function () { return Promise.resolve({ success: false, error: 'No se pudo conectar con Supabase. Intenta de nuevo en unos segundos.' }); } : google0;
    if (!b || !ESCRIBE[b.action] || !activo()) return google(b);
    var clave; try { clave = b.client_id || huella(b); } catch (e) { return google(b); }
    if (enCurso[clave]) return enCurso[clave];
    var p = (async function () {
      var cuerpo = {}; Object.keys(b).forEach(function (k) { if (k !== 'action') cuerpo[k] = b[k]; }); cuerpo.client_id = clave;
      var r = null;
      for (var intento = 1; intento <= 2; intento++) {
        try { r = await llamar(b.action, cuerpo, 12000); } catch (e) { r = null; }
        if (r && r.status === 200 && r.j && (r.j.success || r.j.error)) break;   /* respuesta valida (tambien "sin permisos" / "no encontrado") */
        if (decideGoogle(r)) break;
        if (intento < 2) await new Promise(function (z) { setTimeout(z, 1500); });
      }
      if (r && r.status === 200 && r.j && (r.j.success || r.j.error)) {
        if (r.j.success && !CONTROL[b.action]) { try { Promise.resolve(google0({ action: 'cvAplicarDesdeAzure' })).catch(function () {}); } catch (e) {} }   /* la hoja y el correo, en 2do plano */
        console.log('[_ALM_AZURE_V1] ' + b.action + ' en Supabase' + (r.j.guardados ? ' guardados ' + r.j.guardados : '') + (r.j.duplicadoEvitado ? ' (envio repetido, no se duplico)' : '') + (r.j.success ? '' : ': ' + r.j.error));
        return r.j;
      }
      if (r && r.status === 503) apagadoHasta = Date.now() + 5 * 60 * 1000;
      console.warn('[_ALM_AZURE_V1] ' + b.action + ': Supabase ' + (r ? 'HTTP ' + r.status : 'sin respuesta') + ' -> se guarda por Google (respaldo)');
      return google(b);
    })();
    enCurso[clave] = p;
    p.then(function () { setTimeout(function () { delete enCurso[clave]; }, 3000); }, function () { delete enCurso[clave]; });
    return p;
  }

  async function get(p, google) {
    if (!p || p.action !== 'getAlmuerzos' || !activo()) return google(p);
    var r = null;
    try { r = await llamar('getAlmuerzos', {}, 10000); } catch (e) { r = null; }
    if (r && r.status === 200 && r.j && (r.j.success || r.j.error)) return r.j;
    if (r && r.status === 503) apagadoHasta = Date.now() + 5 * 60 * 1000;
    console.warn('[_ALM_AZURE_V1] lista: Supabase ' + (r ? 'HTTP ' + r.status : 'sin respuesta') + ' -> se lee de Google');
    return google(p);
  }
  window.rlAlmAzure = { post: post, get: get };
})();
