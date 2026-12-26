/* dashboard.html · bloque 47 (antes en la linea 16594) · extraido el 24-oct-2026 sin cambios (_MODULAR_V1) */

/* ═══════════════════════════════════════════════════════════════════════════
   _EDIT_AZURE_PRIMERO_V1 (01-oct-2026) — EDITAR ATENCION: primero en Azure
   ---------------------------------------------------------------------------
   · updateAtencion va a Azure (/atenciones/editar): ~1 s en vez de ~18 s por Google.
   · En 2do plano se copia el mismo cambio a la hoja ('updateAtencionDesdeAzure');
     si falla se reintenta 2 veces y queda en LOG_ERRORES ('edicion_hoja_fallo').
   · Sin permiso (403 de Azure) -> se muestra el aviso, igual que Google.
   · Azure apagado (503), sin sesion (401), no esta en Azure (404), N° ambiguo (409),
     dato malo (400) o no contesta (2 intentos de 8 s) -> se edita por Google como siempre.
   INTERRUPTOR: EDIT_AZURE_PRIMERO = false  (o AtConfig 'azure_editar' = '0' en Azure).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
var EDIT_AZURE_PRIMERO = true;
if (window._rlEditAzPrimOk || !EDIT_AZURE_PRIMERO) return;
window._rlEditAzPrimOk = true;
if (typeof AZURE_FN_BASE === 'undefined') return;
try { if (typeof RED_SILENCIOSAS !== 'undefined' && RED_SILENCIOSAS.indexOf('updateAtencionDesdeAzure') < 0) RED_SILENCIOSAS.push('updateAtencionDesdeAzure'); } catch (e) {}
var previo = window.apiPost;
if (typeof previo !== 'function') return;
var enCurso = {}, apagadoHasta = 0;
/* _ED_SOLO_SUPABASE_V1 (07-dic-2026, decision de Joel: "todo en Supabase, desde ahi se maneja todo"): si Supabase no responde,
   la EDICION ya NO va por Google: queda en este equipo (aviso ⏳) y se reenvia sola a Supabase (cada 45 s y al volver la red).
   Sin permiso (403), no esta (404), N° ambiguo (409) o dato malo (400): se muestra el motivo (no va a Google ni se reintenta).
   Volver al respaldo por Google en un navegador: localStorage.rl_at_respaldo_google = 'on' */
