/* ═══════════════════════════════════════════════════════════════════════════
   bajas-rl.js — _RL_BAJAS_V1 (05-dic-2026, decision de Joel: "si le doy de baja no debe aparecer en ningun modulo")
   Listas del Sistema RR.LL. que salen de listas fijas del codigo y no se enteraban de las bajas:
     · PARA ELEGIR (vSup = supervisor de la visita, eval_supervisor = supervisor a evaluar en Evaluacion 360):
       quien fue ELIMINADO se QUITA (si un registro antiguo ya lo tiene elegido, se conserva).
     · PARA CONSULTAR (filtSupRank, infSup de Evaluacion 360): pasa al final, en "Dados de baja (solo consulta)".
     · Lista de bajas: usuarios/lista?bajas=1 del servidor (solo usuario y nombre), con la sesion del RR.LL.
     · Coincidencia ESTRICTA: por usuario, o el nombre completo (todas sus palabras, minimo 2).
   Apagar en un navegador: localStorage.rl_bajas = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._RL_BAJAS_V1) return; window._RL_BAJAS_V1 = true;
  try { if (localStorage.getItem('rl_bajas') === 'off') return; } catch (e) {}
  var URL = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/usuarios/lista?bajas=1&forceFunctionRegion=sa-east-1';
  var CLAVE = 'rl_bajas_cache', MODO = { vSup: 'quitar', eval_supervisor: 'quitar', filtSupRank: 'grupo', infSup: 'grupo' }, IDS = Object.keys(MODO), ETIQ = 'Dados de baja (solo consulta)';
  var N = function (s) { return String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var P = function (s) { return N(s).split(' ').filter(function (w) { return w.length >= 3 && !/^[0-9]+$/.test(w); }); };
  var B = { usuarios: {}, nombres: [] };
  function cargar(lista) {
    var u = {}, n = [];
    (lista || []).forEach(function (x) { var k = String(x.usuario || '').toLowerCase().trim(); if (k && k !== 'jtimoteo') { u[k] = 1; if (x.nombre) n.push(x.nombre); } });
    B = { usuarios: u, nombres: n };
  }
  function esBaja(texto) {
    var t = String(texto || '').trim(); if (!t) return false;
    if (B.usuarios[t.toLowerCase()]) return true;
    var A = P(t); if (A.length < 2) return false;
    return B.nombres.some(function (nom) { var C = P(nom); if (C.length < 2) return false; var c = A.length <= C.length ? A : C, l = A.length <= C.length ? C : A; return c.every(function (w) { return l.indexOf(w) >= 0; }); });
  }
  window.rlEsBaja = esBaja;
  var ocupado = false;
  function quitar(sel) {
    var val = sel.value, hubo = false;
    Array.prototype.slice.call(sel.options).forEach(function (o) {
      var v = String(o.value || ''); if (!v || o.value === val) return;   /* el ya elegido (registro antiguo) se conserva */
      if (esBaja(v) || esBaja(o.textContent)) { o.parentNode.removeChild(o); hubo = true; }
    });
    return hubo;
  }
  function agrupar(sel) {
    if (!sel || ocupado) return;
    ocupado = true;
    if (MODO[sel.id] === 'quitar') { try { quitar(sel); } catch (e) {} ocupado = false; return; }
    try {
      var val = sel.value, viejo = sel.querySelector('optgroup[data-bajas]');
      /* sin cambios si ya esta bien (evita un ciclo con el vigilante): bajas solo dentro del grupo, activos solo fuera */
      var bien = true;
      Array.prototype.slice.call(sel.options).forEach(function (o) {
        var v = String(o.value || ''); if (!v || /^(todos|todas)$/i.test(v)) { if (o.parentNode !== sel) bien = false; return; }
        var dentro = o.parentNode && o.parentNode.getAttribute && o.parentNode.getAttribute('data-bajas') === '1';
        if ((esBaja(v) || esBaja(o.textContent)) !== !!dentro) bien = false;
      });
      if (viejo && !viejo.children.length) bien = false;
      if (bien && (viejo ? viejo === sel.lastElementChild : true)) { ocupado = false; return; }
      if (viejo) { while (viejo.firstChild) sel.appendChild(viejo.firstChild); viejo.parentNode.removeChild(viejo); }   /* rehacer desde cero */
      var bajas = [];
      Array.prototype.slice.call(sel.options).forEach(function (o) {
        var v = String(o.value || ''), t = String(o.textContent || '');
        if (!v || /^(todos|todas)$/i.test(v)) return;            /* "Todos" se queda arriba */
        if (esBaja(v) || esBaja(t)) bajas.push(o);
      });
      if (bajas.length) {
        var g = document.createElement('optgroup'); g.label = '── ' + ETIQ + ' ──'; g.setAttribute('data-bajas', '1');
        bajas.forEach(function (o) { g.appendChild(o); });
        sel.appendChild(g);
      }
      if (val !== undefined) sel.value = val;
    } catch (e) { try { console.warn('[_RL_BAJAS_V1]', e.message); } catch (x) {} }
    ocupado = false;
  }
  function todos() { IDS.forEach(function (id) { agrupar(document.getElementById(id)); }); }
  function vigilar() {
    if (typeof MutationObserver === 'undefined') return;
    IDS.forEach(function (id) {
      var el = document.getElementById(id); if (!el || el._bsBajas) return; el._bsBajas = true;
      new MutationObserver(function () { if (!ocupado) agrupar(el); }).observe(el, { childList: true });
    });
  }
  try { cargar(JSON.parse(localStorage.getItem(CLAVE) || '[]')); } catch (e) {}
  function token() { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } }
  function refrescar() {
    var tk = token(); if (!tk || typeof fetch !== 'function') return;
    fetch(URL, { headers: { Authorization: 'Bearer ' + tk } }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.success || !Array.isArray(j.bajas)) return;
      try { localStorage.setItem(CLAVE, JSON.stringify(j.bajas)); } catch (e) {}
      cargar(j.bajas); todos();
    }).catch(function () {});
  }
  function iniciar() { vigilar(); todos(); refrescar(); setInterval(function () { vigilar(); todos(); }, 3000); setTimeout(refrescar, 5000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
