/* ═══════════════════════════════════════════════════════════════════════════
   24-bajas-rl-v1.js — _BAJAS_RL_V1 (04-dic-2026, decision de Joel)
   Quien fue ELIMINADO en el Sistema RR.LL. deja de salir en las listas desplegables de Evaluaciones ETI
   (supervisores y usuarios). Lo que registro se conserva y se sigue viendo en el historial.
     · La lista de bajas la entrega el servidor: usuarios/lista?bajas=1 (solo usuario y nombre).
     · Se usa el mismo mecanismo que ya existia: en SUPERVISORES activo:false (los desplegables ya filtran
       con s.activo!==false) y en getUsuarios() se trata como "eliminado" (oculto, historial conservado).
     · Coincidencia ESTRICTA: por usuario; o el nombre con todas sus palabras. Nunca por parecido.
     · La ultima lista se guarda en el navegador para aplicarla al abrir; luego se refresca con el servidor.
   Apagar en un navegador: localStorage.eti_bajas_rl = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._BAJAS_RL_V1) return; window._BAJAS_RL_V1 = true;
  try { if (localStorage.getItem('eti_bajas_rl') === 'off') return; } catch (e) {}
  var URL = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/usuarios/lista?bajas=1&forceFunctionRegion=sa-east-1';
  var CLAVE = 'eti_bajas_rl_cache';
  var N = function (s) { return String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var palabras = function (s) { return N(s).split(' ').filter(function (w) { return w.length >= 3; }); };
  function mismoNombre(a, b) {   /* todas las palabras del nombre mas corto estan en el otro (minimo 2 palabras) */
    var A = palabras(a), B = palabras(b); if (A.length < 2 || B.length < 2) return false;
    var c = A.length <= B.length ? A : B, l = A.length <= B.length ? B : A;
    return c.every(function (w) { return l.indexOf(w) >= 0; });
  }
  var BAJAS = { usuarios: {}, nombres: [] };
  window.etiBajasRL = function () { return BAJAS; };
  function cargarLista(lista) {
    var u = {}, n = [];
    (lista || []).forEach(function (x) { var k = String(x.usuario || '').toLowerCase().trim(); if (k && k !== 'jtimoteo') { u[k] = 1; if (x.nombre) n.push(x.nombre); } });
    BAJAS = { usuarios: u, nombres: n };
  }
  function esBajaUsuario(user) { return !!BAJAS.usuarios[String(user || '').toLowerCase().trim()]; }
  function esBajaNombre(nom) {
    if (!nom) return false;
    try {   /* por usuario: el nombre exacto de la lista de usuarios de Evaluaciones -> su usuario */
      var base = (typeof USUARIOS_BASE !== 'undefined' ? USUARIOS_BASE : []);
      for (var i = 0; i < base.length; i++) if (N(base[i].nom) === N(nom) && esBajaUsuario(base[i].user)) return true;
    } catch (e) {}
    for (var j = 0; j < BAJAS.nombres.length; j++) if (N(BAJAS.nombres[j]) === N(nom) || mismoNombre(BAJAS.nombres[j], nom)) return true;
    return false;
  }
  window.etiEsBajaRL = function (userOnom) { return esBajaUsuario(userOnom) || esBajaNombre(userOnom); };
  var marcados = [];
  function aplicar() {
    try {
      if (typeof SUPERVISORES === 'undefined' || !Array.isArray(SUPERVISORES)) return;
      marcados.forEach(function (s) { if (s._bajaRL) { s.activo = s._activoAntes; delete s._bajaRL; delete s._activoAntes; } }); marcados = [];
      SUPERVISORES.forEach(function (s) {
        if (s.rol === 'Administrador') return;
        if (esBajaNombre(s.nom)) { s._activoAntes = s.activo; s._bajaRL = true; s.activo = false; marcados.push(s); }
      });
    } catch (e) { console.warn('[_BAJAS_RL_V1]', e.message); }
  }
  /* getUsuarios(): las bajas del RR.LL. cuentan como "eliminado" (con incluirEliminados=true se siguen viendo, igual que hoy) */
  try {
    if (typeof getUsuarios === 'function' && !getUsuarios._bajasRL) {
      var orig = getUsuarios;
      var nuevo = function (incluirEliminados) { var r = orig.apply(this, arguments); return incluirEliminados ? r : r.filter(function (u) { return !esBajaUsuario(u && u.user); }); };
      nuevo._bajasRL = true;
      getUsuarios = nuevo;   /* eslint-disable-line no-global-assign */
    }
  } catch (e) { console.warn('[_BAJAS_RL_V1] getUsuarios:', e.message); }
  try { cargarLista(JSON.parse(localStorage.getItem(CLAVE) || '[]')); aplicar(); } catch (e) {}
  function refrescar() {
    var tk = ''; try { tk = sessionStorage.getItem('eti_token') || ''; } catch (e) {}
    if (!tk || typeof fetch !== 'function') return;
    fetch(URL, { headers: { Authorization: 'Bearer ' + tk } }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.success || !Array.isArray(j.bajas)) return;
      try { localStorage.setItem(CLAVE, JSON.stringify(j.bajas)); } catch (e) {}
      cargarLista(j.bajas); aplicar();
      console.log('[_BAJAS_RL_V1] ' + j.bajas.length + ' usuario(s) dado(s) de baja en el RR.LL.: ocultos en las listas');
    }).catch(function () {});
  }
  refrescar(); setTimeout(refrescar, 4000);   /* por si la sesion se abre despues de cargar la pagina */
})();
