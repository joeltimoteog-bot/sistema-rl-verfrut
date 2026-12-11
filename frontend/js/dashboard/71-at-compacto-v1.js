/* ═══════════════════════════════════════════════════════════════════════════
   _AT_COMPACTO_V1 (10-dic-2026, pedido de Bienestar / Joel) — "Nueva atención" mas ancha y en UNA pantalla
   Solo presentacion (CSS) sobre la hoja de _AT_HOJA_V1: usa todo el ancho disponible, 8 columnas en
   pantallas grandes y menos espacio vertical, para no tener que bajar. No cambia ids, funciones ni reglas.
   En pantallas medianas y celulares sigue como antes (lo controla _AT_HOJA_V1).
   Apagar en un navegador: localStorage.rl_at_compacto = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._AT_COMPACTO_V1) return; window._AT_COMPACTO_V1 = true;
  try { if (localStorage.getItem('rl_at_compacto') === 'off') return; } catch (e) {}
  var CSS = [
    '@media (min-width:1101px){',
    '#mAt.hoja{padding:10px 14px!important}',
    '#mAt.hoja .modal{max-width:none!important}',
    '#mAt.hoja .modal-t{padding:9px 20px!important;font-size:17px!important}',
    '#mAt.hoja .hoja-sub{display:none!important}',
    '#mAt.hoja .sep{margin:8px 20px 0!important;font-size:11.5px!important}',
    '#mAt.hoja .fg3{grid-template-columns:repeat(8,minmax(0,1fr))!important;gap:7px 12px!important;padding:6px 20px 8px!important}',
    '#mAt.hoja .fg1{padding:0 20px 8px!important}',
    '#mAt.hoja .fc label{font-size:10.5px!important;margin-bottom:2px!important}',
    '#mAt.hoja .fc input,#mAt.hoja .fc select,#mAt.hoja #at_resp,#mAt.hoja #at_doc_txt{height:36px!important}',
    '#mAt.hoja .fc textarea{min-height:42px!important}',
    /* Fecha, hora inicio y hora termino (3 columnas) + Documento en las otras 5, en la MISMA fila */
    '#mAt.hoja .hoja-doc{grid-column:span 5!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:7px 12px!important}',
    '#mAt.hoja .hoja-doc > label,#mAt.hoja .hoja-doc > #at_doc_wrap,#mAt.hoja .hoja-doc > #at_doc_manual_btn,#mAt.hoja .hoja-doc > #at_cg_panel,#mAt.hoja .hoja-doc > #at_doc_manual_form{grid-column:1/-1!important}',
    '#mAt.hoja .hoja-doc > .fc{grid-column:span 1!important}',
    '#mAt.hoja .modal-ft{padding:9px 20px!important}',
    '#mAt.hoja .modal-ft .btn-save,#mAt.hoja .modal-ft .btn-cancel{height:38px!important}',
    '#mAt.hoja #at_nlic_ayuda{margin-top:3px!important;padding:4px 8px!important}',
    '}'
  ].join('\n');
  function poner() {
    if (document.getElementById('atCompactoCss')) return;
    var st = document.createElement('style'); st.id = 'atCompactoCss'; st.textContent = CSS; document.head.appendChild(st);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poner); else poner();
})();
