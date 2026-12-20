/* _GH_SESION_UNICA_V1 (20-dic-2026): una sola sesion entre pestanas del Sistema RR.LL.
   Si Evaluacion ETI o Capacitaciones ETI piden ingresar y otra pestana tiene sesion, ofrece
   "Continuar como <nombre>" (pase de 90 s, auth/sso emitir, entra por #sso2=). Nunca entra solo.
   Apagar: localStorage.gh_sesion_compartida = 'off' */
(function () {
  'use strict';
  if (window.__ghSesionV1) return;
  window.__ghSesionV1 = true;
  try { if (localStorage.getItem('gh_sesion_compartida') === 'off') return; } catch (e) { return; }
  if (typeof BroadcastChannel !== 'function') return;

  var CANAL = 'gh-sesion-v1';
  var SSO = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/auth/sso?forceFunctionRegion=sa-east-1';
  var CLAVES = ['rl_token', 'eti_token', 'eti_rl_token'];
  var ch;
  try { ch = new BroadcastChannel(CANAL); } catch (e) { return; }

  function leer(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function datos(tk) {
    try {
      var p = String(tk || '').split('.');
      if (p.length !== 3) return null;
      var b = p[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return null; }
  }
  /* Solo la sesion del Sistema RR.LL. (sin "aud"), vigente al menos 2 minutos mas */
  function valida(tk) {
    var d = datos(tk);
    return !!(d && d.usuario && !d.aud && d.exp && d.exp * 1000 > Date.now() + 120000) ? d : null;
  }
  function tokenLocal() {
    for (var i = 0; i < CLAVES.length; i++) { var t = leer(CLAVES[i]); if (valida(t)) return t; }
    return '';
  }
  function nombreLocal() {
    var ks = ['user', 'eti_session'];
    for (var i = 0; i < ks.length; i++) {
      try { var o = JSON.parse(leer(ks[i]) || 'null'); var n = o && (o.nombre || o.nom); if (n) return String(n).slice(0, 120); } catch (e) {}
    }
    return '';
  }

  /* 1) Responder */
  ch.onmessage = function (e) {
    var m = e && e.data;
    if (!m || m.t !== 'pide' || !m.id) return;
    var tk = tokenLocal(); if (!tk) return;
    var d = valida(tk);
    try { ch.postMessage({ t: 'da', id: m.id, token: tk, usuario: String(d.usuario).toLowerCase().trim(), nombre: nombreLocal() }); } catch (x) {}
  };

  /* 2) Preguntar (solo en las pantallas de ingreso de los dos ETI) */
  function modulo() {
    if (document.getElementById('appPage') && document.getElementById('loginPage')) return 'cap';
    if (document.getElementById('slogin')) return 'ev';
    return '';
  }
  function enIngreso(mod) {
    if (mod === 'ev') { var s = document.getElementById('slogin'); return !!(s && s.classList.contains('active')) && !leer('eti_session') && !leer('eti_token'); }
    if (mod === 'cap') {
      var lp = document.getElementById('loginPage'), ap = document.getElementById('appPage');
      var vis = function (el) { return !!el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none'; };
      return vis(lp) && !vis(ap) && !leer('eti_rl_token');
    }
    return false;
  }
  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function cuadro(r, mod) {
    var nom = r.nombre || r.usuario;
    var fondo = document.createElement('div');
    fondo.id = 'ghSesionOv';
    fondo.setAttribute('style', 'position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit');
    fondo.innerHTML =
      '<div role="dialog" aria-modal="true" style="background:#fff;border-radius:14px;max-width:380px;width:100%;padding:22px 22px 18px;box-shadow:0 20px 50px rgba(0,0,0,.3);color:#1e293b;text-align:center">' +
        '<div style="font-size:30px;line-height:1">\ud83d\udd10</div>' +
        '<div style="font-weight:700;font-size:17px;margin:8px 0 6px">Ya tienes una sesi\u00f3n abierta</div>' +
        '<div style="font-size:14px;color:#475569;margin-bottom:16px">En otra pesta\u00f1a del Sistema RR.LL. est\u00e1s como<br><b style="color:#0f172a">' + esc(nom) + '</b>.<br>\u00bfContinuar con esa sesi\u00f3n?</div>' +
        '<button type="button" id="ghSesSi" style="width:100%;padding:11px;border:0;border-radius:9px;background:#16a34a;color:#fff;font-weight:700;font-size:15px;cursor:pointer">Continuar como ' + esc(String(nom).split(' ')[0]) + '</button>' +
        '<button type="button" id="ghSesNo" style="width:100%;margin-top:8px;padding:10px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:#334155;font-size:14px;cursor:pointer">Usar otra cuenta</button>' +
        '<div id="ghSesMsg" style="font-size:12px;color:#b91c1c;margin-top:10px;min-height:14px"></div>' +
      '</div>';
    document.body.appendChild(fondo);
    var cerrar = function () { try { fondo.remove(); } catch (e) {} };
    document.getElementById('ghSesNo').onclick = cerrar;
    document.getElementById('ghSesSi').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Ingresando\u2026';
      var ctl = typeof AbortController === 'function' ? new AbortController() : null;
      var t = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, 8000);
      fetch(SSO, { method: 'POST', signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + r.token }, body: JSON.stringify({ accion: 'emitir', nombre: r.nombre || '' }) })
        .then(function (x) { return x.json(); })
        .then(function (j) {
          clearTimeout(t);
          if (!j || !j.success || !j.pase) throw new Error('sin pase');
          location.hash = 'sso2=' + j.pase;
          location.reload();
        })
        .catch(function () {
          clearTimeout(t);
          document.getElementById('ghSesMsg').textContent = 'No se pudo continuar la sesi\u00f3n. Ingresa con tu usuario y clave.';
          setTimeout(cerrar, 2500);
        });
    };
  }

  function preguntar() {
    var mod = modulo();
    if (!mod || !enIngreso(mod)) return;
    if (/[#&]sso2?=/.test(location.hash || '')) return;
    try { if (sessionStorage.getItem('gh_ses_ofrecida')) return; sessionStorage.setItem('gh_ses_ofrecida', String(Date.now())); } catch (e) { return; }
    var id = Math.random().toString(36).slice(2) + Date.now(), resp = [];
    var oir = function (e) {
      var m = e && e.data;
      if (m && m.t === 'da' && m.id === id && valida(m.token) && String(valida(m.token).usuario).toLowerCase().trim() === m.usuario) resp.push(m);
    };
    ch.addEventListener('message', oir);
    try { ch.postMessage({ t: 'pide', id: id }); } catch (e) { return; }
    setTimeout(function () {
      ch.removeEventListener('message', oir);
      var us = {}; resp.forEach(function (m) { us[m.usuario] = m; });
      var ks = Object.keys(us);
      if (ks.length !== 1) return;                       /* nadie, o dos usuarios distintos: no se ofrece nada */
      if (!enIngreso(mod)) return;                       /* ya entro por otro camino mientras tanto */
      cuadro(us[ks[0]], mod);
    }, 900);
  }
  function arrancar() { setTimeout(preguntar, 1500); }   /* deja que el modulo recupere su propia sesion primero */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
