/* ════════════════════════════════════════════════════════════════════════════
 *  RL_HORARIO_SESION_V1 (15-ago-2026) — Revisar el horario DURANTE la sesión
 *  ---------------------------------------------------------------------------
 *  EL PROBLEMA: la restricción de horario (index.html:409) solo se comprobaba
 *  AL INICIAR SESIÓN. Un supervisor que entraba a las 16:40 y dejaba la pestaña
 *  abierta seguía dentro a las 22:00: nadie le volvía a preguntar la hora.
 *
 *  ESTO LO ARREGLA: vuelve a comprobar el horario cada 5 minutos mientras la
 *  sesión está abierta, y cada vez que el usuario vuelve a la pestaña. Si quedó
 *  fuera de horario, cierra la sesión y lo manda al login.
 *
 *  RESPETA: los roles exentos (administrador, coordinador, jefa_rl...), el campo
 *  sin_restriccion, y los accesos temporales aprobados que sigan vigentes.
 *  La regla es EXACTAMENTE la misma de index.html: no inventa horarios nuevos.
 *
 *  AVISA ANTES: 10 minutos antes del cierre muestra un aviso, para que a nadie
 *  se le corte la sesión con un formulario a medio llenar.
 *
 *  Va en presencia.js porque es el único archivo que cargan las 9 páginas
 *  internas. Todo dentro de try/catch: ante cualquier error NO cierra la sesión.
 * ══════════════════════════════════════════════════════════════════════════ */
