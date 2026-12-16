/* ═══════════════════════════════════════════════════════════════════════════
   subcasillas.js — _SUBCASILLAS_V1 (15-dic-2026, decision de Joel: "yo designo que partes de cada modulo usa cada usuario")
   Componente comun para las casillas por pestana/funcion de Acceso a Modulos. SOLO QUITAN:
     · casilla guardada en NO  -> esa pestana/boton no se muestra y su funcion no corre (el servidor tambien la rechaza)
     · sin casilla guardada    -> todo como hoy (nadie pierde acceso hasta que Joel lo quite)
     · jtimoteo nunca se restringe
   Lee los permisos de la sesion (sessionStorage.rl_perm_mios, los que deja el dashboard).
   Uso en una pagina (incluir ANTES del js propio del modulo):
     rlSub.aplicar({
       tabs:  [{ tab: 'nuevo', casilla: 'pv_nuevo', btn: '#tabBtnNuevo', panel: '#tab-nuevo' }, ...],
       css:   [{ casilla: 'pv_desenlace', sel: '[onclick*="abrirDesenlace("]' }, ...],   // botones que se esconden
       fns:   { guardarPreaviso: 'pv_nuevo', cargarPreavisos: ['pv_registros', 'silencio'] },  // funciones globales que no corren
       mostrar: function (tab, btn) { showTab(tab, btn); }                              // para abrir la primera pestana permitida
     });
   Apagar en un navegador: localStorage.rl_subcasillas = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.rlSub) return;
  var MSG = 'No tienes acceso a esta parte del módulo. Si la necesitas, pide que te la habiliten en Acceso a Módulos.';
  function usuario() { try { return String((JSON.parse(sessionStorage.getItem('user') || '{}') || {}).usuario || '').toLowerCase().trim(); } catch (e) { return ''; } }
  function perm() { try { return JSON.parse(sessionStorage.getItem('rl_perm_mios') || '{}') || {}; } catch (e) { return {}; } }
  function apagado() { try { return localStorage.getItem('rl_subcasillas') === 'off'; } catch (e) { return false; } }
  /* true si la casilla esta guardada en NO para el usuario de la sesion */
  function no(casilla) { if (apagado() || usuario() === 'jtimoteo') return false; return perm()[casilla] === false; }
  function aviso(t) { try { if (typeof window.toast === 'function') return window.toast(t, true); } catch (e) {} try { if (typeof window.mostrarToast === 'function') return window.mostrarToast(t, 'error'); } catch (e) {} try { console.warn('[_SUBCASILLAS_V1] ' + t); } catch (e) {} }
  function q(s) { try { return document.querySelector(s); } catch (e) { return null; } }

  /* botones y elementos que se esconden (tambien los que se dibujan despues: va por CSS); se recalcula en cada refresco */
  var _cfgs = [];
  function pintarCss(cfg) {
    if (_cfgs.indexOf(cfg) < 0) _cfgs.push(cfg);
    var reglas = [];
    _cfgs.forEach(function (c0) { (c0.css || []).filter(function (c) { return no(c.casilla); }).forEach(function (c) { reglas.push(c.sel + '{' + (c.decl || 'display:none !important') + '}'); }); });   /* decl: otra regla, p. ej. solo lectura */
    var st = document.getElementById('rlSubCss');
    if (!st) { st = document.createElement('style'); st.id = 'rlSubCss'; (document.head || document.documentElement).appendChild(st); }
    st.textContent = reglas.join('\n');
  }
  /* vuelve a pintar con los permisos de ahora (el dashboard lo llama cuando llegan o cambian los permisos) */
  function refrescar() { _cfgs.forEach(function (c) { try { pintarCss(c); } catch (e) {} }); }
  function aplicar(cfg) {
    cfg = cfg || {};
    var correr = function () {
      var ocultas = [];
      pintarCss(cfg);
      /* funciones que no deben correr: se revisa la casilla en el MOMENTO de usarla (si los permisos cambian, vale lo nuevo) */
      Object.keys(cfg.fns || {}).forEach(function (f) {
        var v = cfg.fns[f], cas = Array.isArray(v) ? v[0] : v, silencio = Array.isArray(v) && v[1] === 'silencio';
        var orig = window[f]; if (typeof orig !== 'function' || orig._rlSub) return;
        var envuelta = function () { if (no(cas)) { if (!silencio) aviso(MSG); return undefined; } return orig.apply(this, arguments); };   /* 'silencio': cargas automaticas, sin aviso */
        envuelta._rlSub = true; window[f] = envuelta;
      });
      /* pestanas */
      (cfg.tabs || []).forEach(function (t) {
        if (!no(t.casilla)) return;
        ocultas.push(t.tab);
        var b = q(t.btn); if (b) { b.style.display = 'none'; b.classList.remove('on'); }
        var p = q(t.panel); if (p) { p.innerHTML = '<div style="padding:28px;text-align:center;color:#64748b;font-weight:600">🔒 ' + MSG + '</div>'; }
      });
      window.rlSub.ocultas = ocultas;
      if (ocultas.length && typeof cfg.mostrar === 'function') {
        var activa = (cfg.tabs || []).filter(function (t) { var b = q(t.btn); return b && b.classList.contains('on'); })[0];
        if (!activa) {
          var prim = (cfg.tabs || []).filter(function (t) { return ocultas.indexOf(t.tab) < 0; })[0];
          if (prim) { try { cfg.mostrar(prim.tab, q(prim.btn)); } catch (e) {} }
          else { var p0 = q((cfg.tabs[0] || {}).panel); if (p0) p0.classList.add('on'); }
        }
      }
    };
    /* se aplica antes que el DOMContentLoaded del modulo (este archivo se incluye antes que el js del modulo) */
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', correr); else correr();
  }
  /* para bloquear showTab de una pestana oculta: if (rlSub.oculta(tab)) return; */
  function oculta(tab) { return (window.rlSub.ocultas || []).indexOf(tab) >= 0; }
  window.rlSub = { aplicar: aplicar, no: no, oculta: oculta, refrescar: refrescar, ocultas: [], MSG: MSG };
})();
