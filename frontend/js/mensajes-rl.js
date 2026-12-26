/* _MENSAJES_RL_V1 (26-dic-2026): avisos y confirmaciones con la ventana del sistema (colores y estilo
   de modal-system.js) en lugar de las ventanas grises del navegador.
   - rlAvisar(msg)     -> Promise<true>     (si modal-system no cargo, usa alert del navegador)
   - rlConfirmar(msg)  -> Promise<boolean>  (si modal-system no cargo, usa confirm del navegador)
   - rlPedir(msg, def) -> Promise<string|null> (v2: reemplaza prompt)
   Apagar: localStorage.rl_mensajes_nativos = 'on' (vuelve a las ventanas del navegador). */
(function () {
  'use strict';
  if (window.rlConfirmar && window.rlAvisar && window.rlPedir) return;
  var abierta = false;   /* como las ventanas del navegador: mientras hay una pregunta abierta, un segundo clic no abre otra (devuelve Cancelar) */
  try {   /* v4: la ventana del sistema queda por encima de los cuadros que ya estan abiertos (algunos usan z-index 2147483000) */
    if (!document.getElementById('rlMsgZ')) { var st = document.createElement('style'); st.id = 'rlMsgZ'; st.textContent = '.appmsys-overlay{z-index:2147483500!important}'; (document.head || document.documentElement).appendChild(st); }
  } catch (e) {}
  function nativo() { try { return localStorage.getItem('rl_mensajes_nativos') === 'on'; } catch (e) { return false; } }
  window.rlAvisar = function (msg) {
    try { if (!nativo() && typeof window.appAlert === 'function') return Promise.resolve(window.appAlert(String(msg))).then(function () { return true; }, function () { return true; }); } catch (e) {}
    try { window.alert(String(msg)); } catch (e) {}
    return Promise.resolve(true);
  };
  window.rlConfirmar = function (msg) {
    if (abierta) return Promise.resolve(false);
    try { if (!nativo() && typeof window.appConfirm === 'function') { abierta = true; return Promise.resolve(window.appConfirm(String(msg))).then(function (r) { abierta = false; return !!r; }, function () { abierta = false; return false; }); } } catch (e) { abierta = false; }
    var r = false; try { r = window.confirm(String(msg)); } catch (e) {}
    return Promise.resolve(!!r);
  };
  window.rlPedir = function (msg, def) {   /* -> Promise<string|null> */
    if (abierta) return Promise.resolve(null);
    try { if (!nativo() && typeof window.appPrompt === 'function') { abierta = true; return Promise.resolve(window.appPrompt(String(msg), def == null ? '' : String(def))).then(function (r) { abierta = false; return r == null ? null : String(r); }, function () { abierta = false; return null; }); } } catch (e) { abierta = false; }
    var r = null; try { r = window.prompt(String(msg), def == null ? '' : String(def)); } catch (e) {}
    return Promise.resolve(r);
  };
})();
