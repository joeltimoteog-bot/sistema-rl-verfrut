/* _EQUIPO_PERSONAL_V1 (09-dic-2026, maqueta aprobada por Joel) — aviso al ingresar desde un equipo nuevo
   1) Primera vez en este equipo (para este usuario): "¿Desde qué equipo estás ingresando?" Empresa / Personal.
   2) Personal: recordatorio de confidencialidad (Ley 29733) con casilla obligatoria. "Cancelar y salir" cierra la sesión.
   3) Siguientes ingresos desde un equipo personal: recordatorio corto una vez por sesión, con "Corregir mi respuesta".
   Se registra en Supabase (rl.equipo_declaraciones: usuario del token, tipo, evento, acepto, equipo, fecha).
   Espera a que el compromiso de confidencialidad (y el cambio de clave) esté cerrado. Si el servidor no responde, no bloquea:
   la respuesta queda en este equipo y se reenvía en el siguiente ingreso.
   Apagar en un navegador: localStorage.rl_equipo_aviso = 'off'. Quitar: borrar su <script> en index.html y dashboard.html. */
(function () {
  'use strict';
  if (window._EQUIPO_PERSONAL_V1) return; window._EQUIPO_PERSONAL_V1 = true;
  var BASE = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api';
  var $ = function (id) { return document.getElementById(id); };
  function off() { try { return localStorage.getItem('rl_equipo_aviso') === 'off'; } catch (e) { return false; } }
  function usuario() { try { return JSON.parse(sessionStorage.getItem('user') || 'null'); } catch (e) { return null; } }
  function token() { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } }
  function u() { var x = usuario(); return String((x && x.usuario) || '').toLowerCase().trim(); }
  function kTipo() { return 'rl_equipo_tipo_' + u(); }
  function kSes() { return 'rl_equipo_aviso_' + u(); }
  function kPend() { return 'rl_equipo_pend_' + u(); }
  function lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lset(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function equipoId() {
    var id = lget('rl_equipo_id');
    if (!id) { id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); lset('rl_equipo_id', id); }
    return id;
  }
  function enviar(datos) {
    datos.equipo_id = equipoId();
    var tk = token(); if (!tk) return;
    lset(kPend(), JSON.stringify(datos));
    try {
      fetch(BASE + '/actividad/equipoDeclarar', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk }, body: JSON.stringify(datos) })
        .then(function (r) { if (r.ok) { try { localStorage.removeItem(kPend()); } catch (e) {} } }).catch(function () {});
    } catch (e) {}
  }
  function reenviarPendiente() { var p = lget(kPend()); if (!p) return; try { enviar(JSON.parse(p)); } catch (e) { try { localStorage.removeItem(kPend()); } catch (e2) {} } }
  function salir() {
    try { sessionStorage.clear(); localStorage.removeItem('rl_session'); } catch (e) {}
    var raiz = /\/frontend\/pages\//.test(location.pathname) ? '../../index.html' : 'index.html';
    location.href = raiz;
  }
  function css() {
    if ($('eqpCss')) return;
    var s = document.createElement('style'); s.id = 'eqpCss';
    s.textContent = '#eqpOv{position:fixed;inset:0;z-index:2147483000;background:rgba(11,30,63,.92);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Barlow,sans-serif}' +
      '#eqpOv .eqp-c{width:100%;max-width:600px;max-height:calc(100vh - 32px);overflow:auto;background:#fff;border-radius:16px;padding:30px 36px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px;text-align:left}' +
      '#eqpOv .eqp-k{font-size:12px;font-weight:700;letter-spacing:2px;color:#b91c1c}#eqpOv .eqp-k.am{color:#b45309}' +
      '#eqpOv h1{margin:0;font-family:"Barlow Condensed",sans-serif;font-weight:900;font-size:32px;line-height:1.05;color:#0a2463}' +
      '#eqpOv p{margin:0;font-size:15px;line-height:1.5;color:#334155}#eqpOv .eqp-n{font-size:12px;color:#64748b}' +
      '#eqpOv .eqp-o{display:flex;gap:14px;align-items:flex-start;border:2px solid #e2e8f0;border-radius:12px;padding:14px 16px;cursor:pointer}' +
      '#eqpOv .eqp-o.on{border-color:#0a2463;background:#eff6ff}#eqpOv .eqp-o input{margin-top:4px;width:18px;height:18px}' +
      '#eqpOv .eqp-o b{display:block;font-size:16px;color:#0a2463}#eqpOv .eqp-o small{font-size:13px;color:#475569}' +
      '#eqpOv ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:7px;font-size:14px;line-height:1.45;color:#1e293b}' +
      '#eqpOv .eqp-chk{display:flex;gap:12px;align-items:flex-start;background:#fef2f2;border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.4;color:#7f1d1d;cursor:pointer}' +
      '#eqpOv .eqp-chk input{margin-top:2px;width:18px;height:18px;flex:none}' +
      '#eqpOv .eqp-b{display:flex;gap:12px}#eqpOv button{height:46px;border-radius:10px;font-family:Barlow,sans-serif;font-size:13px;font-weight:700;letter-spacing:1.5px;cursor:pointer}' +
      '#eqpOv .eqp-p{flex:2;border:0;background:#0a2463;color:#fff}#eqpOv .eqp-p:disabled{background:#94a3b8;cursor:not-allowed}' +
      '#eqpOv .eqp-s{flex:1;border:2px solid #cbd5e1;background:#fff;color:#334155}#eqpOv a{font-size:12px;color:#475569}' +
      '@media(max-width:520px){#eqpOv .eqp-c{padding:22px 20px}#eqpOv h1{font-size:26px}#eqpOv .eqp-b{flex-direction:column-reverse}}';
    (document.head || document.documentElement).appendChild(s);
  }
  function abrir(html) {
    css(); var ov = $('eqpOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'eqpOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov); }
    ov.innerHTML = '<div class="eqp-c">' + html + '</div>';
    return ov;
  }
  function cerrar() { var ov = $('eqpOv'); if (ov && ov.parentNode) ov.parentNode.removeChild(ov); }
  var ESCUDO = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#b91c1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M12 8v5"/><path d="M12 16h.01"/></svg>';
  var PC = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#b45309" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/></svg>';

  /* 1) primera vez en este equipo */
  function preguntar(evento) {
    abrir('<div class="eqp-k">SISTEMA RR.LL. · EQUIPO NUEVO</div><h1>¿Desde qué equipo estás ingresando?</h1>' +
      '<p>' + (evento === 'corrigio' ? 'Corrige de quién es este equipo: tu respuesta queda registrada.' : 'Es la primera vez que ingresas desde este equipo. Indica de quién es: tu respuesta queda registrada.') + '</p>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' +
      '<label class="eqp-o on"><input type="radio" name="eqpT" value="empresa" checked><span><b>Equipo de la empresa</b><small>Laptop o PC asignada por Unifrutti (Rapel / Verfrut / Olmos)</small></span></label>' +
      '<label class="eqp-o"><input type="radio" name="eqpT" value="personal"><span><b>Equipo personal</b><small>Tu laptop o PC propia, o de otra persona</small></span></label></div>' +
      '<div class="eqp-b"><button type="button" class="eqp-p" id="eqpCont">CONTINUAR</button></div>' +
      '<div class="eqp-n">Se registra: tu usuario, el tipo de equipo (Windows · Chrome · PC), la fecha y la hora.</div>');
    var ops = document.querySelectorAll('#eqpOv .eqp-o');
    Array.prototype.forEach.call(ops, function (l) { l.querySelector('input').onchange = function () { Array.prototype.forEach.call(ops, function (x) { x.classList.toggle('on', x.querySelector('input').checked); }); }; });
    $('eqpCont').onclick = function () {
      var r = document.querySelector('#eqpOv input[name=eqpT]:checked'); var tipo = r ? r.value : 'empresa';
      if (tipo === 'empresa') { lset(kTipo(), 'empresa'); enviar({ tipo: 'empresa', evento: evento || 'declaro' }); cerrar(); return; }
      recordatorio(evento || 'declaro');
    };
  }
  /* 2) equipo personal: recordatorio con casilla */
  function recordatorio(evento) {
    abrir('<div style="display:flex;align-items:center;gap:12px">' + ESCUDO + '<h1 style="font-size:30px">Estás ingresando desde un equipo personal</h1></div>' +
      '<p style="font-size:14px">Recuerda el compromiso de confidencialidad que aceptaste:</p>' +
      '<ol><li>Toda la información del sistema es <b>confidencial</b> y está protegida por la Ley N.° 29733.</li>' +
      '<li>No copies, descargues, fotografíes ni compartas información, y no la guardes en este equipo.</li>' +
      '<li>Si la información se divulga, se altera o se tergiversa desde tu usuario, <b>tú respondes</b> por ello conforme al compromiso aceptado y a las normas de la empresa.</li>' +
      '<li>No guardes tu contraseña en el navegador y <b>cierra sesión</b> al terminar.</li></ol>' +
      '<label class="eqp-chk"><input type="checkbox" id="eqpChk"><span>He leído este recordatorio y asumo la responsabilidad por el uso de la información desde este equipo.</span></label>' +
      '<div class="eqp-b"><button type="button" class="eqp-s" id="eqpSalir">CANCELAR Y SALIR</button><button type="button" class="eqp-p" id="eqpIng" disabled>INGRESAR</button></div>' +
      '<div class="eqp-n">«Ingresar» se activa al marcar la casilla. Tu aceptación queda registrada con tu usuario, el equipo, la fecha y la hora.</div>');
    $('eqpChk').onchange = function () { $('eqpIng').disabled = !this.checked; };
    $('eqpSalir').onclick = salir;
    $('eqpIng').onclick = function () {
      if (!$('eqpChk').checked) return;
      lset(kTipo(), 'personal'); try { sessionStorage.setItem(kSes(), '1'); } catch (e) {}
      enviar({ tipo: 'personal', evento: evento, acepto: true }); cerrar();
    };
  }
  /* 3) siguientes ingresos desde equipo personal */
  function corto() {
    abrir('<div style="display:flex;align-items:center;gap:10px">' + PC + '<div class="eqp-k am">EQUIPO PERSONAL</div></div>' +
      '<h1 style="font-size:28px">Recuerda: la información es confidencial</h1>' +
      '<p style="font-size:14px">Ingresas desde un equipo personal. No copies, descargues ni compartas información, y cierra sesión al terminar. Respondes por el uso que se haga desde tu usuario.</p>' +
      '<div class="eqp-b"><button type="button" class="eqp-p" id="eqpOk">ENTENDIDO, INGRESAR</button></div>' +
      '<a href="#" id="eqpCorr">¿Este equipo es de la empresa? Corregir mi respuesta</a>');
    $('eqpOk').onclick = function () { try { sessionStorage.setItem(kSes(), '1'); } catch (e) {} enviar({ tipo: 'personal', evento: 'recordatorio', acepto: true }); cerrar(); };
    $('eqpCorr').onclick = function (ev) { ev.preventDefault(); preguntar('corrigio'); };
  }
  function ocupado() {   /* primero el compromiso y el cambio de clave */
    if ($('segOv')) return true;
    var pw = $('pwOv'); if (pw && pw.classList.contains('on')) return true;
    return false;
  }
  var pendEnviado = false;
  function revisar() {
    try {
      if (off() || !document.body || $('eqpOv')) return;
      if (!u() || !token()) return;
      if (!pendEnviado) { pendEnviado = true; reenviarPendiente(); }
      if (ocupado()) return;
      var t = lget(kTipo());
      if (!t) { preguntar('declaro'); return; }
      if (t === 'personal') { var v = null; try { v = sessionStorage.getItem(kSes()); } catch (e) {} if (!v) corto(); }
    } catch (e) {}
  }
  window.rlEquipo = { revisar: revisar, corregir: function () { preguntar('corrigio'); } };
  setInterval(revisar, 1500);
  setTimeout(revisar, 600);
})();
