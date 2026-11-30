/* ═══════════════════════════════════════════════════════════════════════════
   92-ceses-menu-v1.js — _CESES_MENU_V1 (29-nov-2026, pedido de Joel)
   Boton "Finiquitos y suspensiones" (navCeses) del menu. Nace oculto para todos.
   · jtimoteo lo ve siempre (este archivo).
   · Los demas lo ven solo si Joel les enciende la casilla en Acceso a Modulos
     (lo aplica 19-permisos-ui-v1.js, igual que cualquier otro modulo).
   El menu solo muestra u oculta: quien puede leer los datos lo decide el servidor.
   Apagar: localStorage.rl_ceses_menu = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._CESES_MENU_V1) return; window._CESES_MENU_V1 = true;
  try { if (localStorage.getItem('rl_ceses_menu') === 'off') return; } catch (e) {}
  var n = 0;
  function ver() {
    try {
      var u = (typeof USER !== 'undefined' && USER && USER.usuario) ? String(USER.usuario).toLowerCase().trim() : '';
      if (!u) return false;                 /* todavia no hay sesion cargada */
      if (u !== 'jtimoteo') return true;    /* a los demas no se les toca nada */
      var b = document.getElementById('navCeses');
      if (!b) return false;
      if (b.style.display === 'none') b.style.display = '';
      return true;
    } catch (e) { return true; }
  }
  var t = setInterval(function () { if (ver() || ++n > 60) clearInterval(t); }, 500);
})();
