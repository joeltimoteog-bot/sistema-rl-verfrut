/* ═══════════════════════════════════════════════════════════════════════════
   90-cierre-anio-v1.js — _CIERRE_ANIO_V1 (29-nov-2026, maqueta aprobada por Joel)
   Mensaje de cierre del año 2026 e inicio del 2027, UNA sola vez por usuario.
   ---------------------------------------------------------------------------
   · Quién ve qué:
       - Roles que ven todo (administrador, coordinador, jefa_rl): los totales de lo que el servidor les deja ver
         (su sede; jtimoteo y el alcance General, las dos, o la sede elegida en el selector).
       - Los demás (supervisores): SOLO sus propios registros (los que llevan su nombre como supervisor).
   · De dónde salen las cifras: la misma consulta de Estadísticas (mod/estadm/getEstadisticasAdmin, año 2026),
     con la sesión del usuario. Atenciones por fecha de atención; visitas y casos por fecha de registro.
     No se inventa nada: si el servidor no responde, NO se muestra y se vuelve a intentar en el siguiente ingreso.
   · _CIERRE_ETI_V1 (29-nov-2026, pedido de Joel): se suman Capacitaciones ETI ejecutadas y Evaluaciones ETI realizadas en 2026
     (eti.capacitaciones por fecha de ejecucion; eti.evaluaciones_conocimiento por fecha). El servidor aplica la sede.
     El supervisor ve solo las suyas (su usuario o su nombre). Si esa lectura falla, el mensaje sale sin esas dos cajas.
     Quien no ve todo y no tiene ninguna (p. ej. personal sin los sistemas ETI) tampoco ve esas cajas.
   · Cuándo: del 01/01/2027 al 31/01/2027 (hora de Lima). Una vez por usuario en cada navegador.
   · Solo lee. No guarda nada en el servidor (la marca de "ya lo vi" queda en el navegador).
   · Apagar: localStorage.rl_cierre_anio = 'off'.
   · Vista previa (solo jtimoteo, cualquier día, no marca como visto): rlCierreAnio.probar()
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._CIERRE_ANIO_V1) return; window._CIERRE_ANIO_V1 = true;
  var ANIO = 2026, DESDE = '2027-01-01', HASTA = '2027-01-31';
  var URL_EST = 'https://rl-fn-verfrut.azurewebsites.net/api/mod/estadm/getEstadisticasAdmin';
  var URL_ETI = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/eti/consultar?forceFunctionRegion=sa-east-1';
  var VEN_TODO = ['administrador', 'administrador 01', 'administrador 02', 'coordinador', 'jefa_rl'];

  function apagado() { try { return localStorage.getItem('rl_cierre_anio') === 'off'; } catch (e) { return false; } }
  function hoyL() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function usuario() { try { return (typeof USER !== 'undefined' && USER && USER.usuario) ? USER : JSON.parse(sessionStorage.getItem('user') || 'null'); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clave(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function bonito(n) { return String(n || '').toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }).trim(); }
  function miles(n) { n = Number(n) || 0; return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function ocupado() { return !!document.querySelector('#segConf, #pwOv, #ncOv, #mcOv, #cumplGate, #sedePregOv, #rlAvisoSupabase, #boOv, [data-rl-aviso]'); }
  function llave(U) { return 'rl_cierre_' + ANIO + '_' + String(U.usuario || '').toLowerCase().trim(); }
  function veTodo(U) { return VEN_TODO.indexOf(String(U.rol || '').toLowerCase().trim()) >= 0; }

  /* Devuelve { general, at, atFin, vis, visPlazo, cas, casPlazo } o null si el servidor no respondio bien */
  function leer(U) {
    return leerBase(U).then(function (d) {
      if (!d) return null;
      return leerEti(U, d.general).then(function (e) { d.eti = e; return d; }, function () { d.eti = null; return d; });
    });
  }
  function leerBase(U) {
    var general = veTodo(U), nombre = String(U.nombre || U.usuario || '').trim();
    var cuerpo = { empresa: '', mes: '', anio: ANIO, supervisor: general ? '' : nombre, rol: U.rol || '' };
    var ctl = null, t = null; try { ctl = new AbortController(); t = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 20000); } catch (e) {}
    return fetch(URL_EST, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.status === 200 ? r.json() : null; })
      .then(function (j) {
        if (t) clearTimeout(t);
        if (!j || j.success !== true || !j.data || !j.data.stats) return null;
        /* el servidor debe confirmar que filtro por el año pedido; si no, no se muestra nada */
        if (!j.data.filtros || Number(j.data.filtros.anio) !== ANIO) return null;
        var s = j.data.stats, n = function (x) { x = Number(x); return isFinite(x) && x > 0 ? x : 0; };
        if (general) {
          return { general: true, at: n(s.atenciones && s.atenciones.total), atFin: n(s.atenciones && s.atenciones.finalizados),
            vis: n(s.visitas && s.visitas.total), visPlazo: n(s.visitas && s.visitas.enPlazo), cas: n(s.casos && s.casos.total), casPlazo: n(s.casos && s.casos.enPlazo) };
        }
        /* supervisor: SOLO las filas cuyo nombre es exactamente el suyo (el filtro del servidor es "contiene") */
        var yo = clave(nombre), o = { general: false, at: 0, atFin: 0, vis: 0, visPlazo: 0, cas: 0, casPlazo: 0 }, ps = j.data.porSupervisor || {};
        if (!yo) return o;
        Object.keys(ps).forEach(function (k) {
          var x = ps[k]; if (!x || clave(x.nombre || k) !== yo) return;
          o.at += n(x.atenciones); o.atFin += n(x.atFinalizados);
          o.vis += n(x.visitas); o.visPlazo += Math.max(0, n(x.visitas) - n(x.viRetrasadas));
          o.cas += n(x.casos); o.casPlazo += Math.max(0, n(x.casos) - n(x.caRetrasados));
        });
        return o;
      })
      .catch(function () { if (t) clearTimeout(t); return null; });
  }

  /* _CIERRE_ETI_V1: { cap, ev } del año, o null si no se pudo leer */
  function palabras(s) { return clave(s).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(function (w) { return w.length > 2; }); }
  function mismaPersona(a, b) {   /* igual que los avisos de pendientes: nombre igual, o 2+ palabras en comun (ALEX ~ ALEXANDER) */
    var x = clave(a), y = clave(b); if (!x || !y) return false; if (x === y) return true;
    var A = palabras(a), B = palabras(b), ig = function (p, q) { return p === q || (p.length >= 4 && q.length >= 4 && (p.indexOf(q) === 0 || q.indexOf(p) === 0)); };
    return A.filter(function (w) { return B.some(function (v) { return ig(w, v); }); }).length >= 2;
  }
  function etiCol(col) {
    var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    if (!tk) return Promise.resolve(null);
    var ctl = null, t = null; try { ctl = new AbortController(); t = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 15000); } catch (e) {}
    return fetch(URL_ETI, { method: 'POST', signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk }, body: JSON.stringify({ col: col, filtros: [], limite: 20000 }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (t) clearTimeout(t); if (!j || j.success !== true || !Array.isArray(j.docs)) return null; return j.docs.map(function (d) { return (d && d.datos) || {}; }); })
      .catch(function () { if (t) clearTimeout(t); return null; });
  }
  function leerEti(U, general) {
    var yoU = String(U.usuario || '').toLowerCase().trim(), yoN = String(U.nombre || '').trim(), pre = ANIO + '-';
    var delAnio = function (f) { return typeof f === 'string' && /^\d{4}-\d{2}-\d{2}/.test(f) && f.indexOf(pre) === 0; };
    /* _CIERRE_EVAL_TRAB_V1 (19-dic-2026, decision de Joel): las evaluaciones se cuentan IGUAL que el informe de Evaluaciones ETI,
       una por trabajador evaluado: manuales = suma de las personas de cada ruta (ne); QR = una por respuesta, sin las de prueba
       (_QR_PRUEBA_V1: antes del 15-oct-2026 o ruta "Gestion Humana"). Antes contaba registros (16 sesiones, no trabajadores). */
    var prueba = function (r) { return String(r.fecha || '') < '2026-10-15' || /GESTI[OÓ]N HUMANA/i.test(String(r.ruta || '')); };
    return Promise.all([etiCol('capacitaciones'), etiCol('evaluaciones_conocimiento'), etiCol('respuestas_qr')]).then(function (x) {
      if (!x[0] || !x[1] || !x[2]) return null;
      var cap = x[0].filter(function (r) { return delAnio(r.fechaEjecucion || r.fecha) && (general || mismaPersona(r.supervisor, yoN) || mismaPersona(r.registradoPor, yoN)); }).length;
      var man = x[1].filter(function (r) { return delAnio(r.fecha) && r.modalidad !== 'QR' && (general || (yoU && String(r.usuario || '').toLowerCase().trim() === yoU) || mismaPersona(r.sup, yoN) || mismaPersona(r.nomUsuario, yoN)); })
        .reduce(function (s, r) { return s + (Array.isArray(r.rutas) ? r.rutas : []).reduce(function (a, q) { return a + ((+(q && q.ne)) || 1); }, 0); }, 0);
      var qr = x[2].filter(function (r) { return delAnio(r.fecha) && !prueba(r) && (general || mismaPersona(r.sup, yoN)); }).length;
      return { cap: cap, ev: man + qr };
    }).catch(function () { return null; });
  }

  function caja(valor, texto) {
    return '<div style="border:1px solid #D5DEEA;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:2px;min-width:0">' +
      '<div style="font-size:26px;font-weight:800;color:#0B1E45;line-height:1.15">' + esc(valor) + '</div>' +
      '<div style="font-size:13px;font-weight:600;color:#475569;line-height:1.3">' + esc(texto) + '</div></div>';
  }
  function mostrar(U, d, alCerrar) {
    if (document.getElementById('rlCierreAnioOv')) return;
    var nombre = bonito(U.nombre || U.usuario), e = d.eti || null;
    var conEti = !!e && (d.general || e.cap > 0 || e.ev > 0), sinCifras = !(d.at || d.vis || d.cas || conEti);
    var sub = d.general ? 'Resultados generales del equipo' : nombre;
    var intro = sinCifras
      ? 'Gracias por tu trabajo de este año.'
      : (d.general
        ? 'Gracias por el trabajo de este año. Estos son los resultados registrados en el sistema, del 1 de enero al 31 de diciembre de ' + ANIO + '.'
        : 'Gracias por tu trabajo de este año. Estos son tus resultados registrados en el sistema, del 1 de enero al 31 de diciembre de ' + ANIO + '.');
    var cajas = sinCifras ? '' :
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">' +
        caja(miles(d.at), 'Atenciones registradas') + caja(miles(d.atFin), 'Atenciones finalizadas') +
        caja(miles(d.cas), 'Casos registrados') + caja(miles(d.casPlazo), 'Casos en plazo') +
        caja(miles(d.vis), 'Visitas de campo') + caja(miles(d.visPlazo), 'Visitas en plazo') +
        (conEti ? caja(miles(e.cap), 'Capacitaciones ETI ejecutadas') + caja(miles(e.ev), 'Evaluaciones ETI (una por trabajador)') : '') +
      '</div>';
    var ov = document.createElement('div'); ov.id = 'rlCierreAnioOv'; ov.setAttribute('data-rl-aviso', 'cierre'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'rlCierreAnioT');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147482000;background:rgba(15,27,51,.62);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit';
    ov.innerHTML =
      '<div style="width:min(640px,100%);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:#fff;border-radius:16px;box-shadow:0 18px 48px rgba(15,27,51,.28);color:#1E293B;text-align:left">' +
        '<div style="background:#0B1E45;color:#fff;padding:20px 28px 18px;border-bottom:5px solid #C8102E;border-radius:16px 16px 0 0">' +
          '<div style="font-size:12px;font-weight:700;letter-spacing:.14em;color:#B9C7E3">UNIFRUTTI PERÚ · SISTEMA RR.LL.</div>' +
          '<h2 id="rlCierreAnioT" style="margin:6px 0 4px;font-size:26px;font-weight:800;line-height:1.2;color:#fff">Cerramos el año ' + ANIO + '</h2>' +
          '<div style="font-size:15px;color:#DCE5F5">' + esc(sub) + '</div>' +
        '</div>' +
        '<div style="padding:20px 28px 24px;display:flex;flex-direction:column;gap:16px">' +
          '<p style="margin:0;font-size:15px;line-height:1.5">' + esc(intro) + '</p>' + cajas +
          '<div style="background:#F1F5FB;border-left:4px solid #0A2463;border-radius:8px;padding:12px 14px">' +
            '<div style="font-size:16px;font-weight:800;color:#0B1E45">Damos inicio al año ' + (ANIO + 1) + '</div>' +
            '<div style="font-size:14px;line-height:1.5;margin-top:4px">Los indicadores del nuevo año empiezan desde el 1 de enero. Todo lo registrado en ' + ANIO + ' queda guardado y se puede consultar cuando se necesite.</div>' +
          '</div>' +
          '<button type="button" id="rlCierreAnioOk" style="min-height:46px;border:0;border-radius:10px;background:#0A2463;color:#fff;font:700 15px inherit;cursor:pointer">Empezar ' + (ANIO + 1) + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    document.getElementById('rlCierreAnioOk').onclick = function () { try { ov.remove(); } catch (e) {} try { alCerrar && alCerrar(); } catch (e) {} };
  }

  function intentar(n) {
    if (apagado()) return;
    var U = usuario();
    if (!U || !U.usuario) { if (n < 20) setTimeout(function () { intentar(n + 1); }, 1500); return; }
    var h = hoyL(); if (h < DESDE || h > HASTA) return;
    var k = llave(U); try { if (localStorage.getItem(k)) return; } catch (e) { return; }
    if (ocupado()) { if (n < 120) setTimeout(function () { intentar(n + 1); }, 2000); return; }
    leer(U).then(function (d) {
      if (!d) return;                                   /* sin respuesta buena: se intenta en el proximo ingreso */
      (function esperar(m) {
        if (ocupado()) { if (m < 120) setTimeout(function () { esperar(m + 1); }, 2000); return; }
        mostrar(U, d, function () { try { localStorage.setItem(k, new Date().toISOString()); } catch (e) {} });
      })(0);
    });
  }
  window.rlCierreAnio = {
    version: 3, anio: ANIO, desde: DESDE, hasta: HASTA,
    /* vista previa: solo jtimoteo; usa las cifras reales de hoy; no marca como visto */
    probar: function () {
      var U = usuario(); if (!U || String(U.usuario || '').toLowerCase().trim() !== 'jtimoteo') return Promise.resolve('Solo el administrador del sistema puede usar la vista previa.');
      return leer(U).then(function (d) { if (!d) return 'El servidor no respondió: no se muestra nada (así se comportará también en enero).'; mostrar(U, d, null); return d; });
    },
    _leer: leer, _mostrar: mostrar
  };
  var arrancar = function () { setTimeout(function () { intentar(0); }, 5000); };
  if (document.readyState === 'complete') arrancar(); else window.addEventListener('load', arrancar);
})();