(function () {
  try {
    if (window.__RL_HORARIO_V1__) return;
    window.__RL_HORARIO_V1__ = true;

    /* _HORARIO_SOLO_ADMIN_V1: la excepcion es por USUARIO, no por rol.
       Solo quien este en esta lista puede seguir dentro fuera de horario.
       Para agregar a alguien, ponlo AQUI y tambien en USUARIOS_SIN_HORARIO
       de index.html: son los dos sitios, y tienen que coincidir. */
    var USUARIOS_SIN_HORARIO = ['jtimoteo'];
    var HORA_INI = 5.5;      // 05:30
    var HORA_FIN = 17;       // 17:00
    var CADA_MS  = 5 * 60 * 1000;
    var avisado  = false;

    /* _FERIADOS_SESION_V2 (09-oct-2026): feriado no canjeado o descanso por canje
       (panel 📅 Feriados del Monitor, Firestore config_rl/feriados) = dia no laborable:
       la sesion se cierra igual que fuera de horario. El horario propio NO abre ese dia;
       solo un acceso temporal aprobado a mano. Misma regla que el login (index.html). */
    var FER_FIJOS = ['01-01','05-01','06-07','06-29','07-23','07-28','07-29','08-06','08-30','10-08','11-01','12-08','12-09','12-25'];
    var FER_MOV = { 2026: ['04-02','04-03'], 2027: ['03-25','03-26'], 2028: ['04-13','04-14'] };
    /* _FERIADOS_SUPABASE_V1 (27-nov-2026): primero Supabase; si no responde o aun no existe, Firestore como antes.
       Volver atras: localStorage.rl_feriados_fuente = 'firestore'. */
    var ferSupabase = function(){ try { if (localStorage.getItem('rl_feriados_fuente') === 'firestore') return Promise.resolve(false); } catch (e0) {}
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null, t = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, 6000);
    return fetch('https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/eti/doc?forceFunctionRegion=sa-east-1', { method: 'POST', cache: 'no-store', signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ col: 'config_eti', id: 'feriados_rl' }) })
      .then(function (r) { clearTimeout(t); return r.ok ? r.json() : null; }, function () { clearTimeout(t); return null; })
      .then(function (j) {
        var d = j && j.success && j.existe && j.datos;
        if (!d || !Array.isArray(d.canjeados) || !Array.isArray(d.descansos)) return false;
        try { localStorage.setItem('rl_feriados_cfg', JSON.stringify({ ts: Date.now(), canjeados: d.canjeados.map(String), descansos: d.descansos.map(String), fuente: 'supabase' })); } catch (e) {}
        try { localStorage.setItem('rl_feriados_reglas', JSON.stringify({ ts: Date.now(), reglas: Array.isArray(d.reglas) ? d.reglas : [] })); } catch (e) {}   /* _FERIADOS_SECTOR_V1 */
        return true;
      }).catch(function () { return false; });
  };
    function ferRefrescar() {
      try { ferSupabase().then(function (ok) { if (!ok) ferFirestore(); }).catch(function () { ferFirestore(); }); } catch (e) { ferFirestore(); }
    }
    function ferFirestore() {
      try {
        fetch('https://firestore.googleapis.com/v1/projects/sistema-eti-verfrut/databases/(default)/documents/config_rl/feriados?key=AIzaSyAv-1VcbT8VCerClNAeVtVXzOxhSffeDpc', { cache: 'no-store' })
          .then(function (r) { return r.json(); }).then(function (d) {
            if (!d || !d.fields) return;
            var arr = function (v) { return ((v && v.arrayValue && v.arrayValue.values) || []).map(function (x) { return x.stringValue || ''; }).filter(Boolean); };
            try { localStorage.setItem('rl_feriados_cfg', JSON.stringify({ ts: Date.now(), canjeados: arr(d.fields.canjeados), descansos: arr(d.fields.descansos) })); } catch (e) {}
          }).catch(function () {});
      } catch (e) {}
    }
    ferRefrescar();
    setInterval(ferRefrescar, 10 * 60 * 1000);
    /* _FERIADOS_SECTOR_V1 (09-dic-2026): la regla por sede y sector vive en feriados-sector-v1.js (se carga aqui si la pagina no la trae) */
    try { if (!window.RLFeriados && !document.getElementById('rlFerSectorJs')) { var sF = document.createElement('script'); sF.id = 'rlFerSectorJs'; sF.src = '/sistema-rl-verfrut/frontend/js/feriados-sector-v1.js?v=1'; (document.head || document.documentElement).appendChild(sF); } } catch (eF) {}
    function hoyNoLaborable() {
      try { if (window.RLFeriados) return !!window.RLFeriados.estado(new Date(), window.RLFeriados.usuarioSesion()).no; } catch (eS) {}
      try {
        var a = new Date(), md = ('0' + (a.getMonth() + 1)).slice(-2) + '-' + ('0' + a.getDate()).slice(-2), iso = a.getFullYear() + '-' + md;
        var c = JSON.parse(localStorage.getItem('rl_feriados_cfg') || 'null') || {};
        if ((c.descansos || []).indexOf(iso) >= 0) return true;
        var fer = FER_FIJOS.indexOf(md) >= 0 || (FER_MOV[a.getFullYear()] || []).indexOf(md) >= 0;
        return fer && (c.canjeados || []).indexOf(iso) < 0;
      } catch (e) { return false; }
    }

    // Misma regla que verificarHorarioLogin() de index.html
    function fueraDeHorario(user) {
      var usuario = String((user && user.usuario) || '').toLowerCase().trim();
      if (USUARIOS_SIN_HORARIO.indexOf(usuario) >= 0) return false;
      if (user && user.sin_restriccion) return false;

      var a = new Date();
      var mes = a.getMonth() + 1, dia = a.getDate(), dow = a.getDay();
      var h = a.getHours() + a.getMinutes() / 60;
      var esAlta = mes > 6 || (mes === 6 && dia >= 27);

      if (hoyNoLaborable()) return true;          // _FERIADOS_SESION_V2
      if (dow === 0 || dow === 6) return true;   // _LUNVIE_V1 (26-set-2026): Lun-Vie en toda temporada
      return (h < HORA_INI || h >= HORA_FIN);
    }

    function accesoTemporalVigente() {
      try {
        var raw = sessionStorage.getItem('accesoTemporal');
        if (!raw) return false;
        var a = JSON.parse(raw);
        if (!a || !a.activo) return false;
        if (a.fuente === 'horario_propio' && hoyNoLaborable()) return false;   // _FERIADOS_SESION_V2
        if (!a.expiraEn) return true;                 // sin fecha de fin: no expulsar
        return Number(a.expiraEn) > Date.now();
      } catch (e) { return true; }                    // ante la duda, NO expulsar
    }

    /* _AH_PRESENCIA_V1 (23-set-2026): antes de avisar o cerrar la sesion se
       consulta el HORARIO PROPIO que el administrador le asigno (hoja ACCESO
       HORARIOS). Si esta dentro de su horario, se guarda como acceso vigente
       hasta su hora de fin y NO se cierra la sesion. Antes solo se miraba al
       iniciar sesion fuera de 05:30-17:00, y quien entraba antes de las 17:00
       era expulsado a las 17:00 aunque su horario llegara a las 23:00. */
    var AH_API = 'https://script.google.com/macros/s/AKfycbxZP3UGad-XwRl7sCYmTxeex57b1hEfmqslhe5x0IOzzvpbEbM4VYFR2d52b_YMB1lyyA/exec';
    var _ahEnCurso = null, _ahUltimo = 0, _ahRes = null;
    function horarioPropio(usuario) {
      if (hoyNoLaborable()) return Promise.resolve(false);   // _FERIADOS_SESION_V2: ese dia el horario propio no abre
      if (_ahEnCurso) return _ahEnCurso;
      if (Date.now() - _ahUltimo < 60000) return Promise.resolve(_ahRes);   // max 1 consulta por minuto: se reusa la ultima respuesta
      _ahUltimo = Date.now();
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var t = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 20000);
      var op = { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: 'accesoHorarioDeUsuario', usuario: usuario }) };
      if (ctrl) op.signal = ctrl.signal;
      /* _AH_AZURE_V1 (02-oct-2026): primero Azure (/acceso/accesoHorarioDeUsuario, 6 s); si falla, Google como siempre
         _AH_SOLO_SUPABASE_V1 (19-nov-2026): las fallas eran cortes de senal (Google fallaba igual). Ahora, si Supabase no
         responde, se reintenta Supabase UNA vez a los 1,5 s; sin respuesta queda null = "sin red": la sesion NO se cierra. */
      function _azPedir() {
        var _azC = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var _azT = setTimeout(function () { try { _azC && _azC.abort(); } catch (e) {} }, 6000);
        var _azO = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'accesoHorarioDeUsuario', usuario: usuario }) };
        if (_azC) _azO.signal = _azC.signal;
        return fetch('https://rl-fn-verfrut.azurewebsites.net/api/acceso/accesoHorarioDeUsuario', _azO)
          .then(function (r) { clearTimeout(_azT); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }, function (e) { clearTimeout(_azT); throw e; })
          .then(function (j) { if (!j || j.success !== true) throw new Error('sin respuesta valida'); return j; });
      }
      var _pedir = _azPedir().catch(function () { return new Promise(function (ok) { setTimeout(ok, 1500); }).then(_azPedir); });
      _ahEnCurso = _pedir.then(function (d) {
        /* _SESION_HORARIO_V3 (24-oct-2026): la hora de fin guardada se SINCRONIZA con el servidor cada minuto.
           Si el administrador acorta/alarga el horario mientras el usuario esta activo, aqui se detecta. */
        try {
          var prev = JSON.parse(sessionStorage.getItem('accesoTemporal') || 'null');
          var prevPropio = prev && prev.activo && (prev.fuente === 'horario_propio' || !prev.fuente);
          if (d && d.success !== false) {
            if (d.tieneAcceso && d.expiraEn) {
              if (prevPropio && String(prev.hastaHora || '') && String(prev.hastaHora) !== String(d.hastaHora || d.hasta || '')) window.__rlHorarioCambio = { hasta: d.hastaHora || d.hasta || '', expiraEn: Number(d.expiraEn) };
            } else if (prevPropio) {
              sessionStorage.removeItem('accesoTemporal');   /* el servidor ya no lo deja: la hora guardada caduca */
              window.__rlHorarioCambio = { hasta: '', expiraEn: 0, motivo: d.motivo || '' };
            }
          }
        } catch (eC) {}
        if (d && d.tieneAcceso && d.expiraEn) {
          try { sessionStorage.setItem('accesoTemporal', JSON.stringify({ hastaHora: d.hastaHora || d.hasta || '', expiraEn: d.expiraEn, minutosRestantes: d.minutosRestantes || 0, activo: true, fuente: 'horario_propio' })); } catch (e) {}
          return true;
        }
        return false;
      }).catch(function () { return null; }).then(function (v) { _ahRes = v; return v; }).finally(function () { clearTimeout(t); _ahEnCurso = null; });
      return _ahEnCurso;
    }

    /* ════════════════════════════════════════════════════════════════════
       _SESION_HORARIO_V2 (02-oct-2026) — avisos de fin de horario, profesionales
       ANTES: alert() que bloqueaba la pantalla, se repetia al cambiar de modulo,
              calculaba siempre contra las 17:00 y quien tenia horario propio no
              recibia aviso (se le cortaba de golpe). Ademas un recuadro amarillo
              con cuenta regresiva quedaba fijo toda la jornada.
       AHORA: silencio toda la jornada. Con el fin REAL de su sesion (17:00 o su
              horario propio / acceso temporal, lo que llegue mas tarde):
                · 15 min antes: aviso discreto arriba, UNA vez por sesion.
                · 5 min antes: ventana con cuenta regresiva + Solicitar extension /
                  Cerrar sesion ahora / Seguir trabajando.
                · ultimos 15 min: chip pequeno con la cuenta regresiva.
                · a la hora: pantalla "Sesion finalizada" y cierre a los 10 s.
              La regla para cerrar es LA MISMA de siempre (fueraDeHorario + acceso
              vigente + horario propio); ante error o sin red NO se cierra.
       ════════════════════════════════════════════════════════════════════ */
    window.__RL_HORARIO_V2__ = true;
    var K2 = 'rlh2_', cerrando = false, uiTimer = null, finActual = 0;
    function marca(k, v) { try { if (v === undefined) return sessionStorage.getItem(K2 + k); sessionStorage.setItem(K2 + k, v); } catch (e) { return null; } }
    function dosD(n) { return ('0' + n).slice(-2); }
    function hhmm(ms) { var d = new Date(ms); return dosD(d.getHours()) + ':' + dosD(d.getMinutes()); }
    function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return dosD(Math.floor(s / 60)) + ':' + dosD(s % 60); }
    /* fin real = lo que llegue mas tarde entre el horario general (L-V hasta las 17:00, si aun estamos dentro) y su acceso vigente */
    function finSesion() {
      var a = new Date(), dow = a.getDay(), h = a.getHours() + a.getMinutes() / 60, gen = 0, acc = 0;
      if (dow !== 0 && dow !== 6 && !hoyNoLaborable() && h >= HORA_INI && h < HORA_FIN) { var f = new Date(a); f.setHours(Math.floor(HORA_FIN), Math.round((HORA_FIN % 1) * 60), 0, 0); gen = f.getTime(); }
      try { var t = JSON.parse(sessionStorage.getItem('accesoTemporal') || 'null'); if (t && t.activo && t.expiraEn && Number(t.expiraEn) > Date.now() && !(t.fuente === 'horario_propio' && hoyNoLaborable())) acc = Number(t.expiraEn); } catch (e) {}
      return Math.max(gen, acc);
    }
    function estilos() {
      if (document.getElementById('rlh2-css')) return;
      var s = document.createElement('style'); s.id = 'rlh2-css';
      s.textContent =
        '#rlh2-toast{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:100000;background:#fff;color:#0b1e45;border-left:5px solid #f59e0b;border-radius:10px;box-shadow:0 10px 30px rgba(11,30,69,.25);padding:12px 16px;display:flex;gap:12px;align-items:center;font:500 14px/1.4 system-ui,Segoe UI,Arial;max-width:92vw;animation:rlh2In .35s ease}' +
        '#rlh2-toast b{color:#0b1e45}#rlh2-toast small{display:block;color:#64748b;font-weight:400}' +
        '.rlh2-btn{border:0;border-radius:8px;padding:9px 14px;font:600 13px system-ui,Segoe UI,Arial;cursor:pointer}' +
        '.rlh2-pri{background:#0b1e45;color:#fff}.rlh2-sec{background:#eef2f7;color:#0b1e45}.rlh2-dan{background:#d9292b;color:#fff}' +
        '#rlh2-modal,#rlh2-fin{position:fixed;inset:0;z-index:100001;background:rgba(11,30,69,.55);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;animation:rlh2In .3s ease}' +
        '.rlh2-card{background:#fff;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.35);padding:26px 26px 20px;width:min(420px,92vw);text-align:center;font:400 14px/1.5 system-ui,Segoe UI,Arial;color:#334155}' +
        '.rlh2-card h3{margin:6px 0 4px;color:#0b1e45;font-size:18px}.rlh2-reloj{font:700 44px/1.1 ui-monospace,Consolas,monospace;color:#d9292b;margin:10px 0 6px;letter-spacing:2px}' +
        '.rlh2-acc{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:16px}.rlh2-link{background:none;border:0;color:#64748b;font-size:12px;margin-top:10px;cursor:pointer;text-decoration:underline}' +
        '#rlh2-chip{position:fixed;left:16px;bottom:16px;z-index:99999;background:#0b1e45;color:#fff;border-radius:999px;padding:7px 14px;font:600 13px system-ui,Segoe UI,Arial;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer}' +
        '#rlh2-chip.urg{background:#d9292b}@keyframes rlh2In{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1}}' +
        '#rlh2-modal,#rlh2-fin{animation-name:none}';
      document.head.appendChild(s);
    }
    function quitar(id) { var e = document.getElementById(id); if (e && e.parentNode) e.parentNode.removeChild(e); }
    function quitarUI() { quitar('rlh2-toast'); quitar('rlh2-modal'); quitar('rlh2-chip'); if (uiTimer) { clearInterval(uiTimer); uiTimer = null; } }
    function salir() {
      try { sessionStorage.clear(); } catch (e2) {}
      try { localStorage.removeItem('rl_session'); } catch (e3) {}
      location.href = '/sistema-rl-verfrut/index.html';
    }
    function extension(user) {
      if (typeof window.solicitarAccesoTemporal === 'function') { try { window.solicitarAccesoTemporal(); return; } catch (e) {} }
      var t = 'Hola Joel, soy *' + (user.nombre || user.usuario) + '* y necesito una extension de mi horario de acceso al sistema RL. ¿Puede autorizarme?';
      window.open('https://wa.me/51960853224?text=' + encodeURIComponent(t), '_blank');
    }
    function toast(fin, resta) {
      estilos(); quitar('rlh2-toast');
      var d = document.createElement('div'); d.id = 'rlh2-toast';
      d.innerHTML = '<span style="font-size:22px">🕐</span><div><b>Tu horario termina a las ' + hhmm(fin) + '</b> (en ' + Math.max(1, Math.round(resta / 60000)) + ' min)' +
        '<small>Guarda lo que estés registrando antes del cierre de sesión.</small></div><button class="rlh2-btn rlh2-pri">Entendido</button>';
      d.querySelector('button').onclick = function () { quitar('rlh2-toast'); };
      document.body.appendChild(d);
      setTimeout(function () { quitar('rlh2-toast'); }, 60000);
    }
    /* _SESION_HORARIO_V3: aviso cuando el administrador cambia la hora de fin */
    function toastCambio(fin, hasta) {
      estilos(); quitar('rlh2-toast');
      var d = document.createElement('div'); d.id = 'rlh2-toast'; d.style.borderLeftColor = '#2563eb';
      d.innerHTML = '<span style="font-size:22px">🔔</span><div><b>Tu horario de acceso fue actualizado</b><small>Ahora termina a las ' + (hasta || hhmm(fin)) + '. El sistema se cerrará solo a esa hora.</small></div><button class="rlh2-btn rlh2-pri">Entendido</button>';
      d.querySelector('button').onclick = function () { quitar('rlh2-toast'); };
      document.body.appendChild(d);
      setTimeout(function () { quitar('rlh2-toast'); }, 45000);
    }
    function modal(fin, user) {
      if (document.getElementById('rlh2-modal')) return;
      estilos(); quitar('rlh2-toast');
      var m = document.createElement('div'); m.id = 'rlh2-modal';
      m.innerHTML = '<div class="rlh2-card"><div style="font-size:30px">⏳</div><h3>Tu sesión se cerrará pronto</h3>' +
        '<div>Tu horario de acceso termina a las <b>' + hhmm(fin) + '</b>.</div><div class="rlh2-reloj" id="rlh2-reloj">' + mmss(fin - Date.now()) + '</div>' +
        '<div>Guarda tu trabajo antes de que el sistema se cierre.</div>' +
        '<div class="rlh2-acc"><button class="rlh2-btn rlh2-sec" data-a="ext">Solicitar extensión</button><button class="rlh2-btn rlh2-dan" data-a="salir">Cerrar sesión ahora</button></div>' +
        '<button class="rlh2-link" data-a="seguir">Seguir trabajando (el contador queda abajo a la izquierda)</button></div>';
      m.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-a'); if (!a) return;
        if (a === 'salir') salir();
        else if (a === 'ext') extension(user);
        else { marca('m5_' + fin, '1'); quitar('rlh2-modal'); }
      });
      document.body.appendChild(m);
    }
    function chip(fin) {
      estilos();
      var c = document.getElementById('rlh2-chip');
      if (!c) { c = document.createElement('div'); c.id = 'rlh2-chip'; c.title = 'Tiempo restante de tu horario de acceso'; document.body.appendChild(c); }
      var r = fin - Date.now();
      c.textContent = '🕐 Cierre ' + hhmm(fin) + ' · ' + mmss(r);
      c.className = r <= 5 * 60000 ? 'urg' : '';
      var rel = document.getElementById('rlh2-reloj'); if (rel) rel.textContent = mmss(r);
    }
    function animar(fin) {
      finActual = fin;
      if (uiTimer) return;
      uiTimer = setInterval(function () {
        var r = finActual - Date.now();
        if (r <= 0) { clearInterval(uiTimer); uiTimer = null; tick(); return; }
        chip(finActual);
        if (r <= 5 * 60000 && !marca('m5_' + finActual)) { try { modal(finActual, JSON.parse(sessionStorage.getItem('user') || '{}')); } catch (e) {} }
      }, 1000);
    }
    function finalizar(fin, motivo, hastaTxt) {
      cerrando = true; quitarUI(); estilos();
      var f = document.createElement('div'); f.id = 'rlh2-fin';
      var titulo = motivo === 'cambio' ? 'Tu horario fue restablecido' : 'Sesión finalizada';
      var texto = motivo === 'cambio'
        ? 'El Administrador cambió tu horario de acceso' + (hastaTxt ? ' (ahora hasta las <b>' + hastaTxt + '</b>)' : '') + '. El sistema se cerrará de forma automática.'
        : 'Tu horario de acceso al sistema terminó' + (fin ? ' a las <b>' + hhmm(fin) + '</b>' : '') + '.';
      f.innerHTML = '<div class="rlh2-card"><div style="font-size:30px">🔒</div><h3>' + titulo + '</h3>' +
        '<div>' + texto + '</div>' +
        '<div style="margin-top:6px">Para volver a ingresar, solicita autorización al Administrador.</div>' +
        '<div class="rlh2-reloj" style="font-size:28px;color:#0b1e45" id="rlh2-fin-s">5</div>' +
        '<div class="rlh2-acc"><button class="rlh2-btn rlh2-pri">Ir al inicio de sesión</button></div></div>';
      f.querySelector('button').onclick = salir;
      document.body.appendChild(f);
      var n = 5, t = setInterval(function () { n--; var e = document.getElementById('rlh2-fin-s'); if (e) e.textContent = n; if (n <= 0) { clearInterval(t); salir(); } }, 1000);   /* _SESION_HORARIO_V3: 5 -> 0 */
    }
    async function tick() {
      try {
        if (cerrando) return;
        var raw = sessionStorage.getItem('user'); if (!raw) return;
        var user = JSON.parse(raw), usr = String((user && user.usuario) || '').toLowerCase().trim();
        if (USUARIOS_SIN_HORARIO.indexOf(usr) >= 0 || user.sin_restriccion) { quitarUI(); return; }
        /* _SESION_HORARIO_V3: una consulta por minuto SIEMPRE (antes solo cerca del cierre: un cambio del administrador no se veia) */
        /* _COLA_RAPIDA_V1 (B): con la pestana oculta no se consulta (al volver a ella, tick() consulta enseguida); cerca del cierre se consulta igual (mas abajo) */
        try { var tA = JSON.parse(sessionStorage.getItem('accesoTemporal') || 'null'); if (!document.hidden && (!tA || tA.fuente === 'horario_propio' || !tA.fuente)) await horarioPropio(usr); } catch (eS) {}
        if (window.__rlHorarioCambio) {
          var cmb = window.__rlHorarioCambio; window.__rlHorarioCambio = null;
          try { Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf(K2) === 0) sessionStorage.removeItem(k); }); } catch (eK) {}   /* los avisos de la hora vieja no valen */
          var finNuevo = finSesion();
          if (finNuevo <= Date.now() && (fueraDeHorario(user) && !accesoTemporalVigente())) { finalizar(0, 'cambio', cmb.hasta); return; }
          if (cmb.hasta) toastCambio(finNuevo, cmb.hasta);
        }
        var fin = finSesion(), resta = fin - Date.now();
        /* cerca del cierre (o ya fuera): ¿su horario propio llega mas tarde? (max 1 consulta por minuto) */
        if (!accesoTemporalVigente() && resta <= 16 * 60000) {
          var hp = await horarioPropio(usr);
          if (hp === true) { fin = finSesion(); resta = fin - Date.now(); }
        }
        if (resta > 15 * 60000) { quitarUI(); return; }
        if (resta > 0) {
          if (resta > 5 * 60000 && !marca('t15_' + fin)) { marca('t15_' + fin, '1'); toast(fin, resta); }
          chip(fin); animar(fin);
          return;
        }
        /* hora cumplida: MISMA regla de siempre para cerrar */
        if (!fueraDeHorario(user) || accesoTemporalVigente()) { quitarUI(); return; }
        var ah = await horarioPropio(usr);
        if (ah === true || ah === null) { quitarUI(); return; }   // dentro de su horario o sin red: NO se cierra
        finalizar(finActual || 0);
      } catch (e) { /* nunca cerrar sesion por un error nuestro */ }
    }

    setTimeout(tick, 20000);         // primera revision a los 20 s
    setInterval(tick, 30000);        // despues cada 30 s (solo mira la hora; a la red va cerca del cierre)
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) tick();
    });
  } catch (e) { /* jamas romper la pagina */ }
})();

