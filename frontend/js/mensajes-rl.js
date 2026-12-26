/* _MENSAJES_RL_V1 (26-dic-2026): avisos y confirmaciones con la ventana del sistema (colores y estilo
   de modal-system.js) en lugar de las ventanas grises del navegador.
   - rlAvisar(msg)     -> Promise<true>     (si modal-system no cargo, usa alert del navegador)
   - rlConfirmar(msg)  -> Promise<boolean>  (si modal-system no cargo, usa confirm del navegador)
   Apagar: localStorage.rl_mensajes_nativos = 'on' (vuelve a las ventanas del navegador). */
(function () {
  'use strict';
  if (window.rlConfirmar && window.rlAvisar) return;
  function nativo() { try { return localStorage.getItem('rl_mensajes_nativos') === 'on'; } catch (e) { return false; } }
  window.rlAvisar = function (msg) {
    try { if (!nativo() && typeof window.appAlert === 'function') return Promise.resolve(window.appAlert(String(msg))).then(function () { return true; }, function () { return true; }); } catch (e) {}
    try { window.alert(String(msg)); } catch (e) {}
    return Promise.resolve(true);
  };
  window.rlConfirmar = function (msg) {
    try { if (!nativo() && typeof window.appConfirm === 'function') return Promise.resolve(window.appConfirm(String(msg))).then(function (r) { return !!r; }, function () { return false; }); } catch (e) {}
    var r = false; try { r = window.confirm(String(msg)); } catch (e) {}
    return Promise.resolve(!!r);
  };
})();
