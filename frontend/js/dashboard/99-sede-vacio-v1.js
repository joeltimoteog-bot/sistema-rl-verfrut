/* ═══════════════════════════════════════════════════════════════════
   99-sede-vacio-v1.js — _SEDE_CV_VACIO_V1 (13-dic-2026, decision de Joel: "si se elige Olmos y no hay datos, el modulo
   debe salir vacio y decirlo")
   Visitas de Campo y Registro de casos ya llegan del servidor solo con la sede en efecto (_SEDE_CV_VISTA_V1). Cuando esa
   sede aun no tiene NINGUN registro, la tabla mostraba su mensaje de siempre ("Sin registros de visitas" / "No hay
   registros"), que no explica por que. Aqui solo se cambia ese texto:
     "Aun no hay visitas registradas para la sede Olmos." / "Aun no hay casos registrados para la sede Olmos."
   · Sede en efecto: la elegida en el selector (quien ve las dos) o, para un usuario de Olmos, Olmos.
   · Solo si la lista completa (sin filtros) esta vacia; con filtros sin resultados queda el mensaje de siempre.
   · Solo presentacion: no pide nada al servidor ni cambia datos. No toca las capas que pintan las tablas.
   · Apagar: localStorage.rl_sede_vacio = 'off'.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._rlSedeVacioOk) return; window._rlSedeVacioOk = true;
  try { if (localStorage.getItem('rl_sede_vacio') === 'off') return; } catch (e) {}
  var EMP_OLMOS = ['OLMOS', 'BOMAREA', 'PIRONA', 'MOSQUETA', 'HEFEI', 'LEFKADA'];
  var USUALES = ['Sin registros de visitas', 'No hay registros', 'Sin registros'];
  var TABLAS = [
    { tb: 'tbVisitas', cache: 'visitas', txt: function (s) { return 'Aún no hay visitas registradas para la sede ' + s + '.'; } },
    { tb: 'tbCasos', cache: 'casos', txt: function (s) { return 'Aún no hay casos registrados para la sede ' + s + '.'; } }
  ];
  var N = function (x) { return String(x || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); };
  function sedeEfecto() {
    var v = '';
    try { v = (window.RLSedeVista && window.RLSedeVista.get()) || ''; } catch (e) {}
    if (v === 'OLMOS' || v === 'PIURA') return v;
    try { if (typeof USER !== 'undefined' && USER && EMP_OLMOS.indexOf(N(USER.empresa)) >= 0) return 'OLMOS'; } catch (e) {}
    return '';
  }
  function listaCompleta(k) {
    try { if (typeof CACHE !== 'undefined' && CACHE && Array.isArray(CACHE[k])) return CACHE[k]; } catch (e) {}
    return null;
  }
  function revisar(t) {
    var tb = document.getElementById(t.tb); if (!tb) return;
    var filas = tb.querySelectorAll('tr'); if (filas.length !== 1) return;
    var td = filas[0].querySelector('td.empty'); if (!td) return;
    var s = sedeEfecto(); if (!s) return;
    var L = listaCompleta(t.cache); if (!L || L.length) return;
    var txt = td.textContent.trim();
    var nuevo = t.txt(s === 'OLMOS' ? 'Olmos' : 'Piura');
    if (txt === nuevo || USUALES.indexOf(txt) < 0) return;
    td.textContent = nuevo; td.setAttribute('data-sede-vacio', s);
  }
  function vigilar(t, intento) {
    var tb = document.getElementById(t.tb);
    if (!tb) { if ((intento || 0) < 40) setTimeout(function () { vigilar(t, (intento || 0) + 1); }, 1500); return; }
    try { new MutationObserver(function () { revisar(t); }).observe(tb, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    revisar(t);
  }
  function iniciar() { TABLAS.forEach(function (t) { vigilar(t, 0); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  window._rlSedeVacio = { revisar: function () { TABLAS.forEach(revisar); } };
})();
