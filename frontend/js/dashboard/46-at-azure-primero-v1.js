/* dashboard.html · bloque 46 (antes en la linea 16510) · extraido el 24-oct-2026 sin cambios (_MODULAR_V1) */

/* ═══════════════════════════════════════════════════════════════════════════
   _AT_AZURE_PRIMERO_V1 (26-set-2026) — NUEVA ATENCION: se guarda primero en Azure
   ---------------------------------------------------------------------------
   · saveAtencion va a Azure (/atenciones/guardar): N° al instante y sin repetir.
   · En 2do plano se pide a Google escribir la misma atencion (mismo N°) en la hoja.
   · La huella del formulario (client_id) evita duplicados por doble clic o reintento.
   · Si Azure esta apagado (503), sin sesion (401), rechaza el dato (400) o no
     contesta (2 intentos) -> se guarda por Google como siempre, con la MISMA
     huella (Google pregunta a Azure si ya entro antes de dar otro N°).
   INTERRUPTOR: AT_AZURE_PRIMERO = false  (o apagarlo desde el Apps Script con
   atAzurePrimeroApagar(), sin publicar nada).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
var AT_AZURE_PRIMERO = true;
if (window._rlAtAzPrimOk || !AT_AZURE_PRIMERO) return;
window._rlAtAzPrimOk = true;
if (typeof AZURE_FN_BASE === 'undefined') return;
try { if (typeof RED_SILENCIOSAS !== 'undefined' && RED_SILENCIOSAS.indexOf('saveAtencionDesdeAzure') < 0) RED_SILENCIOSAS.push('saveAtencionDesdeAzure'); } catch (e) {}

/* misma huella que _ATGUARDA_V1 */
function h32(s, seed) { var h = seed >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function huella(b) {
  var o = {};
  Object.keys(b).sort().forEach(function (k) { if (k !== 'action' && k !== 'client_id' && k !== 'parentesco') o[k] = b[k]; });
  var s = JSON.stringify(o);
  return 'at-' + h32(s, 2166136261) + h32(s, 5381) + '-' + s.length.toString(36);
}
function azure(b, clave, ms) {
  var cuerpo = {};
  Object.keys(b).forEach(function (k) { if (k !== 'action') cuerpo[k] = b[k]; });
  cuerpo.client_id = clave;
  var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, ms);
  var op = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) };
  if (ctrl) op.signal = ctrl.signal;
  return fetch(AZURE_FN_BASE + '/atenciones/guardar', op).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) { clearTimeout(reloj); return { status: r.status, j: j }; });
  }, function (e) { clearTimeout(reloj); throw e; });
}
var enCurso = {}, apagadoHasta = 0;
/* _AT_SOLO_SUPABASE_V1 (07-dic-2026, decision de Joel: "esperar en el equipo y reenviar a Supabase"): si Supabase no responde,
   la atencion YA NO se guarda por Google: queda en este equipo (aviso de pendientes de _ATGUARDA_V1) y se reenvia sola a
   Supabase. Volver al respaldo por Google en un navegador: localStorage.rl_at_respaldo_google = 'on' */