var ED_COLA = 'rl_ed_pendientes', ED_FALLIDAS = 'rl_ed_fallidas', edProcesando = false;
function edGoogle() { try { return localStorage.getItem('rl_at_respaldo_google') === 'on'; } catch (e) { return false; } }
function edUsuario() { try { var u = JSON.parse(sessionStorage.getItem('user') || '{}'); return String(u.usuario || ''); } catch (e) { return ''; } }
function edLeer(k) { try { return JSON.parse(localStorage.getItem(k || ED_COLA) || '[]') || []; } catch (e) { return []; } }
function edGuardar(l, k) { try { localStorage.setItem(k || ED_COLA, JSON.stringify(l)); } catch (e) {} }
function edPintar(texto) {
  try {
    var u = edUsuario(), n = edLeer().filter(function (x) { return x.u === u; }).length, el = document.getElementById('rlEdPend');
    if (!n) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'rlEdPend'; el.title = 'Clic para reintentar ahora';
      el.style.cssText = 'position:fixed;left:16px;bottom:58px;background:#f59e0b;color:#111;padding:9px 14px;border-radius:20px;font:700 13px system-ui,sans-serif;z-index:99997;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer';
      el.onclick = function () { edReintentar(); }; document.body.appendChild(el);
    }
    el.textContent = texto || ('⏳ ' + n + (n === 1 ? ' edición pendiente' : ' ediciones pendientes') + ' de envío · clic para reintentar');
    el.style.display = 'block';
  } catch (e) {}
}
/* la misma atencion editada varias veces sin conexion: se juntan los cambios (gana el ultimo) */
function edEncolar(cuerpo) {
  try {
    var u = edUsuario(), l = edLeer(), c = JSON.parse(JSON.stringify(cuerpo)), i;
    for (i = 0; i < l.length; i++) if (l[i].u === u && String(l[i].nro) === String(c.nro)) break;
    if (i < l.length) { l[i].body = Object.assign({}, l[i].body, c); l[i].ts = Date.now(); } else l.push({ u: u, nro: c.nro, ts: Date.now(), body: c });
    edGuardar(l);
    try { if (window.rlSalud && rlSalud.registrar) rlSalud.registrar('edicion_en_cola', 'updateAtencion', null, 'N° ' + c.nro); } catch (e) {}
  } catch (e) {}
  edPintar();
}
function edQuitar(item) { edGuardar(edLeer().filter(function (x) { return !(x.u === item.u && String(x.nro) === String(item.nro)); })); }
function edReintentar() {
  var u = edUsuario();
  if (edProcesando || !u || navigator.onLine === false) return;
  try { if (!sessionStorage.getItem('rl_token')) return; } catch (e) { return; }
  var item = edLeer().filter(function (x) { return x.u === u; })[0];
  if (!item) { edPintar(); return; }
  edProcesando = true; edPintar('⏳ Enviando edición pendiente...');
  azure(item.body, 20000).then(function (r) { return r; }, function () { return null; }).then(function (r) {
    if (r && r.status === 200 && r.j && r.j.success) {
      edQuitar(item);
      try { mostrarToast('✅ Se envió la edición pendiente de la atención N° ' + item.nro); } catch (e) {}
      try { if (typeof refrescarEnBackground === 'function') setTimeout(refrescarEnBackground, 1500); } catch (e) {}
      setTimeout(edReintentar, 2000);
    } else if (r && [400, 403, 404, 409].indexOf(r.status) >= 0) {
      edQuitar(item);
      var f = edLeer(ED_FALLIDAS); f.push(Object.assign({}, item, { error: (r.j && r.j.error) || ('HTTP ' + r.status) })); edGuardar(f.slice(-20), ED_FALLIDAS);
      var msg = 'No se pudo enviar la edición pendiente de la atención N° ' + item.nro + '.\n\nMotivo: ' + ((r.j && r.j.error) || ('HTTP ' + r.status)) + '\n\nPor favor vuelve a editarla.';
      try { if (typeof appAlert === 'function') appAlert(msg); else rlAvisar(msg); } catch (e) {}
    }   /* sin respuesta, 401, 423 o 5xx: se reintenta en el proximo ciclo */
  }).then(function () { edProcesando = false; edPintar(); }, function () { edProcesando = false; edPintar(); });
}
window.addEventListener('online', function () { setTimeout(edReintentar, 2000); });
window.addEventListener('load', function () { setTimeout(edReintentar, 4000); });
setInterval(edReintentar, 45000);
window.rlEdPendientes = { ver: function () { return edLeer(); }, fallidas: function () { return edLeer(ED_FALLIDAS); }, reintentar: edReintentar };

function azure(cuerpo, ms) {
  var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, ms);
  var op = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) };
  if (ctrl) op.signal = ctrl.signal;
  return fetch(AZURE_FN_BASE + '/atenciones/editar', op).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) { clearTimeout(reloj); return { status: r.status, j: j }; });
  }, function (e) { clearTimeout(reloj); throw e; });
}
/* copia a la hoja (respaldo), en 2do plano: el usuario no espera */
function hoja(b, intento) {
  /* _SIN_COPIA_HOJA_V1 (07-dic-2026): la edicion ya NO se copia a la hoja de Google (todo en Supabase). Volver: localStorage.rl_copia_hoja = 'on' */
  if (!(function () { try { return localStorage.getItem('rl_copia_hoja') === 'on'; } catch (e) { return false; } })()) return;
  var fila = Object.assign({}, b, { action: 'updateAtencionDesdeAzure' });
  Promise.resolve(previo.call(window, fila)).then(function (r) {
    if (!(r && r.success)) throw new Error((r && r.error) || 'sin respuesta');
  }).catch(function (e) {
    if (intento < 3) { setTimeout(function () { hoja(b, intento + 1); }, 20000); return; }
    console.warn('[_EDIT_AZURE_PRIMERO_V1] la hoja no tomo la edicion del N° ' + b.nro + ': ' + (e && e.message));
    try { if (window.rlSalud && window.rlSalud.registrar) window.rlSalud.registrar('edicion_hoja_fallo', 'google:updateAtencionDesdeAzure', 0, 'N° ' + b.nro + ': ' + String(e && e.message).slice(0, 120)); } catch (e2) {}
  });
}