/* ════════════════════════════════════════════════════════════════════════════
 *  RL_TOKEN_FASE0 (09-ago-2026) — Enviar el token de sesión también a Apps Script
 *  ---------------------------------------------------------------------------
 *  El sistema ya inicia sesión contra Azure y guarda un token en sessionStorage
 *  ('rl_token'). Hasta hoy ese token SOLO viajaba a Azure: a Apps Script no le
 *  llegaba nunca, y por eso el backend no tenía forma de saber quién llamaba.
 *
 *  Este bloque intercepta las llamadas a Apps Script y agrega el token dentro
 *  del cuerpo del mensaje, en el campo _tk. NADA MÁS.
 *
 *  FASE 0 = SOLO ACOMPAÑA. El backend todavía NO exige el token ni bloquea a
 *  nadie: únicamente anota quién llama sin él. Si este bloque fallara, la
 *  llamada sale igual que siempre (todo está dentro de try/catch).
 *
 *  Se coloca en presencia.js porque es el único archivo que cargan las 9
 *  páginas internas del sistema: con un solo cambio quedan todas cubiertas.
 * ══════════════════════════════════════════════════════════════════════════ */
(function () {
  try {
    if (window.__RL_TK_INTERCEPT__) return;
    window.__RL_TK_INTERCEPT__ = true;

    var _fetchOriginal = window.fetch;
    if (typeof _fetchOriginal !== 'function') return;

    window.fetch = function (url, opts) {
      try {
        var u = (typeof url === 'string') ? url : (url && url.url) || '';
        if (u.indexOf('script.google.com/macros/') >= 0 &&
            opts && typeof opts.body === 'string' && opts.body.charAt(0) === '{') {
          var tk = null;
          try { tk = sessionStorage.getItem('rl_token'); } catch (e1) {}
          if (tk) {
            var o = JSON.parse(opts.body);
            if (o && typeof o === 'object' && !o._tk) {
              o._tk = tk;
              opts = Object.assign({}, opts, { body: JSON.stringify(o) });
            }
          }
        }
      } catch (e) { /* si algo falla, la llamada sale tal cual */ }
      return _fetchOriginal.call(this, url, opts);
    };
  } catch (e) { /* jamás romper la página por esto */ }
})();

/* ============================================================================
 *  presencia.js — Sistema RL v3.0  (v3: submódulos automáticos + respaldo REST)
 *  Módulo de PRESENCIA EN VIVO + RECEPCIÓN DE MENSAJES DEL ADMIN
 *
 *  Se incluye UNA sola vez por página, justo antes de </body>:
 *
 *    <script src="/sistema-rl-verfrut/frontend/js/presencia.js"
 *            data-modulo="Visitas de Campo"></script>
 *
 *  - Escribe en Firebase RTDB  /presencia/{usuario}   (latido + onDisconnect)
 *  - Escucha                    /mensajes/{usuario}    y muestra avisos del admin
 *  - DETECCIÓN AUTOMÁTICA DE SUBMÓDULO: si el usuario navega por el menú
 *    lateral (botones .ni — como en dashboard.html), el módulo reportado se
 *    actualiza solo ("Visitas de Campo", "Registro de Casos", "Bienestar
 *    Social", ...). También hay API manual: RLPresencia.setModulo('X · Y')
 *  - Si el tiempo real (WebSocket) no abre en ~6s, pasa SOLO a modo respaldo
 *    REST (HTTP normal). Funciona en cualquier red.
 *
 *  A PRUEBA DE FALLOS: todo en try/catch — si algo falla, el módulo no hace
 *  nada y la página sigue funcionando igual.
 * ========================================================================== */
