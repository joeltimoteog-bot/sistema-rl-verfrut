/* _FERIADOS_SECTOR_V1 (09-dic-2026, decision de Joel) — feriados y canjes por SEDE y SECTOR
   Antes un canje valia para todos. Ahora el panel 📅 Feriados del Monitor guarda, ademas, REGLAS DE CANJE:
     { id, nombre, sede: 'PIURA' | 'OLMOS' | 'TODAS', sectores: [{codigo, nombre, claves}] (vacio = todos los de la sede),
       excluir: [{codigo, nombre, claves}] (solo en reglas de toda la sede: sectores a los que NO se aplica),
       dias: { 'aaaa-mm-dd': 'trabaja' | 'descansa' }, activa }
   Que regla manda en un dia, para un usuario:
     1) la regla de SU SECTOR que nombre ese dia; 2) si no hay, la regla de TODA SU SEDE; 3) si no, la de AMBAS SEDES;
     4) si ninguna nombra el dia: lo de siempre (feriado nacional = descansa, salvo "Se trabaja"; descansos por canje = descansa).
   Sede del usuario: OLMOS si su empresa o su sector es de Olmos (OLMOS, BOMAREA, PIRONA, MOSQUETA, HEFEI, LEFKADA); si no, PIURA.
   Lo usan: el login (index.html), el cierre automatico (presencia.js) y el panel del Monitor.
   Las reglas se guardan en Supabase (eti.config_eti / feriados_rl, campo reglas) y se copian en este equipo (rl_feriados_reglas).
   Apagar en un navegador (vuelve a la regla de antes, igual para todos): localStorage.rl_feriados_sector = 'off'. */
