/* ═══════════════════════════════════════════════════════════════════════════
   login-avatar.js — _LOGIN_AVATAR_V1 (06-dic-2026, maqueta V4 aprobada por Joel)
   Formulario de ingreso del Sistema RR.LL.:
   · Al entrar con exito, este equipo recuerda SOLO el usuario, el primer nombre y el sexo marcado en Gestion de usuarios
     (localStorage rl_login_recuerdo). Sin sexo marcado no se recuerda nada.
   · La proxima vez, al escribir ese usuario, aparece "Hola de nuevo, <nombre>" con su avatar ilustrado (avatar-rl.js).
   · Si escribe otro usuario vuelve el formulario normal: no se pide ni se muestra nada de nadie antes de la contraseña.
   · "Olvidar este equipo" borra lo recordado.
   · En la pantalla de eleccion de sistema (despues de la clave) tambien sale el avatar y "Bienvenida" si es mujer.
   Apagar: localStorage.rl_avatar = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._LOGIN_AVATAR_V1) return; window._LOGIN_AVATAR_V1 = true;
  var CLAVE = 'rl_login_recuerdo';
  function apagado() { try { return localStorage.getItem('rl_avatar') === 'off'; } catch (e) { return false; } }
  function norm(s) { s = String(s || '').trim().toUpperCase(); return s === 'F' || s === 'M' ? s : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function primerNombre(n, u) {
    var p = String(n || '').trim().split(/\s+/)[0] || String(u || '');
    return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : '';
  }
  function leer() { try { var r = JSON.parse(localStorage.getItem(CLAVE) || 'null'); return r && r.u && norm(r.s) ? r : null; } catch (e) { return null; } }
  window.rlLoginRecordar = function (user) {
    try {
      if (!user || !user.usuario) return;
      var s = norm(user.sexo);
      if (!s) { localStorage.removeItem(CLAVE); return; }
      localStorage.setItem(CLAVE, JSON.stringify({ u: String(user.usuario).trim().toLowerCase(), n: primerNombre(user.nombre, user.usuario), s: s, j: user.avatar_jefe ? 1 : 0 }));   /* _AVATAR_JEFE_V1 */
    } catch (e) {}
  };
  if (apagado()) return;

  var css = document.createElement('style');
  css.textContent = '#gxHola{display:none;flex-direction:column;align-items:center;gap:6px;margin:0 0 10px;text-align:center}' +
    '#gxHola.on{display:flex}#gxHola .av{width:76px;height:76px;filter:drop-shadow(0 6px 14px rgba(0,0,0,.25))}' +
    '#gxHola b{font-size:17px;color:#fff;letter-spacing:.2px}#gxHola .olv{background:none;border:0;color:#9FB3D1;font-size:11.5px;cursor:pointer;text-decoration:underline;font-family:inherit;padding:2px}' +
    'body.lc #gxHola b{color:#0F172A}body.lc #gxHola .olv{color:#475569}' +
    '#mxAvatar{display:flex;justify-content:center;margin:0 0 8px}#mxAvatar .av{width:64px;height:64px}';
  document.head.appendChild(css);

  var saludoOrig = null;
  function pintarForm() {
    var inp = document.getElementById('usuario'), panel = document.querySelector('.gx-panel'), sal = document.getElementById('gxSaludo');
    if (!inp || !panel || !window.rlAvatar) return false;
    var box = document.getElementById('gxHola');
    if (!box) {
      box = document.createElement('div'); box.id = 'gxHola'; box.setAttribute('aria-live', 'polite');
      var ref = sal || panel.firstChild; panel.insertBefore(box, ref);
    }
    var r = leer(), v = String(inp.value || '').trim().toLowerCase();
    if (r && v && v === r.u) {
      if (box.getAttribute('data-u') !== r.u + (r.j ? ':j' : '')) {
        box.innerHTML = '<div class="av" aria-hidden="true">' + window.rlAvatar.svg(r.s, 0, false, !!r.j) + '</div><b>Hola de nuevo, ' + esc(r.n) + '</b>' +
          '<button type="button" class="olv" id="gxOlvidar">\u00bfNo eres ' + esc(r.n) + '? Olvidar este equipo</button>';
        box.setAttribute('data-u', r.u + (r.j ? ':j' : ''));
        var b = document.getElementById('gxOlvidar');
        if (b) b.onclick = function () { try { localStorage.removeItem(CLAVE); } catch (e) {} inp.value = ''; ocultar(); inp.focus(); };
      }
      box.className = 'on';
    } else ocultar();
    return true;
  }
  function ocultar() {
    var box = document.getElementById('gxHola'), sal = document.getElementById('gxSaludo');
    if (box) { box.className = ''; box.removeAttribute('data-u'); }
    if (sal && saludoOrig !== null) { sal.textContent = saludoOrig; saludoOrig = null; }
  }
  function enganchar() {
    var inp = document.getElementById('usuario');
    if (!inp) return false;
    /* _LOGIN_AVATAR_V2 (06-dic-2026, pedido de Joel: "primero sale el login antiguo y despues el nuevo"): el saludo salia recien
       cuando el navegador autocompletaba el usuario (hasta 1,6 s despues) y el formulario "saltaba". Ahora, si este equipo
       recuerda a alguien y la casilla esta vacia, se pone su usuario desde el inicio y el saludo ya esta al mostrarse la pagina.
       "Olvidar este equipo" o escribir otro usuario lo quitan como siempre. */
    try { if (!String(inp.value || '').trim()) { var r0 = leer(); if (r0) inp.value = r0.u; } } catch (e) {}
    inp.addEventListener('input', pintarForm); inp.addEventListener('change', pintarForm); inp.addEventListener('blur', pintarForm);
    pintarForm(); setTimeout(pintarForm, 700); setTimeout(pintarForm, 1600);   /* autocompletado del navegador */
    return true;
  }
  /* pantalla de eleccion de sistema (despues de la clave) */
  function pintarModulos() {
    var pm = document.getElementById('pmNombre'), sal = document.getElementById('mxSaludo');
    if (!pm || !sal || !window.rlAvatar || !String(pm.textContent || '').trim()) return;
    var u = null; try { u = JSON.parse(sessionStorage.getItem('user') || 'null'); } catch (e) {}
    var s = norm(u && u.sexo); if (!s) return;
    if (!document.getElementById('mxAvatar')) {
      var d = document.createElement('div'); d.id = 'mxAvatar'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<div class="av">' + window.rlAvatar.svg(s, 0, false, !!(u && u.avatar_jefe)) + '</div>';
      sal.parentNode.insertBefore(d, sal);
    }
    if (s === 'F' && /^Bienvenido$/i.test(String(sal.textContent || '').trim())) sal.textContent = 'Bienvenida';
  }
  var n = 0, t = enganchar() ? null : setInterval(function () { if (enganchar() || ++n > 40) clearInterval(t); }, 250);   /* _LOGIN_AVATAR_V2: al instante (antes esperaba 250 ms) */
  setInterval(pintarModulos, 800);
})();
