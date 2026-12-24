/* ═══════════════════════════════════════════════════════════════════════════
   at-lista-supabase.js — _AT_LISTA_SB_V1 (07-dic-2026, decision de Joel: "la base principal es Supabase y desde ahi debe manejarse todo")
   'getAtencionesOptimizado' iba al Apps Script, que solo reenviaba la consulta a Supabase (GET /atenciones, ultimas 100 con los
   mismos filtros) y, si fallaba, leia la hoja. Ahora la pantalla hace esa MISMA consulta directo a Supabase con la sesion del
   usuario (el servidor ya limita a un supervisor a sus propias atenciones) y devuelve los mismos campos. Sin respaldo en Google.
   Apagar en un navegador: localStorage.rl_at_lista_sb = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._rlAtListaSbOk) return;
  window._rlAtListaSbOk = true;
  var BASE = (typeof AZURE_FN_BASE !== 'undefined' && AZURE_FN_BASE) ? AZURE_FN_BASE : 'https://rl-fn-verfrut.azurewebsites.net/api';
  var ADMIN = ['administrador', 'administrador 01', 'administrador 02', 'coordinador', 'jefa_rl'];
  var MSG = 'El servidor no respondió. Revisa tu conexión e intenta de nuevo en unos segundos.';
  function apagado() { try { return localStorage.getItem('rl_at_lista_sb') === 'off'; } catch (e) { return false; } }
  function f10(v) { return v ? String(v).substring(0, 10) : ''; }
  /* mismo mapeo que getAtencionesOptimizado del Apps Script */
  function mapear(a) {
    return { nro: a.nro || a.id, fecha_atencion: f10(a.fecha_atencion), hora_inicio: a.hora_inicio || '', hora_termino: a.hora_termino || '',
      nro_semana: a.nro_semana || '', mes: a.mes || '', anio: a.anio || '', dni: a.dni || '', nombre: a.nombre || '', sexo: a.sexo || '',
      fecha_inicio_periodo: f10(a.fecha_inicio_periodo), empresa: a.empresa || '', fundo: a.fundo || '', cargo: a.cargo || '', ruta: a.ruta || '',
      codigo: a.codigo || '', fundo_actual: a.fundo_actual || '', celular: a.celular || '', supervisor: a.supervisor || '',
      detalle_documento: a.detalle_documento || '', fecha_inicio_doc: f10(a.fecha_inicio_doc), fecha_termino_doc: f10(a.fecha_termino_doc),
      dias_transcurridos: a.dias_transcurridos || 0, responsable_recepcion: a.responsable_recepcion || '', observaciones: a.observaciones || '',
      estado: a.estado || 'EN PROCESO', fecha_registro: a.fecha_creacion || a.fecha_registro || '', usuario_sistema: a.usuario_sistema || '',
      alerta_subsidio: a.alerta_subsidio || '' };   /* _SUBSIDIO_LISTA_V1 (23-dic-2026): la alerta guardada al registrar se ve en la lista */
  }
  function pedir(p) {
    var q = [], rol = String(p.rol || '').trim().toLowerCase(), sup = '';
    if (ADMIN.indexOf(rol) < 0) { sup = String(p.nombre || p.usuario || '').trim(); if (!sup) return Promise.resolve({ success: false, error: 'No autorizado: falta identificación de usuario' }); }
    if (p.dni) q.push('dni=' + encodeURIComponent(p.dni));
    if (p.empresa && p.empresa !== 'AMBAS') q.push('empresa=' + encodeURIComponent(p.empresa));
    if (sup) q.push('supervisor=' + encodeURIComponent(sup));
    if (p.limite) q.push('limite=' + encodeURIComponent(p.limite));
    if (p.pagina) q.push('pagina=' + encodeURIComponent(p.pagina));
    var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 20000);
    var op = { method: 'GET', headers: tk ? { Authorization: 'Bearer ' + tk } : {} };
    if (ctrl) op.signal = ctrl.signal;
    var t0 = Date.now();
    return fetch(BASE + '/atenciones' + (q.length ? '?' + q.join('&') : ''), op).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        clearTimeout(reloj);
        if (r.status === 200 && j && j.success && Array.isArray(j.data)) return { success: true, data: j.data.map(mapear), total: j.total, fuente: 'SUPABASE', tiempo: Date.now() - t0 };
        return { success: false, sin_respaldo: true, error: (j && j.error) || MSG, data: [] };
      });
    }, function () { clearTimeout(reloj); return { success: false, sin_respaldo: true, error: MSG, data: [] }; });
  }
  function envolver() {
    var previo = window.apiGet;
    if (typeof previo !== 'function' || previo._atListaSb) return;
    var w = function (p) {
      if (!p || p.action !== 'getAtencionesOptimizado' || apagado()) return previo.apply(this, arguments);
      return pedir(p);
    };
    w._atListaSb = true;
    window.apiGet = w;
    try { apiGet = w; } catch (e) {}
  }
  envolver();
  if (!window.apiGet || !window.apiGet._atListaSb) document.addEventListener('DOMContentLoaded', envolver);
  console.log('[_AT_LISTA_SB_V1] listo: lista de atenciones directo de Supabase');
})();