(function () {
  'use strict';

  if (window.__RL_PRESENCIA_CARGADO__) return;
  window.__RL_PRESENCIA_CARGADO__ = true;

  var _thisScript = document.currentScript;

  // ── 1) Sesión ──────────────────────────────────────────────────────────
  var USER = null;
  try {
    var ud = sessionStorage.getItem('user');
    if (ud) USER = JSON.parse(ud);
  } catch (e) { USER = null; }
  if (!USER || !USER.usuario) return;

  var UKEY = String(USER.usuario).toLowerCase().replace(/[.#$/\[\]]/g, '_');

  // ── 2) Módulo/página ───────────────────────────────────────────────────
  function detectarModulo() {
    try {
      if (_thisScript && _thisScript.getAttribute('data-modulo')) {
        return _thisScript.getAttribute('data-modulo');
      }
    } catch (e) {}
    var archivo = '';
    try { archivo = (location.pathname.split('/').pop() || '').replace('.html', ''); } catch (e) {}
    if (!archivo) return 'Sistema';
    return archivo.charAt(0).toUpperCase() + archivo.slice(1);
  }
  var MODULO = detectarModulo();
  var PAGINA = '';
  try { PAGINA = location.pathname.split('/').pop() || ''; } catch (e) {}

  // Función que "empuja" el estado al canal activo (SDK o REST). La asigna
  // cada modo al arrancar; setModulo la usa para reflejar el cambio al instante.
  var _flushPresencia = null;

  // ── 2b) API pública + detección automática de submódulo ────────────────
  window.RLPresencia = {
    setModulo: function (m) {
      try {
        if (!m) return;
        MODULO = String(m).slice(0, 78);
        if (_flushPresencia) _flushPresencia();
        try { _sbLatido(true); } catch (eS) {}   /* _VIVO_SB_V1 */
      } catch (e) {}
    },
    getModulo: function () { return MODULO; }
  };

  // Clic en botones del menú lateral (.ni): toma el texto del botón como
  // nombre de submódulo. Cubre dashboard.html sin tocar su código.
  document.addEventListener('click', function (ev) {
    try {
      var t = ev.target;
      var btn = t && t.closest ? t.closest('.ni') : null;
      if (!btn) return;
      if (btn.id === 'navMonitor') return;
      var txt = btn.textContent || '';
      var ic = btn.querySelector ? btn.querySelector('.ic') : null;
      if (ic && ic.textContent) txt = txt.replace(ic.textContent, '');
      txt = txt.replace(/[0-9]+\s*$/, '').trim();
      if (!txt) return;
      if (/cerrar sesi/i.test(txt)) return;
      if (/^inicio$/i.test(txt)) return;
      window.RLPresencia.setModulo(txt);
    } catch (e) {}
  }, true);

  // ── 2c) _VIVO_SB_V1 (09-dic-2026): el mismo latido tambien a Supabase (fase 4a, EN PARALELO a Firebase) ──
  // Solo cuando cambia el modulo/pagina/visibilidad, o cada 2 min para seguir "en linea". Nunca bloquea nada.
  // Apagar en un navegador: localStorage.rl_vivo_sb = 'off'.
  var _sbL = { firma: '', ult: 0 };
  function _sbLatido(online) {
    try {
      if (localStorage.getItem('rl_vivo_sb') === 'off') return;
      var tk = sessionStorage.getItem('rl_token'); if (!tk) return;
      var on = online !== false && !document.hidden, firma = MODULO + '|' + PAGINA + '|' + on, ahora = Date.now();
      if (firma === _sbL.firma && ahora - _sbL.ult < 120000) return;
      _sbL.firma = firma; _sbL.ult = ahora;
      fetch('https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/actividad/latido?forceFunctionRegion=sa-east-1', {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
        body: JSON.stringify({ nombre: USER.nombre || USER.usuario, empresa: USER.empresa || '', modulo: MODULO, pagina: PAGINA, online: on, sistema: 'RR.LL' })
      }).catch(function () {});
    } catch (e) {}
  }
  try {
    setTimeout(function () { _sbLatido(true); }, 1500);
    setInterval(function () { _sbLatido(true); }, 30000);
    document.addEventListener('visibilitychange', function () { _sbLatido(true); });
    window.addEventListener('pagehide', function () { _sbL.firma = ''; _sbLatido(false); });
  } catch (e) {}

  // ── 3) Config Firebase ─────────────────────────────────────────────────
  var DB_URL = 'https://sistema-rl-verfrut-default-rtdb.firebaseio.com';
  var firebaseConfig = {
    apiKey: "AIzaSyBTp4WHO5bGEoYDhTbyWZVfdQxbAQHwp4I",
    authDomain: "sistema-rl-verfrut.firebaseapp.com",
    projectId: "sistema-rl-verfrut",
    storageBucket: "sistema-rl-verfrut.firebasestorage.app",
    messagingSenderId: "769176418481",
    appId: "1:769176418481:web:53a487fcaf736b11e24a90",
    databaseURL: DB_URL
  };
  var SDK = "https://www.gstatic.com/firebasejs/10.12.2/";

  // ── 4) Toast de mensaje del admin ──────────────────────────────────────
  var _mostrados = {};

  function _esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Envía la respuesta del usuario a su propia conversación (vía REST — funciona
  // en cualquier red; el monitor la detecta como respuesta y la marca 💬)
  function enviarRespuesta(texto, cb) {
    /* _CHAT_SB_V1 (10-dic-2026): la respuesta va a Supabase; si Supabase no responde, a Firebase como antes */
    if (CHAT_SB) {
      _chatSb('chatEnviar', { texto: String(texto).slice(0, 990), de: USER.nombre || USER.usuario, sistema: 'RR.LL' })
        .then(function () { cb(true); }, function () { enviarRespuestaFb(texto, cb); });
      return;
    }
    enviarRespuestaFb(texto, cb);
  }
  function enviarRespuestaFb(texto, cb) {
    try {
      fetch(DB_URL + '/mensajes/' + UKEY + '.json', {
        method: 'POST',
        body: JSON.stringify({
          texto: String(texto).slice(0, 990),
          de: USER.nombre || USER.usuario,
          de_usuario: USER.usuario,
          ts: { '.sv': 'timestamp' },
          leido: false
        })
      }).then(function (r) { cb(!!(r && r.ok)); }).catch(function () { cb(false); });
    } catch (e) { cb(false); }
  }

  // ── Botón flotante "💬 Coordinación": el usuario inicia conversación ────
  function crearBotonChat() {
    try {
      if (document.getElementById('_rlChatBtn')) return;
      var b = document.createElement('button');
      b.id = '_rlChatBtn'; b.type = 'button'; b.title = 'Escribir a Coordinación RR.LL.';
      b.textContent = '💬';
      b.style.cssText = 'position:fixed;bottom:94px;right:24px;z-index:2147483000;width:46px;height:46px;' +
        'border-radius:50%;border:none;background:#0ea5e9;color:#fff;font-size:20px;cursor:pointer;' +
        'box-shadow:0 6px 18px rgba(0,0,0,.3);';
      b.addEventListener('click', togglePanelChat);
      document.body.appendChild(b);
    } catch (e) {}
  }

  function togglePanelChat() {
    try {
      var p = document.getElementById('_rlChatPanel');
      if (p) { p.parentNode.removeChild(p); return; }
      p = document.createElement('div'); p.id = '_rlChatPanel';
      p.style.cssText = 'position:fixed;bottom:150px;right:24px;z-index:2147483001;width:280px;background:#0f172a;' +
        'color:#f1f5f9;border-radius:14px;padding:14px;box-shadow:0 14px 40px rgba(0,0,0,.45);font-size:13px;' +
        'font-family:inherit;';
      p.innerHTML =
        '<div style="font-weight:700;color:#7dd3fc;margin-bottom:8px;">💬 Mensaje a Coordinación RR.LL.</div>' +
        '<textarea placeholder="Escribe tu mensaje…" style="width:100%;box-sizing:border-box;background:#1e293b;' +
        'color:#f1f5f9;border:1px solid #334155;border-radius:8px;padding:8px;min-height:60px;font-family:inherit;' +
        'font-size:12.5px;resize:vertical;margin-bottom:8px;"></textarea>' +
        '<button type="button" style="background:#22c55e;color:#052e16;border:none;border-radius:8px;' +
        'padding:7px 14px;font-weight:700;font-size:12.5px;cursor:pointer;">Enviar</button>';
      p.querySelector('button').addEventListener('click', function () {
        var ta = p.querySelector('textarea');
        var txt = ((ta && ta.value) || '').trim();
        if (!txt) { if (ta) ta.focus(); return; }
        var b2 = this; b2.disabled = true; b2.textContent = 'Enviando…';
        enviarRespuesta(txt, function (ok) {
          if (ok) {
            b2.textContent = '✓ Enviado';
            setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 900);
          } else {
            b2.disabled = false; b2.textContent = 'Enviar';
            b2.style.background = '#ef4444';
            setTimeout(function () { b2.style.background = '#22c55e'; }, 1500);
          }
        });
      });
      document.body.appendChild(p);
    } catch (e) {}
  }

  // El admin no necesita escribirse a sí mismo
  if (String(USER.usuario).toLowerCase() !== 'jtimoteo') {
    crearBotonChat();
  }

  try {
  /* ═══ _SEGUIMIENTO_V2 (09-oct-2026) — vuelve la tarjeta "⏰ Seguimiento de tu gestión" ═══
     Se perdio el 14-ago al reemplazar presencia.js por la version del horario por usuario.
     Es la MISMA tarjeta de antes (capacitaciones y evaluaciones ETI programadas + informes de
     visitas y casos por vencer); lo unico nuevo es que visitas/casos se leen primero de Azure.
     Todo en try/catch: si algo falla, la pagina sigue igual. */
  var ES_ADMIN = String(USER.usuario).toLowerCase() === 'jtimoteo';
    function _wrapAvisos() {
      var wrap = document.getElementById('_rlMsgWrap');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = '_rlMsgWrap';
        wrap.style.cssText = 'position:fixed;top:16px;right:16px;z-index:2147483647;' +
          'display:flex;flex-direction:column;gap:10px;max-width:340px;font-family:inherit;';
        document.body.appendChild(wrap);
      }
      if (!document.getElementById('_rlMsgKeyframes')) {
        var st = document.createElement('style');
        st.id = '_rlMsgKeyframes';
        st.textContent = '@keyframes _rlIn{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:translateX(0)}}';
        document.head.appendChild(st);
      }
      return wrap;
    }
  // ── 4c) ALERTA FLOTANTE DE PENDIENTES — seguimiento de gestión ──────────
  // Junta dos fuentes: capacitaciones de Ética Social programadas (Firestore
  // del Sistema ETI · Capacitaciones) y pendientes RR.LL (informes de visitas
  // y casos sin informe/reporte, vía GAS getCumplimiento — la misma fuente del
  // Monitor). Muestra una tarjeta flotante que NO se puede cerrar: solo
  // minimizar. Desaparece únicamente cuando el usuario ya no tiene pendientes.
  var PEND_GAS = 'https://script.google.com/macros/s/AKfycbxZP3UGad-XwRl7sCYmTxeex57b1hEfmqslhe5x0IOzzvpbEbM4VYFR2d52b_YMB1lyyA/exec';
  var PEND_FS = 'https://firestore.googleapis.com/v1/projects/sistema-eti-verfrut/databases/(default)/documents/';
  var PEND_FS_KEY = 'AIzaSyAv-1VcbT8VCerClNAeVtVXzOxhSffeDpc';
  var PEND_REFRESCO_MS = 10 * 60 * 1000;    // re-verificar cada 10 min
  var PEND_REABRIR_MS = 30 * 60 * 1000;     // si la minimizan, reabrir a los 30 min

  function _pNorm(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function _pCoincide(a, b) {
    a = _pNorm(a); b = _pNorm(b);
    if (!a || !b) return false;
    if (a === b) return true;
    var A = a.split(' ').filter(function (w) { return w.length > 2; });
    var Bw = b.split(' ').filter(function (w) { return w.length > 2; });
    // Palabra en común = igual, o una es prefijo de la otra (ALEX ~ ALEXANDER, VENEGA ~ VENEGAS)
    var igual = function (x, y) {
      if (x === y) return true;
      if (x.length >= 4 && y.length >= 4) return x.indexOf(y) === 0 || y.indexOf(x) === 0;
      return false;
    };
    var c = A.filter(function (w) { return Bw.some(function (v) { return igual(w, v); }); }).length;
    return c >= 3 || (c >= 2 && (A.length <= 2 || Bw.length <= 2));
  }
  // Variante laxa (≥2 palabras en común) — solo para checklist, donde el nombre
  // del supervisor puede venir escrito distinto entre módulos (SUAREZ/JUAREZ).
  function _pCoincideLax(a, b) {
    if (_pCoincide(a, b)) return true;
    a = _pNorm(a); b = _pNorm(b);
    if (!a || !b) return false;
    var A = a.split(' ').filter(function (w) { return w.length > 2; });
    var Bw = b.split(' ').filter(function (w) { return w.length > 2; });
    var igual = function (x, y) { return x === y || (x.length >= 4 && y.length >= 4 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); };
    return A.filter(function (w) { return Bw.some(function (v) { return igual(w, v); }); }).length >= 2;
  }
  // Las programaciones de EVALUACIONES DE CHECKLIST ya no viven en
  // 'programaciones_eval' (quedó vacía): ahora se registran en la colección de
  // Capacitaciones ('programaciones_eti') con tema que contiene 'CHECKLIST'.
  function _pEsChecklist(p) { return /CHECKLIST/i.test(String((p && p.tema) || '')); }
  function _pChkComoEval(progs) {
    return (progs || []).filter(_pEsChecklist).map(function (p) {
      return { sup: p.supervisor || p.sup || '', estado: p.estado,
               fechas: (p.fechas && p.fechas.length ? p.fechas.slice()
                        : [p.fechaProgramada, p.fechaFin || p.fechaProgramada].filter(Boolean)).sort(),
               fechasEjecutadas: p.fechasEjecutadas || [], tema: p.tema, sector: p.sector };
    });
  }
  function _fsVal(v) {
    if (!v) return null;
    if (v.stringValue !== undefined) return v.stringValue;
    if (v.integerValue !== undefined) return Number(v.integerValue);
    if (v.doubleValue !== undefined) return v.doubleValue;
    if (v.booleanValue !== undefined) return v.booleanValue;
    if (v.arrayValue) return (v.arrayValue.values || []).map(_fsVal);
    if (v.mapValue) {
      var o = {}, f = v.mapValue.fields || {};
      Object.keys(f).forEach(function (k) { o[k] = _fsVal(f[k]); });
      return o;
    }
    return null;
  }
  function _fsDocs(json) {
    return (json && json.documents || []).map(function (d) {
      var o = {}, f = d.fields || {};
      Object.keys(f).forEach(function (k) { o[k] = _fsVal(f[k]); });
      return o;
    });
  }
  /* _ETI_LECTURA_SUPABASE_V1 (27-nov-2026): los pendientes ETI se leen de Supabase (sesion del RR.LL.; el servidor aplica la sede).
     Si Supabase no responde, se lee de Firestore como antes. _ETI_CUENTA_PROPIA_V1: de las cuentas ETI se pide SOLO la del propio usuario.
     Volver a Firestore sin publicar nada: localStorage.rl_eti_fuente = 'firestore' y recargar. */
  function _etiSb(col){
    var tk=''; try{ if(localStorage.getItem('rl_eti_fuente')==='firestore') return Promise.reject(new Error('interruptor')); tk=sessionStorage.getItem('rl_token')||''; }catch(e){}
    if(!tk) return Promise.reject(new Error('sin sesion'));
    var ctl=null,t=null; try{ ctl=new AbortController(); t=setTimeout(function(){ try{ctl.abort();}catch(e){} },15000); }catch(e){}
    return fetch('https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/eti/consultar?forceFunctionRegion=sa-east-1',{method:'POST',signal:ctl?ctl.signal:undefined,headers:{'Content-Type':'application/json','Authorization':'Bearer '+tk},body:JSON.stringify(col==='usuarios_eti'?{col:col,propio:true}:{col:col,filtros:[],limite:20000})})
      .then(function(r){ return r.json().then(function(j){ if(t)clearTimeout(t); if(!r.ok||!j||j.success!==true||!Array.isArray(j.docs)) throw new Error('HTTP '+r.status); return j.docs.map(function(d){ return (d&&d.datos)||{}; }); }); },function(e){ if(t)clearTimeout(t); throw e; });
  }
  function _fsGetFirestore(col) {
    return fetch(PEND_FS + col + '?pageSize=300&key=' + PEND_FS_KEY)
      .then(function (r) { return r.json(); }).then(_fsDocs);
  }
  /* _ETI_SOLO_SUPABASE_V1 (10-dic-2026, Joel: "dejar todo bien calculado"): los pendientes ETI ya NO se leen de la copia antigua de
     Firestore cuando Supabase falla (esa copia no se actualiza y mostraba como VENCIDAS programaciones ya cerradas).
     Si Supabase no responde se reintenta Supabase UNA vez a los 1,5 s; sin respuesta, no se muestran pendientes ETI.
     Forzar Firestore como antes (sin publicar nada): localStorage.rl_eti_fuente = 'firestore' y recargar. */
  function _fsGet(col) {
    var forzar = false; try { forzar = localStorage.getItem('rl_eti_fuente') === 'firestore'; } catch (e) {}
    if (forzar) return _fsGetFirestore(col);
    return _etiSb(col).catch(function () {
      return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return _etiSb(col); });
    });
  }
  function _pHoyISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function _pFmt(iso) {
    try {
      var d = new Date(iso + 'T12:00:00');
      return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
    } catch (e) { return iso || ''; }
  }

  // Capacitaciones ETI programadas pendientes para este usuario
  function _pCargarCapacitaciones() {
    return Promise.all([_fsGet('usuarios_eti').catch(function () { return []; }),
                        _fsGet('programaciones_eti').catch(function () { return []; })])
      .then(function (res) {
        var cuentas = res[0], progs = res[1];
        var miNombre = USER.nombre || USER.usuario;
        var cta = cuentas.find(function (c) { return String(c.usuario || '').toLowerCase() === String(USER.usuario).toLowerCase(); });
        var nombreSup = (cta && cta.supervisorNombre) || miNombre;
        var hoy = _pHoyISO();
        var lista = [];
        progs.forEach(function (p) {
          if (p.estado === 'ejecutada') return;
          if (_pEsChecklist(p)) return;  // las checklist se avisan como Evaluaciones
          if (!_pCoincide(p.supervisor || '', nombreSup) && !_pCoincide(p.supervisor || '', miNombre)) return;
          var fechas = (p.fechas && p.fechas.length ? p.fechas.slice().sort() : [p.fechaProgramada, p.fechaFin || p.fechaProgramada].filter(Boolean).sort());
          if (!fechas.length) return;
          var ini = fechas[0], fin = fechas[fechas.length - 1];
          var estado, dias;
          if (hoy > fin) {
            dias = Math.round((new Date(hoy) - new Date(fin)) / 86400000);
            estado = 'VENCIDA — ' + dias + ' día(s) de atraso';
          } else if (hoy >= ini) {
            estado = (ini === fin) ? 'programada para HOY' : 'EN CURSO';
          } else {
            dias = Math.round((new Date(ini) - new Date(hoy)) / 86400000);
            if (dias > 7) return;   // avisar desde 7 días antes
            estado = 'próxima — en ' + dias + ' día(s)';
          }
          lista.push({ tema: p.tema || 'Capacitación ETI', sector: p.sector || '',
                       fechasTxt: ini === fin ? _pFmt(ini) : _pFmt(ini) + ' al ' + _pFmt(fin),
                       estado: estado, vencida: hoy > fin });
        });
        return lista;
      });
  }

  // Evaluaciones de Ética Social programadas pendientes para este usuario
  function _pCargarEvaluaciones() {
    return Promise.all([_fsGet('programaciones_eval').catch(function () { return []; }),
                        _fsGet('programaciones_eti').catch(function () { return []; })])
      .then(function (res) {
      var progs = (res[0] || []).concat(_pChkComoEval(res[1]));
      var hoy = _pHoyISO(), lista = [];
      var miNombre = USER.nombre || USER.usuario;
      progs.forEach(function (p) {
        if (p.estado === 'ejecutada') return;
        if (!_pCoincideLax(p.sup || '', miNombre)) return;
        var ejec = p.fechasEjecutadas || [];
        var pend = (p.fechas || []).filter(function (f) { return ejec.indexOf(f) < 0; }).sort();
        if (!pend.length) return;
        var venc = pend.filter(function (f) { return f < hoy; });
        var prox = pend.filter(function (f) { return f >= hoy; });
        if (!venc.length) {
          if (!prox.length) return;
          var d = Math.round((new Date(prox[0]) - new Date(hoy)) / 86400000);
          if (d > 7) return;
          lista.push({ fechasTxt: pend.map(_pFmt).join(' · '), vencida: false,
                       estado: d === 0 ? 'programada para HOY' : 'próxima — en ' + d + ' día(s)' });
        } else {
          lista.push({ fechasTxt: pend.map(_pFmt).join(' · '), vencida: true,
                       estado: 'VENCIDA — la fecha programada ya pasó y aún no registras' });
        }
      });
      return lista;
    });
  }

  // Pendientes RR.LL (visitas y casos) para este usuario
  function _pCargarRRLL() {
    /* _SEGUIMIENTO_V2: primero Azure (cumpl/getCumplimiento, 6 s); si no responde, Google como antes */
    var vacio = { visitas: [], casos: 0, semana: 0, rango: '' };
    var leer = function (res) {
      if (!res || !res.success) return vacio;
      var miNombre = USER.nombre || USER.usuario;
      var visitas = (res.pendientesVisitas || [])
        .filter(function (p) { return _pCoincide(p.nombre, miNombre); })
        .map(function (p) { return p.estado || 'vencido'; });
      var casos = (res.casosPendientes || [])
        .filter(function (p) { return _pCoincide(p.nombre_mostrar, miNombre); }).length;
      return { visitas: visitas, casos: casos, semana: res.semana || 0, rango: res.rangoSemana || '' };
    };
    /* _CUMPL_SOLO_SUPABASE_V1 (19-nov-2026): si Supabase no responde se reintenta Supabase UNA vez a los 1,5 s (ya no Google);
       sin respuesta, el aviso queda sin pendientes como antes (vacio). */
    function pedirSupa() {
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var t = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 6000);
      var op = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: USER.usuario || '' }) };
      if (ctrl) op.signal = ctrl.signal;
      return fetch('https://rl-fn-verfrut.azurewebsites.net/api/cumpl/getCumplimiento', op)
        .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }, function (e) { clearTimeout(t); throw e; })
        .then(function (j) { if (!j || !j.success) throw new Error('sin datos'); return leer(j); });
    }
    return pedirSupa()
      .catch(function () { return new Promise(function (ok) { setTimeout(ok, 1500); }).then(pedirSupa); })
      .catch(function () { return vacio; });
  }

  var _pendMin = false, _pendReabrirT = null;

  function _pNombrePila() {
    var n = ((USER.nombre || USER.usuario) || '').toString().trim().split(' ')[0] || 'colega';
    return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
  }

  function _pQuitarUI() {
    ['_rlPendCard', '_rlPendPill'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
  }

  function _pRenderPill(total) {
    _pQuitarUI();
    var pill = document.createElement('button');
    pill.id = '_rlPendPill'; pill.type = 'button';
    pill.innerHTML = '⏰ ' + total + ' pendiente(s)';
    pill.style.cssText = 'position:fixed;bottom:130px;left:20px;z-index:2147482000;background:#f59e0b;color:#451a03;' +
      'border:none;border-radius:999px;padding:9px 16px;font-weight:800;font-size:12.5px;cursor:pointer;' +
      'box-shadow:0 8px 24px rgba(0,0,0,.45);animation:_rlPulso 1.6s infinite;font-family:inherit;';
    pill.title = 'Ver mis pendientes';
    pill.addEventListener('click', function () { _pendMin = false; _pActualizar(); });
    document.body.appendChild(pill);
    if (!document.getElementById('_rlPendKf')) {
      var st = document.createElement('style');
      st.id = '_rlPendKf';
      st.textContent = '@keyframes _rlPulso{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}';
      document.head.appendChild(st);
    }
    clearTimeout(_pendReabrirT);
    _pendReabrirT = setTimeout(function () { _pendMin = false; _pActualizar(); }, PEND_REABRIR_MS);
  }

  function _pRenderCard(caps, evals, rrll) {
    _pQuitarUI();
    var items = '';
    caps.forEach(function (c) {
      items += '<div style="background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.3);border-radius:10px;padding:9px 11px;margin-top:8px;">' +
        '🎓 <b>Capacitación de Ética Social programada:</b> ' + _esc(c.tema) +
        (c.sector ? ' · ' + _esc(c.sector) : '') +
        '<br>Fechas designadas: <b>' + _esc(c.fechasTxt) + '</b> — <b style="color:' + (c.vencida ? '#f87171' : '#7dd3fc') + '">' + _esc(c.estado) + '</b>' +
        '<br><span style="opacity:.85">' + (c.vencida ? 'Aún no la registras en el módulo de Capacitaciones ETI y la fecha programada ya venció. ' : '') +
        'Recuerda realizarla y registrarla según el correo enviado por el coordinador Joel Timoteo.</span></div>';
    });
    evals.forEach(function (ev) {
      items += '<div style="background:rgba(250,204,21,.08);border:1px solid rgba(250,204,21,.35);border-radius:10px;padding:9px 11px;margin-top:8px;">' +
        '⭐ <b>Evaluación de Ética Social programada:</b> fechas <b>' + _esc(ev.fechasTxt) + '</b> — <b style="color:' + (ev.vencida ? '#f87171' : '#fde047') + '">' + _esc(ev.estado) + '</b>' +
        '<br><span style="opacity:.85">' + (ev.vencida ? 'Todavía no registras tus evaluaciones en el Sistema de Evaluaciones ETI. Por favor regístralas o coordina tu reprogramación.' : 'Recuerda registrar tus evaluaciones en el Sistema de Evaluaciones ETI en las fechas programadas.') + '</span></div>';
    });
    rrll.visitas.forEach(function (est) {
      var semTxt = rrll.semana ? 'la semana ' + rrll.semana + (rrll.rango ? ' (' + rrll.rango + ')' : '') : 'la semana pasada';
      items += '<div style="background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.3);border-radius:10px;padding:9px 11px;margin-top:8px;">' +
        '📋 <b>Informe de visitas ' + (est === 'plazo_hoy' ? '(el plazo vence HOY)' : '(VENCIDO)') + ':</b> ' +
        (est === 'plazo_hoy' ? 'hoy vence el plazo para subir tu informe de visitas de ' + semTxt + '.'
                             : 'tienes pendiente el informe de visitas de ' + semTxt + '. Por favor regularízalo hoy.') + '</div>';
    });
    if (rrll.casos) {
      items += '<div style="background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.3);border-radius:10px;padding:9px 11px;margin-top:8px;">' +
        '📁 <b>' + rrll.casos + ' caso(s) por vencer:</b> registrados sin informe ni reporte subido en Registro de Casos. Por favor regularízalos antes de que venzan.</div>';
    }
    var card = document.createElement('div');
    card.id = '_rlPendCard';
    card.style.cssText = 'position:fixed;bottom:130px;left:20px;z-index:2147482000;width:340px;max-width:calc(100vw - 40px);' +
      'max-height:calc(100vh - 190px);overflow-y:auto;background:#0f172a;color:#f1f5f9;border-left:4px solid #f59e0b;' +
      'border-radius:14px;padding:14px 16px;box-shadow:0 14px 40px rgba(0,0,0,.5);font-size:13px;line-height:1.5;font-family:inherit;';
    card.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">' +
      '<div style="font-weight:800;color:#fbbf24;">⏰ Seguimiento de tu gestión</div>' +
      '<button type="button" id="_rlPendMin" title="Minimizar (la alerta seguirá activa)" style="background:#334155;color:#f1f5f9;border:none;border-radius:8px;padding:3px 10px;font-weight:800;cursor:pointer;">—</button></div>' +
      '<div>Hola, <b>' + _esc(_pNombrePila()) + '</b> 👋 — tienes pendientes que requieren tu atención:</div>' +
      items +
      '<div style="margin-top:10px;font-size:12px;opacity:.85;border-top:1px solid #334155;padding-top:8px;">' +
      'Esta alerta es parte del <b>seguimiento de tu gestión</b> y se cerrará automáticamente cuando registres tus pendientes. ' +
      'Si no podrás cumplir en las fechas programadas, comunícate con el coordinador <b>Joel Timoteo</b> para reprogramar y ponerte al día en los tiempos prudentes dispuestos por tu jefatura.</div>';
    document.body.appendChild(card);
    card.querySelector('#_rlPendMin').addEventListener('click', function () {
      _pendMin = true;
      _pRenderPill(caps.length + evals.length + rrll.visitas.length + (rrll.casos ? 1 : 0));
    });
  }

  var _pTeniaPend = false;
  function _pActualizar() {
    Promise.all([_pCargarCapacitaciones().catch(function () { return []; }),
                 _pCargarEvaluaciones().catch(function () { return []; }),
                 _pCargarRRLL()])
      .then(function (res) {
        var caps = res[0] || [], evals = res[1] || [], rrll = res[2] || { visitas: [], casos: 0 };
        var total = caps.length + evals.length + rrll.visitas.length + (rrll.casos ? 1 : 0);
        if (!total) {
          _pQuitarUI();
          if (_pTeniaPend) {
            _pTeniaPend = false;
            try {
              var wrap = _wrapAvisos();
              var okCard = document.createElement('div');
              okCard.style.cssText = 'background:#0f172a;color:#f1f5f9;border-left:4px solid #22c55e;' +
                'border-radius:12px;padding:12px 14px;box-shadow:0 12px 34px rgba(0,0,0,.35);' +
                'animation:_rlIn .35s ease;font-size:13px;line-height:1.5;';
              okCard.innerHTML = '<b style="color:#4ade80">✅ ¡Ya estás al día, ' + _esc(_pNombrePila()) + '!</b><br>' +
                'Gracias por cumplir con lo programado. Seguimos con el seguimiento de tu gestión.';
              wrap.appendChild(okCard);
              setTimeout(function () { if (okCard.parentNode) okCard.parentNode.removeChild(okCard); }, 10000);
            } catch (e) {}
          }
          return;
        }
        _pTeniaPend = true;
        if (_pendMin) _pRenderPill(total);
        else _pRenderCard(caps, evals, rrll);
      }).catch(function () {});
  }

  function iniciarAlertaPendientes() {
    try {
      _pActualizar();
      setInterval(function () { if (!document.hidden) _pActualizar(); }, PEND_REFRESCO_MS);   /* _CAIDAS_V2: pestana oculta = no consulta */
    } catch (e) {}
  }
  if (!ES_ADMIN) setTimeout(iniciarAlertaPendientes, 8000);   /* _SEGUIMIENTO_V2: despues de cargar la pantalla */
  } catch (eSeg) {}

  // ── Historial de conexiones: 1 registro por sesión de navegador ─────────
  try {
    if (!sessionStorage.getItem('_rl_hist_ok')) {
      sessionStorage.setItem('_rl_hist_ok', '1');
      fetch(DB_URL + '/historial/' + UKEY + '.json', {
        method: 'POST',
        body: JSON.stringify({ ts: { '.sv': 'timestamp' }, evento: 'ingreso', pagina: PAGINA, modulo: MODULO })
      }).catch(function () {});
    }
  } catch (e) {}

  // ── Alerta automática por sesión abierta (inactividad / fin de jornada) ─
  // Propuesta Joel Timoteo: recordar cerrar sesión tras inactividad prolongada
  // o al finalizar la jornada, si la sesión sigue abierta. 100% cliente: no
  // usa Firebase ni GAS, así que no consume el contador de deploys ni puede
  // afectar la seguridad ya reforzada.
  try {
    var IDLE_LIMITE_MS = 45 * 60 * 1000;        // 45 min de inactividad
    var JORNADA_FIN_HORA = 18;                  // 6:00 pm — fin de jornada
    var RECORDATORIO_CADA_MS = 30 * 60 * 1000;  // si sigue abierta, repite cada 30 min

    var _ultimaActividadRL = Date.now();
    var _avisoSesionActivo = false;
    var _ultimoAvisoSesionTs = 0;

    ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(function (ev) {
      document.addEventListener(ev, function () { _ultimaActividadRL = Date.now(); }, { passive: true });
    });

    function _cerrarSesionRL() {
      try {
        if (typeof window.logout === 'function') { window.logout(); return; }
      } catch (e) {}
      try { sessionStorage.clear(); } catch (e) {}
      try { location.href = '../../index.html'; } catch (e) {}
    }

    function _nombrePilaRL() {
      var n = ((USER.nombre || USER.usuario) || '').toString().trim();
      if (!n) return 'usuario';
      return n.split(' ')[0];
    }

    function mostrarAvisoSesion() {
      try {
        if (_avisoSesionActivo) return;
        _avisoSesionActivo = true;
        _ultimoAvisoSesionTs = Date.now();
        var wrap = document.getElementById('_rlMsgWrap');
        if (!wrap) {
          wrap = document.createElement('div');
          wrap.id = '_rlMsgWrap';
          wrap.style.cssText = 'position:fixed;top:16px;right:16px;z-index:2147483647;' +
            'display:flex;flex-direction:column;gap:10px;max-width:340px;font-family:inherit;';
          document.body.appendChild(wrap);
        }
        var card = document.createElement('div');
        card.id = '_rlAvisoSesion';
        card.style.cssText = 'background:#0f172a;color:#f1f5f9;border-left:4px solid #f59e0b;' +
          'border-radius:12px;padding:14px 16px;box-shadow:0 12px 34px rgba(0,0,0,.35);' +
          'animation:_rlIn .35s ease;font-size:13.5px;line-height:1.5;';
        var texto = 'Estimado(a) ' + _esc(_nombrePilaRL()) + ':\n\n' +
          'Se ha detectado que su sesión en el Sistema de Relaciones Laborales continúa abierta. ' +
          'Si ha finalizado sus actividades, le solicitamos cerrar su sesión para mantener la seguridad ' +
          'de la información y asegurar el correcto funcionamiento del sistema.\n\n' +
          'Gracias por su colaboración.';
        card.innerHTML =
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-weight:700;color:#fbbf24;">' +
          '<span style="font-size:16px;">⏰</span><span>Sesión abierta</span></div>' +
          '<div style="margin-bottom:10px;white-space:pre-wrap;">' + texto + '</div>' +
          '<div style="display:flex;gap:8px;">' +
          '<button type="button" data-acc="cerrar" style="background:#f59e0b;color:#1c1917;border:none;' +
          'border-radius:8px;padding:6px 14px;font-weight:700;font-size:12.5px;cursor:pointer;">🚪 Cerrar sesión</button>' +
          '<button type="button" data-acc="seguir" style="background:#334155;color:#f1f5f9;border:none;' +
          'border-radius:8px;padding:6px 14px;font-weight:700;font-size:12.5px;cursor:pointer;">Sigo trabajando</button>' +
          '</div>';
        var _quitarAvisoSesion = function () {
          card.style.transition = 'opacity .3s'; card.style.opacity = '0';
          setTimeout(function () {
            if (card.parentNode) card.parentNode.removeChild(card);
            _avisoSesionActivo = false;
          }, 300);
        };
        card.querySelector('[data-acc="cerrar"]').addEventListener('click', _cerrarSesionRL);
        card.querySelector('[data-acc="seguir"]').addEventListener('click', function () {
          _ultimaActividadRL = Date.now();
          _quitarAvisoSesion();
        });
        wrap.appendChild(card);

        if (!document.getElementById('_rlMsgKeyframes')) {
          var st = document.createElement('style');
          st.id = '_rlMsgKeyframes';
          st.textContent = '@keyframes _rlIn{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:translateX(0)}}';
          document.head.appendChild(st);
        }
      } catch (e) { _avisoSesionActivo = false; }
    }

    setInterval(function () {
      try {
        if (_avisoSesionActivo) return;
        var yaToca = (Date.now() - _ultimoAvisoSesionTs) >= RECORDATORIO_CADA_MS;
        if (!yaToca) return;
        var inactivoMs = Date.now() - _ultimaActividadRL;
        /* _SESION_HORARIO_V2 (02-oct): el fin de horario ya lo avisa el bloque V2 (15/5 min y cierre); aqui solo queda la inactividad */
        var finJornada = !window.__RL_HORARIO_V2__ && new Date().getHours() >= JORNADA_FIN_HORA;
        if (inactivoMs >= IDLE_LIMITE_MS || finJornada) {
          mostrarAvisoSesion();
        }
      } catch (e) {}
    }, 60000);
  } catch (e) {}

  function mostrarMensajeAdmin(id, msg) {
    try {
      var wrap = document.getElementById('_rlMsgWrap');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = '_rlMsgWrap';
        wrap.style.cssText = 'position:fixed;top:16px;right:16px;z-index:2147483647;' +
          'display:flex;flex-direction:column;gap:10px;max-width:340px;font-family:inherit;';
        document.body.appendChild(wrap);
      }
      var card = document.createElement('div');
      card.style.cssText = 'background:#0f172a;color:#f1f5f9;border-left:4px solid #38bdf8;' +
        'border-radius:12px;padding:14px 16px;box-shadow:0 12px 34px rgba(0,0,0,.35);' +
        'animation:_rlIn .35s ease;font-size:13.5px;line-height:1.5;';
      var de = (msg && msg.de) ? String(msg.de) : 'Coordinación RR.LL.';
      var texto = (msg && msg.texto) ? String(msg.texto) : '';
      card.innerHTML =
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-weight:700;color:#7dd3fc;">' +
        '<span style="font-size:16px;">📌</span><span>Mensaje de ' + _esc(de) + '</span></div>' +
        '<div style="margin-bottom:10px;white-space:pre-wrap;">' + _esc(texto) + '</div>' +
        '<textarea placeholder="Escribe tu respuesta…" style="width:100%;box-sizing:border-box;background:#1e293b;' +
        'color:#f1f5f9;border:1px solid #334155;border-radius:8px;padding:8px;font-size:12.5px;font-family:inherit;' +
        'min-height:52px;resize:vertical;margin-bottom:8px;"></textarea>' +
        '<div style="display:flex;gap:8px;">' +
        '<button type="button" data-acc="resp" style="background:#22c55e;color:#052e16;border:none;border-radius:8px;' +
        'padding:6px 14px;font-weight:700;font-size:12.5px;cursor:pointer;">↩️ Responder</button>' +
        '<button type="button" data-acc="ok" style="background:#38bdf8;color:#0f172a;border:none;border-radius:8px;' +
        'padding:6px 14px;font-weight:700;font-size:12.5px;cursor:pointer;">Entendido</button>' +
        '</div>';
      var cerrar = function () {
        card.style.transition = 'opacity .3s'; card.style.opacity = '0';
        setTimeout(function () { if (card.parentNode) card.parentNode.removeChild(card); }, 300);
      };
      card.querySelector('[data-acc="ok"]').addEventListener('click', cerrar);
      card.querySelector('[data-acc="resp"]').addEventListener('click', function () {
        var ta = card.querySelector('textarea');
        var rTxt = ((ta && ta.value) || '').trim();
        if (!rTxt) { if (ta) ta.focus(); return; }
        var b = this; b.disabled = true; b.textContent = 'Enviando…';
        enviarRespuesta(rTxt, function (ok) {
          if (ok) {
            b.textContent = '✓ Enviada';
            setTimeout(cerrar, 900);
          } else {
            b.disabled = false; b.textContent = '↩️ Responder';
            b.style.background = '#ef4444';
            setTimeout(function () { b.style.background = '#22c55e'; }, 1500);
          }
        });
      });
      wrap.appendChild(card);

      if (!document.getElementById('_rlMsgKeyframes')) {
        var st = document.createElement('style');
        st.id = '_rlMsgKeyframes';
        st.textContent = '@keyframes _rlIn{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:translateX(0)}}';
        document.head.appendChild(st);
      }
    } catch (e) {}
  }

  function procesarMensajes(val, marcarLeido) {
    try {
      if (!val) return;
      Object.keys(val).forEach(function (id) {
        var m = val[id];
        if (!m || m.leido) return;
        // No mostrar mis propias respuestas (las lee el admin, no yo)
        if (m.de_usuario && String(m.de_usuario) === String(USER.usuario)) return;
        if (_mostrados[id]) return;
        _mostrados[id] = true;
        mostrarMensajeAdmin(id, m);
        try { marcarLeido(id); } catch (e) {}
      });
    } catch (e) {}
  }

  /* ── _CHAT_SB_V1 (10-dic-2026): fase 4c, el chat del usuario se lee y se marca en Supabase (rl.chat_mensajes) ──
     Cada 15 s pide su conversacion. Si Supabase falla 3 veces seguidas (o no hay sesion), vuelve a leer de Firebase como antes.
     Volver a Firebase en un navegador: localStorage.rl_chat_fuente = 'firebase'. */
  var CHAT_SB = true;
  try { CHAT_SB = localStorage.getItem('rl_chat_fuente') !== 'firebase' && !!sessionStorage.getItem('rl_token'); } catch (eC) { CHAT_SB = false; }
  var _chatFallos = 0, _chatFbTimer = null;
  function _chatSb(accion, cuerpo) {
    var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    if (!tk) return Promise.reject(new Error('sin sesion'));
    return fetch('https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/actividad/' + accion + '?forceFunctionRegion=sa-east-1', {
      method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk }, body: JSON.stringify(cuerpo || {})
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j || !j.success) throw new Error((j && j.error) || ('HTTP ' + r.status)); return j; }); });
  }
  function _chatFbPoll() {
    try {
      fetch(DB_URL + '/mensajes/' + UKEY + '.json').then(function (r) { return r.json(); }).then(function (val) {
        procesarMensajes(val, function (id) {
          fetch(DB_URL + '/mensajes/' + UKEY + '/' + id + '.json', { method: 'PATCH', body: JSON.stringify({ leido: true, leido_ts: { '.sv': 'timestamp' } }) }).catch(function () {});
        });
      }).catch(function () {});
    } catch (e) {}
  }
  function _chatAFirebase() {
    if (_chatFbTimer) return;
    CHAT_SB = false;
    try { console.warn('[Presencia] Chat: Supabase no responde, se lee de Firebase.'); } catch (e) {}
    _chatFbPoll(); _chatFbTimer = setInterval(_chatFbPoll, 15000);
  }
  function _chatPoll() {
    if (!CHAT_SB) return;
    if (document.hidden) return;   /* _COLA_RAPIDA_V1 (B): pestana oculta = no pregunta; al volver a ella pregunta enseguida */
    _chatSb('chatMios', {}).then(function (j) {
      _chatFallos = 0;
      var val = {};
      (j.mensajes || []).forEach(function (m) {
        if (!m || m.respuesta) return;   /* mis propias respuestas no se me muestran */
        var id = String(m.fb_id || '').split('/').slice(1).join('/'); if (!id) return;
        val[id] = { texto: m.texto, de: m.de, de_usuario: m.de_usuario, ts: m.ts, leido: !!m.leido };
      });
      procesarMensajes(val, function (id) { _chatSb('chatLeido', { fb_ids: [UKEY + '/' + id] }).catch(function () {}); });
    }).catch(function () { _chatFallos++; if (_chatFallos >= 3) _chatAFirebase(); });
  }
  try {
    if (CHAT_SB) { setTimeout(_chatPoll, 3000); setInterval(_chatPoll, 20000); document.addEventListener('visibilitychange', function () { if (!document.hidden) _chatPoll(); }); }   /* _COLA_RAPIDA_V1 (B): cada 20 s (antes 15) y solo con la pestana a la vista */
  } catch (eP) {}

  // ── 5) MODO RESPALDO (REST) ────────────────────────────────────────────
  var restActivo = false;
  var restTimers = [];

  function payloadREST(online) {
    return {
      usuario: USER.usuario,
      nombre:  USER.nombre || USER.usuario,
      rol:     USER.rol || '',
      empresa: USER.empresa || '',
      modulo:  MODULO,
      pagina:  PAGINA,
      online:  !!online,
      ultimo_ping: { '.sv': 'timestamp' }
    };
  }

  function escribirREST() {
    try {
      fetch(DB_URL + '/presencia/' + UKEY + '.json', {
        method: 'PUT',
        body: JSON.stringify(payloadREST(!document.hidden))
      }).catch(function () {});
    } catch (e) {}
  }

  function iniciarREST() {
    if (restActivo) return;
    restActivo = true;
    _flushPresencia = escribirREST;
    console.warn('[Presencia] Tiempo real no disponible — usando modo respaldo (REST).');

    escribirREST();
    restTimers.push(setInterval(escribirREST, 20000));

    var pollMensajes = function () {
      if (CHAT_SB || _chatFbTimer) return;   /* _CHAT_SB_V1 */
      try {
        fetch(DB_URL + '/mensajes/' + UKEY + '.json')
          .then(function (r) { return r.json(); })
          .then(function (val) {
            procesarMensajes(val, function (id) {
              fetch(DB_URL + '/mensajes/' + UKEY + '/' + id + '.json', {
                method: 'PATCH',
                body: JSON.stringify({ leido: true, leido_ts: { '.sv': 'timestamp' } })
              }).catch(function () {});
            });
          }).catch(function () {});
      } catch (e) {}
    };
    pollMensajes();
    restTimers.push(setInterval(pollMensajes, 15000));

    window.addEventListener('beforeunload', function () {
      try {
        fetch(DB_URL + '/presencia/' + UKEY + '.json', {
          method: 'PATCH',
          body: JSON.stringify({ online: false }),
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    });
  }

  function pararREST() {
    if (!restActivo) return;
    restActivo = false;
    restTimers.forEach(function (t) { try { clearInterval(t); } catch (e) {} });
    restTimers = [];
    console.log('[Presencia] Tiempo real recuperado — modo respaldo apagado.');
  }

  // ── 6) Arranque: intenta SDK (tiempo real); si no conecta → REST ────────
  (async function iniciar() {
    var appMod, dbMod;
    try {
      appMod = await import(SDK + "firebase-app.js");
      dbMod  = await import(SDK + "firebase-database.js");
    } catch (e) {
      console.warn('[Presencia] SDK Firebase no cargó — voy directo a modo respaldo.', e);
      iniciarREST();
      return;
    }

    var initializeApp   = appMod.initializeApp;
    var getApps         = appMod.getApps;
    var getApp          = appMod.getApp;
    var getDatabase     = dbMod.getDatabase;
    var ref             = dbMod.ref;
    var set             = dbMod.set;
    var update          = dbMod.update;
    var onValue         = dbMod.onValue;
    var onDisconnect    = dbMod.onDisconnect;
    var serverTimestamp = dbMod.serverTimestamp;

    var app, db;
    try {
      var NOMBRE_APP = 'presencia-app';
      var existente = null;
      try { existente = getApps().find(function (a) { return a.name === NOMBRE_APP; }); } catch (e) {}
      app = existente ? getApp(NOMBRE_APP) : initializeApp(firebaseConfig, NOMBRE_APP);
      db  = getDatabase(app);
      // Autenticación anónima (Fase 2) — necesaria cuando las reglas exigen auth.
      // Si el proveedor Anónimo no está activo aún, falla en silencio y sigue igual.
      try {
        var authMod = await import(SDK + "firebase-auth.js");
        authMod.signInAnonymously(authMod.getAuth(app)).catch(function (e) {
          console.warn('[Presencia] Auth anónima:', e && e.code);
        });
      } catch (e) {}
    } catch (e) {
      console.warn('[Presencia] No se pudo inicializar Firebase — modo respaldo.', e);
      iniciarREST();
      return;
    }

    var rPres = ref(db, 'presencia/' + UKEY);

    function payloadSDK(online) {
      return {
        usuario: USER.usuario,
        nombre:  USER.nombre || USER.usuario,
        rol:     USER.rol || '',
        empresa: USER.empresa || '',
        modulo:  MODULO,
        pagina:  PAGINA,
        online:  !!online,
        ultimo_ping: serverTimestamp()
      };
    }

    var conectadoSDK = false;

    function flushSDK() {
      if (!conectadoSDK) return;
      try { update(rPres, { online: true, modulo: MODULO, pagina: PAGINA, ultimo_ping: serverTimestamp() }); }
      catch (e) {}
    }

    try {
      onValue(ref(db, '.info/connected'), function (s) {
        var ok = !!(s && s.val());
        if (ok) {
          conectadoSDK = true;
          pararREST();
          _flushPresencia = flushSDK;
          flushSDK();
        }
      });
    } catch (e) {}

    setTimeout(function () { if (!conectadoSDK) iniciarREST(); }, 6000);

    try {
      set(rPres, payloadSDK(true));
      onDisconnect(rPres).update({ online: false, ultimo_ping: serverTimestamp() });
      console.log('[Presencia] Activa —', USER.usuario, '| módulo:', MODULO);
    } catch (e) {
      console.warn('[Presencia] No se pudo registrar presencia por SDK.', e);
    }

    var HEARTBEAT_MS = 20000;
    var latido = setInterval(flushSDK, HEARTBEAT_MS);

    document.addEventListener('visibilitychange', function () {
      if (!conectadoSDK) return;
      try {
        update(rPres, { online: !document.hidden, modulo: MODULO, pagina: PAGINA, ultimo_ping: serverTimestamp() });
      } catch (e) {}
    });

    window.addEventListener('beforeunload', function () {
      try {
        clearInterval(latido);
        if (conectadoSDK) update(rPres, { online: false, ultimo_ping: serverTimestamp() });
      } catch (e) {}
    });

    try {
      if (CHAT_SB || _chatFbTimer) throw 0;   /* _CHAT_SB_V1: el chat va por Supabase */
      var rMsg = ref(db, 'mensajes/' + UKEY);
      onValue(rMsg, function (snap) {
        procesarMensajes(snap.val(), function (id) {
          update(ref(db, 'mensajes/' + UKEY + '/' + id), { leido: true, leido_ts: serverTimestamp() });
        });
      }, function (err) {
        console.warn('[Presencia] No se pudieron leer mensajes por SDK.', err);
      });
    } catch (e) {}
  })();
})();

/* ════════════════════════════════════════════════════════════════════════════
 *  _RL_ACTUALIZACION_V1 (18-set-2026) — Avisar al usuario cuando hay version nueva
 *  ---------------------------------------------------------------------------
 *  EL PROBLEMA: cada vez que publicamos una mejora, el navegador de la gente
 *  sigue mostrando la version vieja hasta que a alguien se le ocurre hacer
 *  Ctrl+F5. Nadie se entera de que hay algo nuevo, y encima reportan fallas
 *  que ya estaban corregidas.
 *
 *  ESTO LO ARREGLA: el sistema consulta un archivo chico, version.json, cada
 *  5 minutos y cada vez que el usuario vuelve a la pestana. Si la version
 *  publicada cambio respecto a la que tiene abierta, aparece un aviso arriba
 *  a la derecha con un boton "Actualizar ahora" que recarga la pagina forzando
 *  que el navegador traiga los archivos nuevos.
 *
 *  Va en presencia.js porque es el unico archivo que cargan las 9 paginas
 *  internas: con un solo cambio quedan todas cubiertas.
 *
 *  OJO — LA PRIMERA VEZ NO AVISA. Para que alguien reciba el aviso, su
 *  navegador tiene que haber cargado ya ESTA version de presencia.js. Asi que
 *  el primer despliegue despues de este es el primero que va a avisar.
 *
 *  A PRUEBA DE FALLOS: si version.json no existe, no responde o viene mal,
 *  no pasa absolutamente nada. Todo dentro de try/catch.
 * ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  try {
    if (window.__RL_ACTUALIZACION_V1__) return;
    window.__RL_ACTUALIZACION_V1__ = true;

    var URL_VERSION = '/sistema-rl-verfrut/version.json';
    var CADA_MS     = 5 * 60 * 1000;
    var REPETIR_MS  = 15 * 60 * 1000;      // si dice "mas tarde", vuelve a los 15 min
    var CLAVE       = '_rl_version_cargada';
    var abierto     = false;
    var pospuesto   = 0;

    function leerVersion() {
      return fetch(URL_VERSION + '?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
    }

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function contenedor() {
      var w = document.getElementById('_rlMsgWrap');
      if (!w) {
        w = document.createElement('div');
        w.id = '_rlMsgWrap';
        w.style.cssText = 'position:fixed;top:16px;right:16px;z-index:2147483647;' +
          'display:flex;flex-direction:column;gap:10px;max-width:340px;font-family:inherit;';
        document.body.appendChild(w);
      }
      return w;
    }

    function recargar(info) {
      try { sessionStorage.setItem(CLAVE, String(info.version)); } catch (e) {}
      try {
        var u = new URL(location.href);
        u.searchParams.set('v', String(info.version));   // rompe la cache del navegador
        location.replace(u.toString());
      } catch (e) { location.reload(); }
    }

    function mostrar(info) {
      if (abierto) return;
      abierto = true;
      var card = document.createElement('div');
      card.id = '_rlAvisoActualizacion';
      card.style.cssText = 'background:#0f172a;color:#f1f5f9;border-left:4px solid #22c55e;' +
        'border-radius:12px;padding:14px 16px;box-shadow:0 12px 34px rgba(0,0,0,.35);' +
        'font-size:13.5px;line-height:1.5;';
      card.innerHTML =
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-weight:700;color:#86efac;">' +
          '<span style="font-size:16px;">🔄</span><span>Actualizacion disponible</span></div>' +
        '<div style="margin-bottom:4px;">' +
          (info.titulo ? '<b>' + esc(info.titulo) + '</b><br>' : '') +
          esc(info.notas || 'Se publico una version nueva del sistema.') + '</div>' +
        '<div style="font-size:11.5px;color:#94a3b8;margin-bottom:10px;">Version ' + esc(info.version) +
          (info.fecha ? ' · ' + esc(info.fecha) : '') + '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" data-acc="ya" style="background:#22c55e;color:#052e16;border:none;' +
            'border-radius:8px;padding:7px 14px;font-weight:700;font-size:12.5px;cursor:pointer">Actualizar ahora</button>' +
          '<button type="button" data-acc="luego" style="background:#334155;color:#f1f5f9;border:none;' +
            'border-radius:8px;padding:7px 14px;font-weight:700;font-size:12.5px;cursor:pointer">Mas tarde</button>' +
        '</div>';
      card.querySelector('[data-acc="ya"]').addEventListener('click', function () { recargar(info); });
      card.querySelector('[data-acc="luego"]').addEventListener('click', function () {
        pospuesto = Date.now();
        if (card.parentNode) card.parentNode.removeChild(card);
        abierto = false;
      });
      contenedor().appendChild(card);
    }

    function revisar() {
      if (abierto) return;
      if (pospuesto && (Date.now() - pospuesto) < REPETIR_MS) return;
      leerVersion().then(function (info) {
        if (!info || !info.version) return;
        var cargada = null;
        try { cargada = sessionStorage.getItem(CLAVE); } catch (e) {}
        if (!cargada) {                                   // primera vez en esta pestana
          try { sessionStorage.setItem(CLAVE, String(info.version)); } catch (e) {}
          return;
        }
        if (String(cargada) !== String(info.version)) mostrar(info);
      }).catch(function () { /* sin version.json no pasa nada */ });
    }

    setTimeout(revisar, 8000);
    setInterval(revisar, CADA_MS);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) revisar(); });

    window.rlBuscarActualizacion = revisar;     // para probarlo a mano desde la consola
  } catch (e) { /* jamas romper la pagina por esto */ }
})();
