/* ═══════════════════════════════════════════════════════════════════════════
   95-avatar-v1.js — _SEXO_AVATAR_V1 (06-dic-2026, pedido de Joel)
   Avatar del usuario en la cabecera del panel: 👩 si en Gestion de usuarios esta marcado Femenino,
   👨 si Masculino. Sin marcar: queda la inicial como hoy. Solo presentacion.
   El sexo llega con el inicio de sesion (auth-login devuelve user.sexo); quien ya estaba dentro lo ve al volver a ingresar.
   Apagar: localStorage.rl_avatar = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._SEXO_AVATAR_V1) return; window._SEXO_AVATAR_V1 = true;
  try { if (localStorage.getItem('rl_avatar') === 'off') return; } catch (e) {}
  var n = 0;
  function sexo() {
    try { var u = (typeof USER !== 'undefined' && USER) ? USER : JSON.parse(sessionStorage.getItem('user') || 'null'); var s = String((u && u.sexo) || '').toUpperCase(); return s === 'F' || s === 'M' ? s : ''; } catch (e) { return ''; }
  }
  function poner() {
    var s = sexo(), av = document.getElementById('av');
    if (!av) return false;
    if (!s) return true;
    var em = s === 'F' ? '👩' : '👨';
    if (av.textContent !== em) { av.textContent = em; av.style.fontSize = '20px'; av.style.lineHeight = '1'; av.setAttribute('aria-label', s === 'F' ? 'Avatar femenino' : 'Avatar masculino'); }
    var w = document.getElementById('wN');
    if (w && s === 'F' && /^BIENVENIDO,/.test(w.textContent)) w.textContent = w.textContent.replace(/^BIENVENIDO,/, 'BIENVENIDA,');
    return true;
  }
  var t = setInterval(function () { if ((poner() && ++n > 8) || ++n > 80) clearInterval(t); }, 500);
})();
