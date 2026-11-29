/* ═══════════════════════════════════════════════════════════════════════════
   91-vacaciones-avisos-v1.js — _VAC_AVISOS_V1 (29-nov-2026, maqueta aprobada por Joel)
   Avisos de VACACIONES al entrar al sistema: al titular, a su reemplazo y comunicado a los demás.
   ---------------------------------------------------------------------------
   · Origen: lo que Joel registra en Gestión de usuarios › 🔄 Ausencia (motivo Vacaciones, con reemplazo).
     Se lee la copia mínima que ya se publica (eti.config_eti / coberturas en Supabase): titular, reemplazo, desde, hasta.
     Este archivo SOLO LEE; no guarda nada en el servidor.
   · SOLO vacaciones. Descanso médico, accidente, licencia y otros NO se anuncian a nadie (son datos reservados).
   · Tres avisos distintos:
       1) TITULAR   — "tus vacaciones están programadas": desde 7 días antes, y un recordatorio el día anterior.
       2) REEMPLAZO — "vas a cubrir a …": desde 7 días antes, y un recordatorio el día anterior.
       3) COMUNICADO a los demás — "… sale de vacaciones del … al …, su reemplazo será …": desde 7 días antes y
          mientras duren las vacaciones; una sola vez por usuario.
   · Sedes: el comunicado lo ven solo los usuarios de la MISMA sede del titular (Piura u Olmos) y jtimoteo.
     Si la sede del titular no viene publicada, el comunicado solo lo ve jtimoteo (nunca se cruza de sede por error).
   · Cada aviso se muestra una vez por usuario y navegador; si Joel cambia las fechas, se vuelve a avisar.
   · Apagar: localStorage.rl_vac_avisos = 'off'.
   · Vista previa (solo jtimoteo, datos de ejemplo, no marca nada): rlVacAvisos.probar('titular' | 'reemplazo' | 'comunicado')
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._VAC_AVISOS_V1) return; window._VAC_AVISOS_V1 = true;
  var DIAS_ANTES = 7;          /* desde cuantos dias antes se avisa (titular, reemplazo y comunicado) */
  var DIAS_RECORDATORIO = 1;   /* recordatorio al titular y al reemplazo: el dia anterior */
  var URL_SB = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/eti/doc?forceFunctionRegion=sa-east-1';
  var DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  function apagado() { try { return localStorage.getItem('rl_vac_avisos') === 'off'; } catch (e) { return false; } }
  function hoyL() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function usuario() { try { return (typeof USER !== 'undefined' && USER && USER.usuario) ? USER : JSON.parse(sessionStorage.getItem('user') || 'null'); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bonito(n) { return String(n || '').toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }).trim(); }
  function primerNombre(U) {   /* igual que el aviso de bienvenida: "APELLIDO APELLIDO NOMBRE" en mayusculas -> la 3.a palabra */
    var n = String((U && (U.nombre || U.usuario)) || '').trim(); if (!n) return '';
    var p = n.split(/\s+/), pal = (p.length >= 3 && n === n.toUpperCase()) ? p[2] : p[0];
    pal = pal.toLowerCase(); return pal.charAt(0).toUpperCase() + pal.slice(1);
  }
  function esFecha(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')); }
  function num(s) { return Math.round(Date.parse(s + 'T00:00:00Z') / 864e5); }
  function mas(s, d) { return new Date(Date.parse(s + 'T00:00:00Z') + d * 864e5).toISOString().slice(0, 10); }
  function dmy(s) { return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
  function largo(s) { return DIAS[new Date(s + 'T00:00:00Z').getUTCDay()] + ' ' + dmy(s); }
  function ocupado() { return !!document.querySelector('#segConf, #pwOv, #ncOv, #mcOv, #cumplGate, #sedePregOv, #rlAvisoSupabase, #boOv, [data-rl-aviso]'); }
  function visto(k) { try { return !!localStorage.getItem(k); } catch (e) { return true; } }   /* sin almacenamiento no se muestra (no se repetiria sin fin) */
  function marcar(k) { try { localStorage.setItem(k, new Date().toISOString()); } catch (e) {} }

  function leer() {
    var ctl = null, t = null; try { ctl = new AbortController(); t = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 10000); } catch (e) {}
    return fetch(URL_SB, { method: 'POST', cache: 'no-store', signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ col: 'config_eti', id: 'coberturas' }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (t) clearTimeout(t);
        if (!j || !j.success || !j.existe || !j.datos || typeof j.datos.json !== 'string') return null;
        var l = null; try { l = JSON.parse(j.datos.json); } catch (e) { l = null; }
        return Array.isArray(l) ? l : null;
      })
      .catch(function () { if (t) clearTimeout(t); return null; });
  }

  /* De la lista publicada -> avisos que le tocan HOY a este usuario (funcion pura: se prueba sola) */
  function calcular(lista, U, hoy) {
    var yo = String((U && U.usuario) || '').toLowerCase().trim(), out = [];
    if (!yo || !esFecha(hoy)) return out;
    var miSede = String((U && U.empresa) || '').toUpperCase().indexOf('OLMOS') >= 0 ? 'OLMOS' : 'PIURA', dueno = yo === 'jtimoteo';
    (lista || []).forEach(function (c) {
      if (!c || String(c.tipo || '').toUpperCase().trim() !== 'VACACIONES') return;
      if (!esFecha(c.desde) || !esFecha(c.hasta) || c.hasta < c.desde) return;      /* sin fecha de retorno no se anuncia */
      var tit = String(c.titular || '').toLowerCase().trim(), rem = String(c.reemplazo || '').toLowerCase().trim();
      if (!tit || !rem || tit === rem) return;
      if (hoy > c.hasta) return;                                                       /* ya terminaron */
      var faltan = num(c.desde) - num(hoy);                                            /* dias para que empiecen (<=0: ya empezaron) */
      if (faltan > DIAS_ANTES) return;
      var base = 'rl_vac_' + String(c.id || '') + '_' + c.desde + '_' + c.hasta + '_' + rem + '_', d = { c: c, faltan: faltan, dias: num(c.hasta) - num(c.desde) + 1, retorna: mas(c.hasta, 1) };
      if (tit === yo || rem === yo) {
        if (faltan < 1) return;                                                        /* el aviso personal es ANTES de la salida */
        var rol = tit === yo ? 'titular' : 'reemplazo', etapa = faltan <= DIAS_RECORDATORIO ? 'R' : 'A';
        /* si ya vio el recordatorio no se le muestra el aviso anterior; si entra recien el dia anterior, ve solo el recordatorio */
        if (visto(base + rol + '_R_' + yo)) return;
        if (etapa === 'A' && visto(base + rol + '_A_' + yo)) return;
        out.push(Object.assign({ tipo: rol, recordatorio: etapa === 'R', llave: base + rol + '_' + etapa + '_' + yo }, d));
        return;
      }
      var sede = String(c.sede || '').toUpperCase().trim();
      if (!dueno && (!sede || sede !== miSede)) return;                                /* otra sede, o sede sin publicar: no se muestra */
      var k = base + 'com_' + yo; if (visto(k)) return;
      out.push(Object.assign({ tipo: 'comunicado', recordatorio: false, llave: k }, d));
    });
    out.sort(function (a, b) { var p = { titular: 0, reemplazo: 1, comunicado: 2 }; return (p[a.tipo] - p[b.tipo]) || String(a.c.desde).localeCompare(String(b.c.desde)); });
    return out;
  }

  function dato(et, val) {
    return '<div style="border:1px solid #D5DEEA;border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:3px;min-width:0">' +
      '<div style="font-size:11.5px;font-weight:700;letter-spacing:.06em;color:#475569">' + esc(et) + '</div>' +
      '<div style="font-size:17px;font-weight:800;color:#0B1E45;line-height:1.25">' + esc(val) + '</div></div>';
  }
  function fila(arr) { return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">' + arr.join('') + '</div>'; }
  function lista(titulo, items) {
    return '<div style="background:#F1F5FB;border-left:4px solid #0A2463;border-radius:8px;padding:12px 14px"><div style="font-size:15px;font-weight:800;color:#0B1E45;margin-bottom:6px">' + esc(titulo) + '</div>' +
      '<ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.55">' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
  }
  function mostrar(a, U, alCerrar) {
    if (document.getElementById('rlVacOv')) return false;
    var c = a.c, tit = bonito(c.titular_nombre || c.titular), rem = bonito(c.reemplazo_nombre || c.reemplazo), yoN = primerNombre(U);
    var etq, titulo, cuerpo, boton, enCurso = a.faltan < 1;
    var cuando = a.faltan === 1 ? 'mañana' : 'en ' + a.faltan + ' días';
    if (a.tipo === 'titular') {
      etq = a.recordatorio ? 'RECORDATORIO · VACACIONES' : 'AVISO PERSONAL · VACACIONES';
      titulo = a.recordatorio ? yoN + ', tus vacaciones empiezan ' + cuando : yoN + ', tus vacaciones están programadas';
      cuerpo = '<p style="margin:0;font-size:15px;line-height:1.5">Tus vacaciones fueron registradas por la Coordinación de Relaciones Laborales.</p>' +
        fila([dato('SALES', largo(c.desde)), dato('REGRESAS', largo(a.retorna)), dato('DÍAS', String(a.dias))]) +
        fila([dato('TE REEMPLAZA', rem)]) +
        lista('Antes de salir', ['Deja al día tus informes de visita y los documentos de tus casos.', 'Coordina con tu reemplazo los temas pendientes.',
          'Durante tus vacaciones tus casos, visitas y fechas programadas pasan a tu reemplazo: no figurarás como atrasado.']);
      boton = 'Entendido';
    } else if (a.tipo === 'reemplazo') {
      etq = a.recordatorio ? 'RECORDATORIO · REEMPLAZO' : 'AVISO PERSONAL · REEMPLAZO';
      titulo = a.recordatorio ? 'Desde ' + cuando + ' cubres a ' + tit : 'Vas a cubrir a ' + tit;
      cuerpo = '<p style="margin:0;font-size:15px;line-height:1.5">Del ' + esc(largo(c.desde).toLowerCase()) + ' al ' + esc(largo(c.hasta).toLowerCase()) + ' quedas a cargo de su trabajo, por vacaciones del titular.</p>' +
        fila([dato('DESDE', dmy(c.desde)), dato('HASTA', dmy(c.hasta)), dato('RETORNA EL TITULAR', dmy(a.retorna))]) +
        lista('Qué pasa a tu nombre en esas fechas', ['Los casos, las visitas y las alertas del titular.', 'Las capacitaciones y evaluaciones ETI programadas del titular.',
          'Lo que registres por él queda como “en reemplazo de ' + tit + '”.', 'Tu trabajo habitual sigue igual, salvo que la Coordinación indique otra cosa.']);
      boton = 'Entendido';
    } else {
      etq = 'COMUNICADO DE LA COORDINACIÓN DE RELACIONES LABORALES';
      titulo = enCurso ? tit + ' está de vacaciones' : tit + ' sale de vacaciones';
      cuerpo = '<p style="margin:0;font-size:15px;line-height:1.5">Les comunicamos que nuestro compañero(a) <b>' + esc(tit) + '</b> ' + (enCurso ? 'se encuentra ausente' : 'estará ausente') + ' por vacaciones.</p>' +
        fila([dato('DESDE', largo(c.desde)), dato('HASTA', largo(c.hasta)), dato('RETORNA', largo(a.retorna))]) +
        fila([dato(enCurso ? 'SU REEMPLAZO ES' : 'SU REEMPLAZO SERÁ', rem)]) +
        '<p style="margin:0;font-size:15px;line-height:1.5">Durante esas fechas, toda coordinación se hace con su reemplazo. Gracias por tenerlo en cuenta.</p>';
      boton = 'Enterado';
    }
    var ov = document.createElement('div'); ov.id = 'rlVacOv'; ov.setAttribute('data-rl-aviso', 'vacaciones-' + a.tipo); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'rlVacT');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147482000;background:rgba(15,27,51,.62);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit';
    ov.innerHTML =
      '<div style="width:min(640px,100%);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:#fff;border-radius:16px;box-shadow:0 18px 48px rgba(15,27,51,.28);color:#1E293B;text-align:left">' +
        '<div style="background:#0B1E45;color:#fff;padding:20px 28px 18px;border-bottom:5px solid #C8102E;border-radius:16px 16px 0 0">' +
          '<div style="font-size:12px;font-weight:700;letter-spacing:.14em;color:#B9C7E3">' + esc(etq) + '</div>' +
          '<h2 id="rlVacT" style="margin:6px 0 0;font-size:24px;font-weight:800;line-height:1.2;color:#fff">' + esc(titulo) + '</h2>' +
        '</div>' +
        '<div style="padding:20px 28px 24px;display:flex;flex-direction:column;gap:14px">' + cuerpo +
          '<button type="button" id="rlVacOk" style="min-height:46px;border:0;border-radius:10px;background:#0A2463;color:#fff;font:700 15px inherit;cursor:pointer">' + esc(boton) + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    document.getElementById('rlVacOk').onclick = function () { try { ov.remove(); } catch (e) {} try { alCerrar && alCerrar(); } catch (e) {} };
    return true;
  }

  function cola(avisos, U, i, n) {
    if (i >= avisos.length) return;
    if (ocupado()) { if (n < 120) setTimeout(function () { cola(avisos, U, i, n + 1); }, 2000); return; }
    var a = avisos[i];
    mostrar(a, U, function () { marcar(a.llave); setTimeout(function () { cola(avisos, U, i + 1, 0); }, 400); });
  }
  function intentar(n) {
    if (apagado()) return;
    var U = usuario();
    if (!U || !U.usuario) { if (n < 20) setTimeout(function () { intentar(n + 1); }, 1500); return; }
    leer().then(function (l) { if (!l) return; var av = calcular(l, U, hoyL()); if (av.length) cola(av, U, 0, 0); });
  }
  window.rlVacAvisos = {
    version: 1, diasAntes: DIAS_ANTES, _calcular: calcular, _mostrar: mostrar, _leer: leer,
    probar: function (tipo) {
      var U = usuario(); if (!U || String(U.usuario || '').toLowerCase().trim() !== 'jtimoteo') return 'Solo el administrador del sistema puede usar la vista previa.';
      tipo = ['titular', 'reemplazo', 'comunicado'].indexOf(tipo) >= 0 ? tipo : 'comunicado';
      var h = hoyL(), c = { id: 'ejemplo', titular: 'ejemplo1', titular_nombre: 'NOMBRE DEL TITULAR (EJEMPLO)', tipo: 'VACACIONES', desde: mas(h, 5), hasta: mas(h, 19), reemplazo: 'ejemplo2', reemplazo_nombre: 'NOMBRE DEL REEMPLAZO (EJEMPLO)' };
      mostrar({ tipo: tipo, recordatorio: false, c: c, faltan: 5, dias: 15, retorna: mas(c.hasta, 1), llave: '' }, U, null);
      return 'Vista previa con datos de ejemplo (no se guarda nada).';
    }
  };
  var arrancar = function () { setTimeout(function () { intentar(0); }, 6500); };
  if (document.readyState === 'complete') arrancar(); else window.addEventListener('load', arrancar);
})();