(function () {
  'use strict';
  if (window.RLFeriados) return;
  var FIJOS = { '01-01': 'Año Nuevo', '05-01': 'Día del Trabajo', '06-07': 'Batalla de Arica', '06-29': 'San Pedro y San Pablo',
    '07-23': 'Día de la Fuerza Aérea', '07-28': 'Fiestas Patrias', '07-29': 'Fiestas Patrias', '08-06': 'Batalla de Junín',
    '08-30': 'Santa Rosa de Lima', '10-08': 'Combate de Angamos', '11-01': 'Todos los Santos', '12-08': 'Inmaculada Concepción',
    '12-09': 'Batalla de Ayacucho', '12-25': 'Navidad' };
  var MOVILES = { 2026: { '04-02': 'Jueves Santo', '04-03': 'Viernes Santo' }, 2027: { '03-25': 'Jueves Santo', '03-26': 'Viernes Santo' },
    2028: { '04-13': 'Jueves Santo', '04-14': 'Viernes Santo' } };
  var OLMOS = ['OLMOS', 'BOMAREA', 'PIRONA', 'MOSQUETA', 'HEFEI', 'LEFKADA'];
  function off() { try { return localStorage.getItem('rl_feriados_sector') === 'off'; } catch (e) { return false; } }
  function norm(s) {
    return String(s == null ? '' : s).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^SECTOR /, '').trim();
  }
  function iso(d) {
    if (typeof d === 'string') return d.slice(0, 10);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function feriado(i) { var md = i.slice(5, 10), a = +i.slice(0, 4); return FIJOS[md] || (MOVILES[a] || {})[md] || null; }
  function feriadosDelAnio(a) {
    var out = [];
    Object.keys(FIJOS).forEach(function (md) { out.push({ iso: a + '-' + md, nombre: FIJOS[md] }); });
    Object.keys(MOVILES[a] || {}).forEach(function (md) { out.push({ iso: a + '-' + md, nombre: MOVILES[a][md] }); });
    return out.sort(function (x, y) { return x.iso < y.iso ? -1 : 1; });
  }
  function sedeDe(u) {
    var t = norm((u && u.empresa) || '') + ' ' + norm((u && u.sector) || '');
    return OLMOS.some(function (k) { return t.indexOf(k) >= 0; }) ? 'OLMOS' : 'PIURA';
  }
  function sectorDe(u) { return norm((u && u.sector) || ''); }
  function enSector(regla, sk) {
    if (!sk) return false;
    return (regla.sectores || []).some(function (s) {
      return (s.claves || [s.nombre, s.codigo]).some(function (c) { var k = norm(c); return !!k && (k === sk || k.replace(/ /g, '') === sk.replace(/ /g, '')); });
    });
  }
  function cfgLocal() {
    var c = { canjeados: [], descansos: [], reglas: [] };
    try { var a = JSON.parse(localStorage.getItem('rl_feriados_cfg') || 'null') || {}; c.canjeados = a.canjeados || []; c.descansos = a.descansos || []; } catch (e) {}
    try { var b = JSON.parse(localStorage.getItem('rl_feriados_reglas') || 'null') || {}; c.reglas = Array.isArray(b.reglas) ? b.reglas : []; } catch (e) {}
    return c;
  }
  function guardarReglas(reglas) {
    try { localStorage.setItem('rl_feriados_reglas', JSON.stringify({ ts: Date.now(), reglas: Array.isArray(reglas) ? reglas : [] })); } catch (e) {}
  }
  /* regla que manda ese dia para ese usuario (o null) */
  function reglaDe(i, u, reglas) {
    var sede = sedeDe(u), sk = sectorDe(u);
    var act = (reglas || []).filter(function (r) { return r && r.activa !== false && r.dias && (r.dias[i] === 'trabaja' || r.dias[i] === 'descansa'); });
    var nivel1 = act.filter(function (r) { return (r.sectores || []).length && (r.sede === sede || r.sede === 'TODAS') && enSector(r, sk); });
    if (nivel1.length) return nivel1[nivel1.length - 1];
    var libre = function (r) { return !(r.excluir || []).length || !enSector({ sectores: r.excluir }, sk); };
    var nivel2 = act.filter(function (r) { return !(r.sectores || []).length && r.sede === sede && libre(r); });
    if (nivel2.length) return nivel2[nivel2.length - 1];
    var nivel3 = act.filter(function (r) { return !(r.sectores || []).length && r.sede === 'TODAS' && libre(r); });
    return nivel3.length ? nivel3[nivel3.length - 1] : null;
  }
  /* -> { no: true|false, nombre, regla, origen } */
  function estado(d, u, cfg) {
    cfg = cfg || cfgLocal();
    var i = iso(d), fer = feriado(i);
    if (!off()) {
      var r = reglaDe(i, u, cfg.reglas);
      if (r) {
        if (r.dias[i] === 'descansa') return { no: true, nombre: fer ? 'Feriado — ' + fer : 'Descanso por canje — ' + (r.nombre || 'regla'), regla: r, origen: 'regla' };
        return { no: false, nombre: fer ? 'Feriado trabajado — ' + fer : 'Día trabajado por canje', regla: r, origen: 'regla' };
      }
    }
    if ((cfg.descansos || []).indexOf(i) >= 0) return { no: true, nombre: 'Descanso por canje de feriado', origen: 'todos' };
    if (fer && (cfg.canjeados || []).indexOf(i) < 0) return { no: true, nombre: 'Feriado — ' + fer, origen: 'nacional' };
    if (fer) return { no: false, nombre: 'Feriado trabajado — ' + fer, origen: 'todos' };
    return { no: false, nombre: '', origen: '' };
  }
  function usuarioSesion() { try { return JSON.parse(sessionStorage.getItem('user') || 'null'); } catch (e) { return null; } }
  window.RLFeriados = { estado: estado, reglaDe: reglaDe, sedeDe: sedeDe, sectorDe: sectorDe, norm: norm, iso: iso, feriado: feriado,
    feriadosDelAnio: feriadosDelAnio, cfgLocal: cfgLocal, guardarReglas: guardarReglas, usuarioSesion: usuarioSesion, OLMOS: OLMOS, version: 1 };
})();
