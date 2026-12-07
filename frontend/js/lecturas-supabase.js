/* ═══════════════════════════════════════════════════════════════════════════
   lecturas-supabase.js — _LECTURAS_SB_V1 (07-dic-2026, decision de Joel: "la base principal es Supabase y desde ahi debe manejarse todo")
   Paginas sueltas (Evaluacion 360, Gestion de usuarios) que todavia leian de la hoja de Google: ahora leen de Supabase,
   con las mismas consultas que ya usa el dashboard (sin respaldo en Google: si Supabase no responde, se avisa).
     getUsuarios -> /usuarios/lista · getCasos y getVisitas -> /cv/... · getEvaluaciones360 -> /e360/guardar/getEvaluaciones360
   Apagar en un navegador: localStorage.rl_lecturas_sb = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._rlLectSbOk) return;
  window._rlLectSbOk = true;
  var BASE = (typeof AZURE_FN_BASE !== 'undefined' && AZURE_FN_BASE) ? AZURE_FN_BASE : 'https://rl-fn-verfrut.azurewebsites.net/api';
  var RUTAS = { getUsuarios: '/usuarios/lista', getCasos: '/cv/getCasos', getVisitas: '/cv/getVisitas', getEvaluaciones360: '/e360/guardar/getEvaluaciones360' };
  var MSG = 'El servidor no respondió. Revisa tu conexión e intenta de nuevo en unos segundos.';
  function apagado() { try { return localStorage.getItem('rl_lecturas_sb') === 'off'; } catch (e) { return false; } }
  function pedir(p) {
    var cuerpo = {};
    try { new URLSearchParams(p).forEach(function (v, k) { if (k !== 'action') cuerpo[k] = v; }); } catch (e) {}
    var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 14000);
    var op = p.action === 'getUsuarios' ? { method: 'GET', headers: {} } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) };   /* /usuarios/lista es GET (igual que el dashboard) */
    if (tk) op.headers.Authorization = 'Bearer ' + tk;
    if (ctrl) op.signal = ctrl.signal;
    return fetch(BASE + RUTAS[p.action], op).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) { clearTimeout(reloj); return { status: r.status, j: j }; });
    }, function () { clearTimeout(reloj); return null; });
  }
  function envolver() {
    var previo = window.apiGet;
    if (typeof previo !== 'function' || previo._lectSb) return;
    var w = function (p) {
      if (!p || !RUTAS[p.action] || apagado()) return previo.apply(this, arguments);
      return (async function () {
        var r = null;
        for (var i = 1; i <= 2; i++) {
          r = await pedir(p);
          if (r && r.status === 200 && r.j && r.j.success) return r.j;
          if (r && r.status >= 400 && r.status < 500) break;
          if (i < 2) await new Promise(function (z) { setTimeout(z, 1500); });
        }
        console.warn('[_LECTURAS_SB_V1] ' + p.action + ': Supabase ' + (r ? 'HTTP ' + r.status : 'sin respuesta') + ' (sin respaldo en Google)');
        return { success: false, sin_respaldo: true, error: (r && r.j && r.j.error) || MSG, data: [] };
      })();
    };
    w._lectSb = true;
    window.apiGet = w;
    try { apiGet = w; } catch (e) {}
  }
  envolver();
  if (!window.apiGet || !window.apiGet._lectSb) document.addEventListener('DOMContentLoaded', envolver);
  console.log('[_LECTURAS_SB_V1] listo: usuarios, casos, visitas y evaluaciones 360 desde Supabase');
})();
