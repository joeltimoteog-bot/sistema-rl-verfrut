/* ═══════════════════════════════════════════════════════════════════════════
   avatar-rl.js — _AVATAR_RL_V2 (06-dic-2026, Joel eligio el estilo A "Ilustrado")
   Avatar del usuario segun el campo Sexo de Gestion de usuarios (F / M). Sin sexo marcado no cambia nada
   (queda la inicial de siempre). Un solo archivo para los tres sistemas:
   · Sistema RR.LL.: ingreso (index.html), cabecera del panel (95-avatar) y Seguimiento del equipo -> rlAvatar.svg()
   · Capacitaciones ETI: #sfAvatar y #chipAvatar          (el sexo lo da el servidor: auth/sso accion sesion)
   · Evaluaciones ETI:   #es-av y el saludo "Bienvenido," (idem)
   Solo presentacion: no guarda nada en el servidor.
   Apagar en un navegador: localStorage.rl_avatar = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.rlAvatar) return;
  var apagado = false; try { apagado = localStorage.getItem('rl_avatar') === 'off'; } catch (e) {}
  var seq = 0;
  var LARGO = 'M16.5 31c0-12 7-19.5 15.5-19.5S47.5 19 47.5 31v17c-3.5 2.5-8 2.5-10.5 0H27c-2.5 2.5-7 2.5-10.5 0z';
  function norm(s) { s = String(s || '').trim().toUpperCase(); return s === 'F' || s === 'M' ? s : ''; }
  /* svg(sexo, px, neutro): texto SVG. Sin sexo: '' (o el neutro gris si neutro = true) */
  function svg(sexo, px, neutro) {
    var s = norm(sexo); if (!s && !neutro) return '';
    var F = s === 'F', M = s === 'M', id = 'rlav' + (++seq) + Math.floor(Math.random() * 1e6);
    var bg = F ? '#FCE7F3' : M ? '#DBEAFE' : '#E5E7EB', piel = s ? '#F1C7A2' : '#D6DBE3', piel2 = s ? '#E3B08A' : '#C5CBD5';
    var pelo = F ? '#4A2C1D' : '#2B2420', ropa = F ? '#0F766E' : M ? '#0B3B8C' : '#94A3B8', aro = F ? '#F9A8D4' : M ? '#93C5FD' : '#CBD5E1';
    var top = F ? 'M19.2 27.5c.6-9 6-14.5 12.8-14.5 8 0 13.3 6.2 12.8 14.5-5.5-.8-10.2-3.6-12.6-8-2.2 4.4-7.4 7.4-13 8z'
      : M ? 'M19.6 26.5c0-8.6 5.4-13.8 12.4-13.8s12.4 5.2 12.4 13.8c-2-3.4-5-5.2-8.6-5.2h-7.6c-3.6 0-6.6 1.8-8.6 5.2z' : '';
    var lbl = F ? 'Avatar de mujer' : M ? 'Avatar de var\u00f3n' : 'Avatar';
    var w = px ? String(px) : '100%';
    return '<svg width="' + w + '" height="' + w + '" viewBox="0 0 64 64" role="img" aria-label="' + lbl + '" style="display:block;flex:0 0 auto">' +
      '<defs><clipPath id="' + id + '"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#' + id + ')">' +
      '<rect width="64" height="64" fill="' + bg + '"/>' + (F ? '<path d="' + LARGO + '" fill="' + pelo + '"/>' : '') +
      '<path d="M10 66c0-13 9.5-20 22-20s22 7 22 20z" fill="' + ropa + '"/><path d="M26 47l6 7 6-7z" fill="' + (s ? '#FFFFFF' : '#CBD5E1') + '"/>' +
      '<rect x="27" y="37" width="10" height="11" rx="4" fill="' + piel2 + '"/><circle cx="32" cy="28" r="12.5" fill="' + piel + '"/>' +
      (top ? '<path d="' + top + '" fill="' + pelo + '"/>' : '') +
      (s ? '<circle cx="27.5" cy="29" r="1.4" fill="#2B2B2B"/><circle cx="36.5" cy="29" r="1.4" fill="#2B2B2B"/><path d="M28.5 34c2 1.8 5 1.8 7 0" fill="none" stroke="#9A4B2E" stroke-width="1.4" stroke-linecap="round"/>' : '') +
      '</g><circle cx="32" cy="32" r="31" fill="none" stroke="' + aro + '" stroke-width="2"/></svg>';
  }
  /* pinta el avatar dentro de un circulo/cuadro ya existente (reemplaza la inicial) */
  function pintar(el, sexo) {
    var s = norm(sexo); if (apagado || !el || !s) return false;
    if (el.getAttribute('data-rlav') === s && el.querySelector('svg')) return true;
    el.innerHTML = svg(s);
    el.setAttribute('data-rlav', s);
    el.style.background = 'transparent'; el.style.backgroundImage = 'none'; el.style.borderRadius = '50%'; el.style.overflow = 'hidden'; el.style.padding = '0'; el.style.color = 'inherit';
    return true;
  }
  window.rlAvatar = { svg: function (s, px, n) { return apagado ? '' : svg(s, px, n); }, pintar: pintar, norm: norm, apagado: apagado };
  if (apagado) return;

  /* \u2500\u2500 Capacitaciones ETI y Evaluaciones ETI: el sexo se pide al servidor con la sesion que ya tiene la pagina \u2500\u2500 */
  var esETI = /sistema-eti|evaluacion|eti-evaluacion/i.test(location.pathname) || !!document.getElementById('sfAvatar') || !!document.getElementById('es-av');
  if (!esETI) return;
  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/auth/sso?forceFunctionRegion=sa-east-1';
  var pidiendo = false, sexoETI = null, tokenVisto = '';
  function token() { try { return sessionStorage.getItem('eti_rl_token') || sessionStorage.getItem('eti_token') || ''; } catch (e) { return ''; } }
  function pedirSexo() {
    var tk = token(); if (!tk) return;
    if (tk === tokenVisto) return;
    try { var c = JSON.parse(sessionStorage.getItem('rl_av_sexo') || 'null'); if (c && c.t === tk.slice(-24)) { tokenVisto = tk; sexoETI = c.s; return; } } catch (e) {}
    if (pidiendo) return; pidiendo = true;
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'sesion', token: tk }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { tokenVisto = tk; sexoETI = (j && j.success && j.user) ? norm(j.user.sexo) : ''; try { sessionStorage.setItem('rl_av_sexo', JSON.stringify({ t: tk.slice(-24), s: sexoETI })); } catch (e) {} })
      .catch(function () {}).then(function () { pidiendo = false; });
  }
  function aplicar() {
    pedirSexo();
    if (!sexoETI) return;
    ['sfAvatar', 'chipAvatar', 'es-av'].forEach(function (id) { var el = document.getElementById(id); if (el && el.offsetParent !== null) pintar(el, sexoETI); });
    /* saludo de Evaluaciones ETI: avatar + "Bienvenida," si es mujer */
    ['es-hero-adm', 'es-hero-sup'].forEach(function (id) {
      var h = document.getElementById(id), h2 = h && h.querySelector('h2'); if (!h2) return;
      if (sexoETI === 'F' && h2.firstChild && h2.firstChild.nodeType === 3 && /^Bienvenido,/.test(h2.firstChild.nodeValue)) h2.firstChild.nodeValue = h2.firstChild.nodeValue.replace(/^Bienvenido,/, 'Bienvenida,');
      if (!h2.querySelector('.rlav-hero')) { var sp = document.createElement('span'); sp.className = 'rlav-hero'; sp.setAttribute('aria-hidden', 'true'); sp.style.cssText = 'display:inline-block;width:44px;height:44px;vertical-align:middle;margin-right:10px'; sp.innerHTML = svg(sexoETI); h2.insertBefore(sp, h2.firstChild); }
    });
  }
  setInterval(aplicar, 1500); setTimeout(aplicar, 400);
})();
