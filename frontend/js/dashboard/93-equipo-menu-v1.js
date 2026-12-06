/* ═══════════════════════════════════════════════════════════════════════════
   93-equipo-menu-v1.js — _EQUIPO_MENU_V1 (05-dic-2026, pedido de Joel)
   Boton "Seguimiento del equipo" (navEquipo) del menu. Nace oculto para todos.
   · jtimoteo lo ve siempre (este archivo).
   · Los demas lo ven solo si Joel les enciende la casilla en Acceso a Modulos
     (lo aplica 19-permisos-ui-v1.js, igual que cualquier otro modulo).
   El menu solo muestra u oculta: quien puede leer los datos lo decide el servidor (mod/equipo).
   Apagar: localStorage.rl_equipo_menu = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._EQUIPO_MENU_V1) return; window._EQUIPO_MENU_V1 = true;
  try { if (localStorage.getItem('rl_equipo_menu') === 'off') return; } catch (e) {}
  var n = 0;
  function ver() {
    try {
      var u = (typeof USER !== 'undefined' && USER && USER.usuario) ? String(USER.usuario).toLowerCase().trim() : '';
      if (!u) return false;
      if (u !== 'jtimoteo') return true;
      var b = document.getElementById('navEquipo');
      if (!b) return false;
      if (b.style.display === 'none') b.style.display = '';
      return true;
    } catch (e) { return true; }
  }
  var t = setInterval(function () { if (ver() || ++n > 60) clearInterval(t); }, 500);
})();
