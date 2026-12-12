/* ═══════════════════════════════════════════════════════════════════════════
   98-cv-fechas-v1.js — _CV_FECHA_VALIDA_V1 (12-dic-2026)
   Visitas de campo y Casos: no dejar guardar una fecha con el año mal escrito.
   ---------------------------------------------------------------------------
   El 11-dic una visita quedó con Fecha Fin del año 12026 (un dígito de más) y otra
   con 2056: la primera tumbó 11 veces la copia de la hoja a Supabase.
   Antes de guardar se revisa:
   · Visitas: Fecha Inicio, Fecha Fin y Fecha del informe con año posible
     (2020 al año siguiente), y que la Fecha Fin no sea anterior a la Fecha Inicio.
   · Casos: Fecha de reporte y Fecha de envío del informe con año posible.
   Si algo no cuadra, se avisa cuál campo y NO se guarda (no se pierde lo escrito).
   Además los campos de fecha quedan limitados a 4 dígitos de año.
   No cambia lo que se guarda ni toca registros anteriores.
   Apagar en un equipo: localStorage.rl_cv_fechas = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  try { if (localStorage.getItem('rl_cv_fechas') === 'off') return; } catch (e) {}
  if (window._cvFechasOk) return; window._cvFechasOk = true;

  var ANIO_MIN = 2020;
  function anioMax() { return new Date().getFullYear() + 1; }
  function ddmm(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? m[3] + '/' + m[2] + '/' + m[1] : s; }

  /* '' = sin problema; si no, el texto del problema */
  function problema(valor, nombre) {
    var s = String(valor == null ? '' : valor).trim();
    if (!s) return '';                                   /* vacío: lo exige (o no) la validación de siempre */
    var m = /^[+]?(\d+)-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return nombre + ': la fecha no es válida.';
    var a = Number(m[1]);
    if (m[1].length !== 4 || a < ANIO_MIN || a > anioMax()) return nombre + ': revisa el año (' + m[1] + '). Debe estar entre ' + ANIO_MIN + ' y ' + anioMax() + '.';
    var d = new Date(a, Number(m[2]) - 1, Number(m[3]));
    if (d.getFullYear() !== a || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return nombre + ': la fecha no existe.';
    return '';
  }

  /* devuelve null si todo bien, o { id, msg } del primer problema */
  function revisar(campos, orden) {
    var i, el, p;
    for (i = 0; i < campos.length; i++) {
      el = document.getElementById(campos[i][0]); if (!el) continue;
      p = problema(el.value, campos[i][1]);
      if (p) return { id: campos[i][0], msg: p };
    }
    if (orden) {
      var a = document.getElementById(orden[0]), b = document.getElementById(orden[1]);
      if (a && b && a.value && b.value && b.value < a.value) {
        return { id: orden[1], msg: 'La Fecha Fin (' + ddmm(b.value) + ') es anterior a la Fecha Inicio (' + ddmm(a.value) + ').' };
      }
    }
    return null;
  }

  var VISITA = [['vFI', 'Fecha Inicio'], ['vFF', 'Fecha Fin'], ['vFechaInforme', 'Fecha del informe']];
  var CASO = [['cFechaReporte', 'Fecha de reporte'], ['cFechaEnvioInf', 'Fecha de envío del informe']];

  function marcar(el) {
    try { var b0 = el.style.boxShadow; el.style.boxShadow = '0 0 0 3px rgba(220,38,38,.35)'; setTimeout(function () { el.style.boxShadow = b0; }, 3000); } catch (e) {}
  }
  function avisar(r, sinMover) {
    try { if (typeof window.mostrarToast === 'function') window.mostrarToast('❌ ' + r.msg, 'error'); } catch (e) {}
    try {
      var el = document.getElementById(r.id); if (!el) return;
      if (!sinMover) {
        /* Visitas va por pasos: volver al paso donde está la fecha */
        var sec = el.closest ? el.closest('.v2sec') : null, g = 0, ant;
        while (sec && !sec.classList.contains('v2on') && g++ < 8) { ant = document.getElementById('v2Ant'); if (!ant || ant.style.display === 'none') break; ant.click(); }
        if (el.type !== 'hidden' && !el.readOnly) el.focus();
      }
      marcar(el);
    } catch (e) {}
  }

  function envolver(nombre, fnRevisar) {
    var orig = window[nombre]; if (typeof orig !== 'function') return null;
    var w = function () {
      var r = null;
      try { r = fnRevisar(); } catch (e) { r = null; }             /* si la revisión falla, no estorba */
      if (r) { avisar(r); return Promise.resolve(); }
      return orig.apply(this, arguments);
    };
    w._v2 = orig._v2;                                              /* visitas-ui.js usa esta marca para no envolver dos veces */
    window[nombre] = w;
    return w;
  }
  var okV = envolver('generarInformeVisita', function () { return revisar(VISITA, ['vFI', 'vFF']); });
  if (okV) { try { generarInformeVisita = okV; } catch (e) {} }
  var okC = envolver('guardarCaso', function () { return revisar(CASO, null); });
  if (okC) { try { guardarCaso = okC; } catch (e) {} }

  /* aviso al momento de escribir la fecha (no espera a guardar) */
  document.addEventListener('change', function (e) {
    try {
      var t = e.target, id = t && t.id, lista = VISITA.concat(CASO), i, p;
      for (i = 0; i < lista.length; i++) if (lista[i][0] === id) { p = problema(t.value, lista[i][1]); if (p) avisar({ id: id, msg: p }, true); return; }
    } catch (x) {}
  }, true);

  /* año de 4 dígitos al escribir (el tope hace que el campo no acepte un quinto dígito) */
  function topes() {
    VISITA.concat(CASO).forEach(function (c) {
      var el = document.getElementById(c[0]);
      if (el && el.type === 'date' && !el.max) el.max = anioMax() + '-12-31';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', topes); else topes();
  setTimeout(topes, 1500);

  window._cvFechas = { problema: problema, revisar: revisar, VISITA: VISITA, CASO: CASO };
  console.log('[_CV_FECHA_VALIDA_V1] listo: visitas ' + (okV ? 'sí' : 'no') + ', casos ' + (okC ? 'sí' : 'no'));
})();
