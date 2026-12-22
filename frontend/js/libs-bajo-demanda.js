/* ═══════════════════════════════════════════════════════════════════════════
   libs-bajo-demanda.js — _LIBS_DEMANDA_V1 (22-dic-2026) · el panel arranca sin Excel ni PDF
   ---------------------------------------------------------------------------
   Antes dashboard.html cargaba al abrir xlsx.full.min.js (861 KB) y html2pdf.bundle.min.js (885 KB),
   que solo se usan al EXPORTAR. Ahora window.XLSX y window.html2pdf son "perezosos": la primera vez
   que alguna pantalla los usa (al exportar), se cargan en ese momento desde el mismo servidor y el
   codigo sigue igual que siempre (carga sincronica, por eso no hay que cambiar ninguna pantalla).
   · window.__rlLibsDiferidas[nombre]: 'pendiente' | 'lista' | 'fallo'.
   · Al cargar avisa con el evento 'rl-lib-cargada' (registro de exportaciones y barra de progreso).
   · Si la carga falla, la pantalla ve la libreria como "no cargada" (como antes sin conexion).
   Volver a lo anterior: localStorage.rl_libs_demanda = 'off' (las carga al abrir, como antes).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rlLibsDiferidas) return;
  var LIBS = { XLSX: 'xlsx.full.min.js', html2pdf: 'html2pdf.bundle.min.js' };
  var cs = document.currentScript, base = cs && cs.src ? cs.src.replace(/js\/[^\/]*$/, 'lib/') : '/sistema-rl-verfrut/frontend/lib/';
  var apagado = false;
  try { apagado = localStorage.getItem('rl_libs_demanda') === 'off'; } catch (e) {}
  if (apagado) {   /* como antes: se cargan al abrir */
    Object.keys(LIBS).forEach(function (n) { document.write('<script src="' + base + LIBS[n] + '"><\/script>'); });
    return;
  }
  var E = window.__rlLibsDiferidas = {};
  function cargar(n) {
    if (E[n] !== 'pendiente') return window[n];
    E[n] = 'cargando';
    try { delete window[n]; } catch (e) {}
    var t0 = Date.now();
    try {
      var x = new XMLHttpRequest();
      x.open('GET', base + LIBS[n], false);   /* sincronico a proposito: quien la pide la usa en la linea siguiente */
      x.send(null);
      if (x.status === 200 && x.responseText) {
        var s = document.createElement('script');
        s.text = x.responseText + '\n//# sourceURL=' + base + LIBS[n];
        (document.head || document.documentElement).appendChild(s);
      }
    } catch (e) {}
    E[n] = window[n] ? 'lista' : 'fallo';
    try { console.log('[_LIBS_DEMANDA_V1] ' + n + ' ' + E[n] + ' en ' + (Date.now() - t0) + ' ms'); } catch (e) {}
    if (E[n] === 'fallo') { E[n] = 'pendiente'; definir(n); return undefined; }   /* se puede reintentar en la proxima exportacion */
    try { window.dispatchEvent(new CustomEvent('rl-lib-cargada', { detail: n })); } catch (e) {}
    return window[n];
  }
  function definir(n) {
    try {
      Object.defineProperty(window, n, {
        configurable: true, enumerable: false,
        get: function () { return cargar(n); },
        set: function (v) { try { delete window[n]; } catch (e) {} window[n] = v; E[n] = v ? 'lista' : E[n]; }
      });
    } catch (e) {}
  }
  Object.keys(LIBS).forEach(function (n) { E[n] = 'pendiente'; definir(n); });
  window.RLLibs = { estado: E, cargar: function (n) { return window[n]; } };
})();