function googleRespaldo() { try { return localStorage.getItem('rl_at_respaldo_google') === 'on'; } catch (e) { return false; } }
/* reenvio de una atencion pendiente directo a Supabase (lo usa _ATGUARDA_V1). {_red:true} = reintentar despues */
window._atGuardarSupabase = function (b, ms) {
  try { if (!sessionStorage.getItem('rl_token')) return Promise.resolve({ _red: true, error: 'sin sesion' }); } catch (e) { return Promise.resolve({ _red: true }); }
  var clave; try { clave = b.client_id || huella(b); } catch (e) { return Promise.resolve({ _red: true }); }
  return azure(b, clave, ms || 20000).then(function (r) {
    if (r && r.status === 200 && r.j && r.j.success && r.j.nro) return r.j;
    if (r && r.status === 400 && r.j) return Object.assign({ success: false }, r.j);   /* el servidor rechazo el dato: no se reintenta */
    return { _red: true, status: r && r.status, error: (r && r.j && r.j.error) || '' };
  }, function () { return { _red: true }; });
};
var previo = window.apiPost;
if (typeof previo !== 'function') return;
window.apiPost = function (b) {
  var sinSesion = true;
  try { sinSesion = !sessionStorage.getItem('rl_token'); } catch (e) {}
  if (!b || b.action !== 'saveAtencion' || sinSesion || (googleRespaldo() && Date.now() < apagadoHasta)) return previo.apply(this, arguments);   /* _AT_SOLO_SUPABASE_V1: sin respaldo por Google no se salta Supabase */
  var self = this, args = arguments, clave;
  try { clave = b.client_id || huella(b); } catch (e) { return previo.apply(self, args); }
  if (enCurso[clave]) return enCurso[clave];
  var p = (async function () {
    var r = null, _t0 = Date.now();
    for (var intento = 1; intento <= 2; intento++) {
      try { r = await azure(b, clave, 8000); } catch (e) { r = null; }   /* _GUARDAR_RAPIDO_V1 (01-oct): 8 s por intento (antes 12) */
      if (r && r.status === 200 && r.j && r.j.success && r.j.nro) break;
      if (r && (r.status === 503 || r.status === 401 || r.status === 400 || r.status === 404 || r.status === 423)) break;   // decide Google, sin reintentar (_AT_BLOQUEO_V1: 423 = bloqueo temporal; el respaldo la deja en la cola del equipo)
      if (intento < 2) await new Promise(function (z) { setTimeout(z, 1500); });
    }
    if (r && r.status === 200 && r.j && r.j.success && r.j.nro) {
      var j = r.j;
      try {
        var fila = Object.assign({}, b, { action: 'saveAtencionDesdeAzure', nro: j.nro, fecha_atencion: j.fecha_atencion || b.fecha_atencion,
          hora_inicio: j.hora_inicio || b.hora_inicio, estado: j.estado || b.estado, parentesco: j.parentesco, nro_licencia: j.nro_licencia });
        delete fila.client_id;
        /* _SIN_COPIA_HOJA_V1 (07-dic-2026, decision de Joel: "todo en Supabase"): la atencion ya NO se copia a la hoja de Google.
           Las estadisticas y los correos ya leen Supabase. Volver a copiar en un navegador: localStorage.rl_copia_hoja = 'on' */
        if ((function () { try { return localStorage.getItem('rl_copia_hoja') === 'on'; } catch (e) { return false; } })()) Promise.resolve(previo.call(self, fila)).catch(function () {});   // la hoja, en 2do plano
      } catch (e) {}
      console.log('[_AT_AZURE_PRIMERO_V1] guardada en Supabase N° ' + j.nro + (j.duplicadoEvitado ? ' (envio repetido, no se duplico)' : '') + ' en ' + (Date.now() - _t0) + ' ms');
      /* _GUARDAR_RAPIDO_V1: los guardados de mas de 2,5 s quedan en LOG_ERRORES (saludHoy muestra cuanto tarda guardar) */
      try { var _ms = Date.now() - _t0; if (_ms > 2500 && window.rlSalud && window.rlSalud.registrar) window.rlSalud.registrar('guardado_lento', 'azure:atenciones/guardar', _ms, 'intentos ' + intento); } catch (e) {}
      return j;
    }
    b.client_id = clave;
    if (!googleRespaldo()) {   /* _AT_SOLO_SUPABASE_V1 */
      if (r && r.status === 400 && r.j) return Object.assign({ success: false }, r.j);   /* dato rechazado: se muestra el motivo */
      console.warn('[_AT_SOLO_SUPABASE_V1] Supabase ' + (r ? 'HTTP ' + r.status : 'sin respuesta') + ' -> la atencion queda en este equipo y se reenvia sola a Supabase');
      var bloqueo = r && r.status === 423;
      try { if (window.rlAtPendientes && typeof rlAtPendientes.encolar === 'function') rlAtPendientes.encolar(b); } catch (e) {}   /* queda en el equipo (aviso ⏳) */
      return { success: false, _redError: true, _enCola: true, enCurso: bloqueo, error: bloqueo ? ((r.j && r.j.error ? r.j.error + ' ' : '') + 'La atención quedó guardada en este equipo y se enviará sola cuando se reabra el registro (aviso ⏳ abajo a la izquierda). No la registres de nuevo.') :
        'Sin conexión con el servidor. La atención quedó guardada en este equipo y se enviará sola apenas vuelva la conexión (aviso ⏳ abajo a la izquierda). No la registres de nuevo.' };
    }
    if (r && r.status === 503) apagadoHasta = Date.now() + 5 * 60 * 1000;
    console.warn('[_AT_AZURE_PRIMERO_V1] Supabase ' + (r ? 'HTTP ' + r.status : 'sin respuesta') + ' -> se guarda por Google (respaldo)');
    return previo.apply(self, args);
  })();
  enCurso[clave] = p;
  p.then(function () { setTimeout(function () { delete enCurso[clave]; }, 3000); }, function () { delete enCurso[clave]; });
  return p;
};
console.log('[_AT_AZURE_PRIMERO_V1] listo: Nueva Atencion se guarda primero en Supabase');
})();