window.apiPost = function (b) {
  var sinSesion = true;
  try { sinSesion = !sessionStorage.getItem('rl_token'); } catch (e) {}
  if (!b || b.action !== 'updateAtencion' || !b.nro || sinSesion || (edGoogle() && Date.now() < apagadoHasta)) return previo.apply(this, arguments);   /* _ED_SOLO_SUPABASE_V1 */
  var self = this, args = arguments, clave;
  /* parentesco: misma regla que el envoltorio del formulario (solo el formulario completo lo trae) */
  if (b.autorizado_por !== undefined) {
    try {
      var sel = document.getElementById('at_parentesco');
      var obl = typeof window._parentescoObligatorio === 'function' && window._parentescoObligatorio(b.detalle_documento || '');
      b.parentesco = obl ? String((sel && sel.value) || '') : '';
    } catch (e) {}
  }
  try { clave = JSON.stringify(b); } catch (e) { return previo.apply(self, args); }
  if (enCurso[clave]) return enCurso[clave];   /* doble clic -> 1 solo envio */
  var p = (async function () {
    var cuerpo = {}, r = null, _t0 = Date.now(), intento;
    Object.keys(b).forEach(function (k) { if (k !== 'action') cuerpo[k] = b[k]; });
    for (intento = 1; intento <= 2; intento++) {
      try { r = await azure(cuerpo, 8000); } catch (e) { r = null; }
      if (r && r.status === 200 && r.j && r.j.success) break;
      if (r && [400, 401, 403, 404, 409, 503].indexOf(r.status) >= 0) break;   // decide sin reintentar
      if (intento < 2) await new Promise(function (z) { setTimeout(z, 1500); });
    }
    var ms = Date.now() - _t0;
    if (r && r.status === 200 && r.j && r.j.success) {
      hoja(b, 1);
      console.log('[_EDIT_AZURE_PRIMERO_V1] N° ' + b.nro + ' editada en Supabase en ' + ms + ' ms');
      try { if (ms > 2500 && window.rlSalud && window.rlSalud.registrar) window.rlSalud.registrar('guardado_lento', 'azure:atenciones/editar', ms, 'intentos ' + intento); } catch (e) {}
      return { success: true, nro: b.nro, fuente: 'azure', ms: ms };
    }
    if (r && r.status === 403 && r.j && /permiso/i.test(String(r.j.error || ''))) return { success: false, error: r.j.error };
    if (!edGoogle()) {   /* _ED_SOLO_SUPABASE_V1 */
      if (r && r.status === 404) return { success: false, error: 'La atención N° ' + b.nro + ' no se encontró en el sistema. Actualiza la lista (F5) y vuelve a intentarlo.' };
      if (r && [400, 403, 409].indexOf(r.status) >= 0) return { success: false, error: (r.j && r.j.error) || ('No se pudo editar (HTTP ' + r.status + ').') };
      console.warn('[_ED_SOLO_SUPABASE_V1] Supabase ' + (r ? 'HTTP ' + r.status : 'sin respuesta') + ' -> la edicion queda en este equipo y se reenvia sola a Supabase');
      edEncolar(cuerpo);
      return { success: false, _enCola: true, error: 'Sin conexión con el servidor. La edición quedó guardada en este equipo y se enviará sola apenas vuelva la conexión (aviso ⏳ abajo a la izquierda). No la repitas.' };
    }
    if (r && r.status === 503) apagadoHasta = Date.now() + 5 * 60 * 1000;
    console.warn('[_EDIT_AZURE_PRIMERO_V1] Supabase ' + (r ? 'HTTP ' + r.status : 'sin respuesta') + ' -> se edita por Google (respaldo)');
    return previo.apply(self, args);
  })();
  enCurso[clave] = p;
  p.then(function () { setTimeout(function () { delete enCurso[clave]; }, 3000); }, function () { delete enCurso[clave]; });
  return p;
};
console.log('[_EDIT_AZURE_PRIMERO_V1] listo: Editar atencion va primero a Supabase');
})();
