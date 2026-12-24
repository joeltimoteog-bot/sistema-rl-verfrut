/* ═══════════════════════════════════════════════════════════════════════════
   _COBERTURAS_ETI_V1 (18-oct-2026) — Reemplazos del RR.LL. hacia Evaluaciones ETI y Capacitaciones ETI
   ---------------------------------------------------------------------------
   Las ausencias (vacaciones, descanso médico, licencia…) y su reemplazo se siguen registrando en UN solo
   lugar: Sistema RR.LL. › Gestión de usuarios › 🔄 Ausencia (solo jtimoteo).
   Este archivo publica una copia MÍNIMA en la nube de los sistemas ETI (Firestore sistema-eti-verfrut,
   documento config_eti/coberturas) para que allá:
     · las evaluaciones / capacitaciones del sector queden a nombre del reemplazo "en reemplazo de …",
     · las fechas programadas del titular pasen al reemplazo y el titular no figure atrasado.
   Se publica: id, titular (login y nombre), motivo, desde, hasta, reemplazo (login y nombre).
   NO se publican observaciones. Las anuladas no se publican.
   Se dispara al cargar o guardar ausencias, y una vez al día al entrar el administrador.
   Para desactivar: quitar la etiqueta <script> de este archivo.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._COBERTURAS_ETI_V1) return; window._COBERTURAS_ETI_V1 = true;
  var DOC = 'https://firestore.googleapis.com/v1/projects/sistema-eti-verfrut/databases/(default)/documents/config_eti/coberturas?key=AIzaSyAv-1VcbT8VCerClNAeVtVXzOxhSffeDpc';
  var SB = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/eti/escribir?forceFunctionRegion=sa-east-1';
  var LS = 'rl_cob_eti_pub';
  function hoyL() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function usuario() { try { return JSON.parse(sessionStorage.getItem('user') || 'null') || {}; } catch (e) { return {}; } }
  var ultimo = '';
  /* _VAC_AVISOS_V1 (29-nov-2026): se publica tambien la SEDE del titular (OLMOS / PIURA, segun su empresa en Gestion de usuarios)
     para que el comunicado de vacaciones del RR.LL. lo vean solo los usuarios de esa misma sede. Los sistemas ETI no usan este dato.
     La sede se recuerda en este navegador (rl_cob_sedes) para que no desaparezca de la copia cuando la lista de usuarios aun no cargo.
     Si no se conoce la sede de un titular, el dato no se publica y su comunicado lo ve solo jtimoteo. */
  function sedesDeUsuarios() {
    var m = {}; try { m = JSON.parse(localStorage.getItem('rl_cob_sedes') || '{}') || {}; } catch (e) { m = {}; }
    if (!m || typeof m !== 'object' || Array.isArray(m)) m = {};
    try {
      var us = (typeof CACHE !== 'undefined' && CACHE && Array.isArray(CACHE.usuarios)) ? CACHE.usuarios : null;
      if (us && us.length) {
        us.forEach(function (u) { if (u && u.usuario) m[String(u.usuario).toLowerCase().trim()] = String(u.empresa || '').toUpperCase().indexOf('OLMOS') >= 0 ? 'OLMOS' : 'PIURA'; });
        try { localStorage.setItem('rl_cob_sedes', JSON.stringify(m)); } catch (e) {}
      }
    } catch (e) {}
    return m;
  }
  window._ausPublicarEti = function (lista) {
    try {
      var lim = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
      var sedes = sedesDeUsuarios();   /* _VAC_AVISOS_V1 */
      var cob = (lista || []).filter(function (a) { return a && !a.anulada && a.usuario && a.reemplazo && a.desde && (!a.hasta || a.hasta >= lim); })
        .map(function (a) { var o = { id: a.id || '', titular: String(a.usuario).toLowerCase(), titular_nombre: a.nombre || '', tipo: a.tipo || '', desde: a.desde, hasta: a.hasta || '', reemplazo: String(a.reemplazo).toLowerCase(), reemplazo_nombre: a.reemplazo_nombre || '' }; var sd = sedes[String(a.usuario).toLowerCase().trim()]; if (sd) o.sede = sd; return o; })
        .sort(function (x, y) { return String(x.desde).localeCompare(String(y.desde)); });
      var json = JSON.stringify(cob);
      if (json === ultimo) return Promise.resolve(true);
      /* _COBERTURAS_SUPABASE_V1 (27-nov-2026): se publica en Supabase (eti.config_eti / coberturas, con la sesion del RR.LL.)
         y la MISMA copia en Firestore. Solo se da por publicada cuando las dos quedaron iguales; si una falla, se reintenta
         la proxima vez que se carguen o guarden ausencias. */
      var datos = { json: json, actualizado: new Date().toISOString(), por: usuario().usuario || '', fuente: 'Sistema RR.LL. · Ausencias' };
      var cuerpo = { fields: { json: { stringValue: datos.json }, actualizado: { stringValue: datos.actualizado }, por: { stringValue: datos.por }, fuente: { stringValue: datos.fuente } } };
      var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
      var pSb = !tk ? Promise.resolve(false) : fetch(SB, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: JSON.stringify({ ops: [{ col: 'config_eti', id: 'coberturas', op: 'set', datos: datos, origen: 'rrll-ausencias' }] }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { var ok = r.ok && j && j.success === true; if (!ok) console.warn('[_COBERTURAS_SUPABASE_V1] Supabase no guardó:', r.status, (j && j.error) || ''); return ok; }); })
        .catch(function (e) { console.warn('[_COBERTURAS_SUPABASE_V1] Supabase:', e && e.message); return false; });
      /* _COB_SIN_FIRESTORE_V1 (23-dic-2026, Fase 1 opcion A, decision de Joel): ya no se copia a Firestore. Los sistemas ETI leen
         primero Supabase (coberturas-lector.js); la copia de Firestore queda congelada al 23-dic y solo la usarian si Supabase no
         responde. Se da por publicada cuando Supabase guardo. Volver a copiar tambien en Firestore: localStorage.rl_cob_firestore = 'on' */
      var conFs = false; try { conFs = localStorage.getItem('rl_cob_firestore') === 'on'; } catch (e) {}
      var pFs = !conFs ? Promise.resolve(null) : fetch(DOC, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
        .then(function (r) { if (!r.ok) console.warn('[_COBERTURAS_ETI_V1] Firestore no guardó:', r.status); return r.ok; })
        .catch(function (e) { console.warn('[_COBERTURAS_ETI_V1]', e && e.message); return false; });
      return Promise.all([pSb, pFs]).then(function (x) {
        window._ausPublicarEtiEstado = { supabase: x[0], firestore: x[1], en: datos.actualizado };
        if (x[0] && (!conFs || x[1])) { ultimo = json; try { localStorage.setItem(LS, hoyL()); } catch (e) {} }
        return x[0] || x[1] === true;
      });
    } catch (e) { return Promise.resolve(false); }
  };
  /* una vez al día, al entrar el administrador, se refrescan las ausencias (y con eso la copia ETI) */
  setTimeout(function () {
    try {
      if (String(usuario().usuario || '').toLowerCase() !== 'jtimoteo') return;
      var ya = ''; try { ya = localStorage.getItem(LS) || ''; } catch (e) {}
      if (ya === hoyL()) return;
      if (typeof window._ausRecargar === 'function') window._ausRecargar();
    } catch (e) {}
  }, 9000);
})();
