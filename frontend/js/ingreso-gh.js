/* ═══════════════════════════════════════════════════════════════════════════
   ingreso-gh.js — _INGRESO_GH_V1 (02-dic-2026, pedido de Joel)
   Al ingresar a Bienestar Social, Evaluaciones ETI o Capacitaciones ETI:
   1) COMPROMISO: si el usuario aun no acepto el "Compromiso de confidencialidad y uso" vigente (el MISMO texto y la MISMA
      constancia del Sistema RR.LL., version 2.0, que ya cubre los tres sistemas), se muestra antes de continuar. La aceptacion
      se guarda en el servidor (compromiso/aceptar, el usuario sale del token). Si el servidor no responde, no se bloquea.
   2) SALUDO: una vez por ingreso (por sesion), tarjeta "Le damos la bienvenida a la sede Piura / Olmos" (o "a las sedes Piura
      y Olmos", o la sede elegida por quien tiene alcance general) con el nombre del sistema y un recordatorio de confidencialidad.
   Solo presentacion y la constancia del compromiso: no cambia permisos, datos ni el filtro por sede.
   Espera a que terminen la confirmacion de identidad y la eleccion de sede.
   Apagar en un navegador: localStorage.gh_ingreso = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._INGRESO_GH_V1) return; window._INGRESO_GH_V1 = true;
  try { if (localStorage.getItem('gh_ingreso') === 'off') return; } catch (e) {}

  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/';
  var REG = '?forceFunctionRegion=sa-east-1';
  var VERSION = '2.0', FECHA_TEXTO = '01-nov-2026';
  var LOGO = 'https://sistemarrll.com/sistema-rl-verfrut/frontend/img/unifrutti-logo.png';
  var NOMBRES = { bs: 'Bienestar Social', eval: 'Evaluaciones ETI', cap: 'Capacitaciones ETI' };
  var OTROS_AVISOS = ['_bsIdentOv', 'bsSedePregOv', 'ghSedeOv', 'segOv', 'boOv'];

  /* mismo texto del Sistema RR.LL. (frontend/js/seguridad-ui.js, _COMPROMISO_V2) */
  var PUNTOS = [
    ['1. Datos personales.', 'El Sistema de Relaciones Laborales y sus sistemas integrados (ETI Capacitaciones, Evaluaciones ETI y Bienestar Social), creados y administrados por la Coordinación de Relaciones Laborales de Unifrutti Perú, contienen datos personales de trabajadores de RAPEL S.A.C., VERFRUT S.A.C. y OLMOS (sedes Piura y Olmos: DNI, nombre, celular, cargo, fundo) y datos sensibles (salud: descansos médicos y licencias; situación familiar; procesos disciplinarios), protegidos por la Ley N.° 29733 de Protección de Datos Personales y su Reglamento.'],
    ['2. Uso exclusivo.', 'Usaré los sistemas únicamente para las funciones de mi cargo. No copiaré, fotografiaré, exportaré ni compartiré información con personas no autorizadas, ni por WhatsApp, correo personal u otros medios.'],
    ['3. Cuenta personal.', 'Mi usuario y contraseña son personales e intransferibles y valen para los tres sistemas. No los prestaré ni los dejaré escritos. Cerraré sesión al terminar y avisaré de inmediato a Coordinación RR.LL. si sospecho un uso indebido.'],
    ['4. Trazabilidad.', 'Entiendo que los sistemas registran quién consulta, registra, modifica y exporta cada dato, y que esa información puede ser revisada por la empresa.'],
    ['5. Vigencia.', 'Este compromiso rige mientras tenga acceso a cualquiera de los sistemas y después de cesar en mis funciones, respecto de la información conocida.']
  ];
  var PIE = 'Versión ' + VERSION + ' · ' + FECHA_TEXTO + ' · Sistema RR.LL. · ETI · Evaluaciones · Bienestar · Elaborado por Joel A. Timoteo Gonza, creador y administrador del sistema · Coordinación de Relaciones Laborales · Unifrutti Perú.';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function leer(k, ses) { try { return JSON.parse((ses ? sessionStorage : localStorage).getItem(k) || 'null'); } catch (e) { return null; } }
  function ses(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }

  var ruta = String(location.pathname || '').toLowerCase();
  function sistema() {
    if (/bienestar-social/.test(ruta) || $('proWelcome')) return 'bs';
    if (/eti-evaluacion|evaluacion/.test(ruta)) return 'eval';
    if (/sistema-eti|\/eti\/capacitaciones/.test(ruta)) return 'cap';   /* _ETI_UNIDO_V1 */
    if ($('appPage')) return 'cap';
    if ($('eti-side') || $('slogin')) return 'eval';
    return '';
  }
  function sesionBS() { return leer('bienestarSocialAuth') || null; }
  function conSesion(s) {
    if (s === 'bs') { var a = sesionBS(); return !!(a && (a.usuario || a.nombre)); }
    if (s === 'eval') return !!(document.body && document.body.classList.contains('shell-on'));
    if (s === 'cap') { var p = $('appPage'); return !!(p && p.style.display !== 'none' && getComputedStyle(p).display !== 'none'); }
    return false;
  }
  function tokenDe(s) {
    if (s === 'bs') { var t = ses('rl_token'); if (t) return t; var a = sesionBS(); return (a && a.rl_token) || ''; }
    if (s === 'eval') return ses('eti_token');
    if (s === 'cap') return ses('eti_rl_token');
    return '';
  }
  function nombreDe(s) {
    var n = '';
    if (s === 'bs') { var a = sesionBS(); n = (a && (a.nombre || a.usuario)) || ''; }
    if (s === 'eval') { var e = leer('eti_session', true); n = (e && (e.nom || e.user)) || ''; }
    if (s === 'cap') { var b = $('userBadge'); n = b ? String(b.textContent || '').trim() : ''; if (n === '–' || n === '-') n = ''; }
    var p = String(n).trim().split(/\s+/)[0] || '';
    return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : '';
  }
  function nombreCompleto(s) {
    if (s === 'bs') { var a = sesionBS(); return (a && (a.nombre || '')) || ''; }
    if (s === 'eval') { var e = leer('eti_session', true); return (e && e.nom) || ''; }
    if (s === 'cap') { var b = $('userBadge'); var n = b ? String(b.textContent || '').trim() : ''; return n === '–' ? '' : n; }
    return '';
  }
  function vistaElegida(s) {
    var v = '';
    if (s === 'bs') v = ses('bs_sede_vista');
    else { var x = leer('eti_sede_vista', true); v = (x && x.v) || ''; }
    v = String(v || '').toUpperCase();
    return (v === 'PIURA' || v === 'OLMOS') ? v : '';
  }
  function textoSede(sede, s) {
    if (sede === 'PIURA') return 'a la sede Piura';
    if (sede === 'OLMOS') return 'a la sede Olmos';
    if (sede === 'TODO') { var v = vistaElegida(s); return v === 'OLMOS' ? 'a la sede Olmos' : v === 'PIURA' ? 'a la sede Piura' : 'a las sedes Piura y Olmos'; }
    return '';
  }
  function ocupado() { for (var i = 0; i < OTROS_AVISOS.length; i++) if ($(OTROS_AVISOS[i])) return true; return !!$('ghiOv'); }
  function navegador() {
    var ua = navigator.userAgent || '', b = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
    var so = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
    return b + (so ? ' / ' + so : '');
  }
  function post(ruta, cuerpo, tk, ms) {
    var ctl = window.AbortController ? new AbortController() : null;
    var reloj = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, ms || 12000);
    var h = { 'Content-Type': 'application/json' }; if (tk) h.Authorization = 'Bearer ' + tk;
    return fetch(API + ruta + REG, { method: 'POST', headers: h, body: JSON.stringify(cuerpo || {}), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(reloj); return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j._status = r.status; return j; }); },
            function (e) { clearTimeout(reloj); throw e; });
  }

  var CSS = '' +
    '#ghiOv{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(8,20,48,.62);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);font-family:Inter,Barlow,"Segoe UI",system-ui,sans-serif;color:#0f172a;animation:ghiF .2s}' +
    '@keyframes ghiF{from{opacity:0}to{opacity:1}}@keyframes ghiIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}' +
    '#ghiOv .md{background:#fff;border-radius:16px;width:min(560px,100%);max-height:94vh;display:flex;flex-direction:column;box-shadow:0 30px 80px rgba(2,6,23,.45);overflow:hidden;animation:ghiIn .3s}' +
    '#ghiOv .hd{display:flex;gap:12px;align-items:center;padding:16px 20px;background:#0E2A5C;color:#fff}' +
    '#ghiOv .hd .ic{width:42px;height:42px;border-radius:10px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:21px;flex:none}' +
    '#ghiOv .hd b{display:block;font-size:15.5px;line-height:1.3}#ghiOv .hd small{display:block;font-size:12px;opacity:.8;margin-top:2px}' +
    '#ghiOv .bd{padding:14px 20px;overflow:auto}#ghiOv .txt{font-size:13px;line-height:1.55;color:#1e293b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 14px;max-height:38vh;overflow:auto}' +
    '#ghiOv .txt p{margin:0 0 8px}#ghiOv .txt i{display:block;font-size:11px;color:#64748b;margin-top:6px}' +
    '#ghiOv .chk{display:flex;gap:9px;align-items:flex-start;margin-top:10px;font-size:13px;line-height:1.4;cursor:pointer}#ghiOv .chk input{width:18px;height:18px;margin-top:1px;flex:none;accent-color:#16a34a}' +
    '#ghiOv .firma{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px;font-size:12px;color:#334155}#ghiOv .firma span{display:block;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#64748b}' +
    '#ghiOv .ft{padding:12px 20px 16px;border-top:1px solid #e2e8f0;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end}' +
    '#ghiOv .ft small{flex:1 1 100%;font-size:11.5px;color:#64748b;line-height:1.45}' +
    '#ghiOv button{border:0;border-radius:10px;min-height:42px;padding:0 18px;font:700 13px Inter,Barlow,"Segoe UI",sans-serif;cursor:pointer}' +
    '#ghiOv .no{background:#e2e8f0;color:#334155}#ghiOv .si{background:#16a34a;color:#fff}#ghiOv .si:disabled{opacity:.45;cursor:not-allowed}' +
    '#ghiOv .err{flex:1 1 100%;color:#b91c1c;font-size:12px;min-height:0}' +
    /* saludo */
    '#ghiOv.sal{background:rgba(8,20,48,.55)}' +
    '#ghiOv .sl{position:relative;width:min(440px,100%);background:linear-gradient(160deg,#0E2A5C,#0a1f45);color:#fff;border-radius:22px;padding:28px 28px 22px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.45);overflow:hidden;animation:ghiIn .35s}' +
    '#ghiOv .sl:before{content:"";position:absolute;width:260px;height:260px;border-radius:50%;background:#E4032D;filter:blur(70px);opacity:.28;right:-90px;top:-110px}' +
    '#ghiOv .sl .lg{position:relative;width:64px;height:64px;margin:0 auto 12px;border-radius:16px;background:#fff url(' + LOGO + ') center/46px auto no-repeat;box-shadow:0 8px 22px rgba(0,0,0,.3)}' +
    '#ghiOv .sl .hl{position:relative;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#a9bbdd;font-weight:700}' +
    '#ghiOv .sl h2{position:relative;margin:4px 0 2px;font:800 28px/1.15 Barlow,Inter,sans-serif;letter-spacing:.2px}' +
    '#ghiOv .sl .bv{position:relative;font-size:15px;color:#e5edfb;margin:6px 0 12px}#ghiOv .sl .bv b{color:#fff}' +
    '#ghiOv .sl .ch{position:relative;display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-bottom:14px}' +
    '#ghiOv .sl .ch span{font-size:11.5px;font-weight:700;border-radius:999px;padding:5px 11px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:#dbe4f5}' +
    '#ghiOv .sl .ch span.ol{background:rgba(251,146,60,.18);border-color:rgba(251,146,60,.5);color:#fed7aa}' +
    '#ghiOv .sl .cf{position:relative;font-size:12px;line-height:1.5;color:#c7d3ea;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:9px 12px;text-align:left}' +
    '#ghiOv .sl .br{position:relative;height:4px;border-radius:999px;background:rgba(255,255,255,.12);margin:16px 0 12px;overflow:hidden}#ghiOv .sl .br i{display:block;height:100%;width:0;background:linear-gradient(90deg,#E4032D,#3b82f6);animation:ghiBar 6s linear forwards}' +
    '@keyframes ghiBar{to{width:100%}}' +
    '#ghiOv .sl button{position:relative;background:#fff;color:#0E2A5C;min-width:160px}' +
    '@media(max-width:480px){#ghiOv .firma{grid-template-columns:1fr}#ghiOv .sl{padding:24px 18px 18px}#ghiOv .sl h2{font-size:24px}#ghiOv .ft button{flex:1}}';
  function css() { if ($('ghiCss')) return; var st = document.createElement('style'); st.id = 'ghiCss'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st); }

  function textoHtml() {
    return PUNTOS.map(function (p) { return '<p><b>' + esc(p[0]) + '</b> ' + esc(p[1]) + '</p>'; }).join('') + '<i>' + esc(PIE) + '</i>';
  }
  function fechaHora() { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  function salir(s) {
    try {
      if (s === 'bs') {
        try { localStorage.removeItem('bienestarSocialAuth'); sessionStorage.setItem('bs_salio', '1'); } catch (e) {}
        location.href = 'index.html'; return;
      }
      if (s === 'eval') { if (typeof window.doLogout === 'function') { window.doLogout(); return; } try { sessionStorage.removeItem('eti_session'); sessionStorage.removeItem('eti_token'); } catch (e) {} location.reload(); return; }
      if (s === 'cap') { var b = $('btnLogout'); if (b) { b.click(); return; } try { sessionStorage.removeItem('eti_rl_token'); } catch (e) {} location.reload(); return; }
    } catch (e) { try { location.reload(); } catch (e2) {} }
  }

  function mostrarCompromiso(s, ctx, alAceptar) {
    if ($('ghiOv')) return;
    css();
    var ov = document.createElement('div'); ov.id = 'ghiOv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'ghiT');
    ov.innerHTML = '<div class="md"><div class="hd"><div class="ic">🔐</div><div><b id="ghiT">Compromiso de confidencialidad y uso de los sistemas de Relaciones Laborales</b>' +
      '<small>' + esc(NOMBRES[s] || '') + ' · Antes de continuar, lea y acepte. Es el mismo compromiso del Sistema RR.LL.: se acepta una sola vez.</small></div></div>' +
      '<div class="bd"><div class="txt">' + textoHtml() + '</div>' +
      '<label class="chk"><input type="checkbox" id="ghiC1"><span>He leído y <b>acepto</b> el compromiso de confidencialidad y uso del sistema.</span></label>' +
      '<label class="chk"><input type="checkbox" id="ghiC2"><span>Entiendo que mis acciones en el sistema quedan registradas con mi usuario, fecha y hora.</span></label>' +
      '<div class="firma"><div><span>Usuario</span>' + esc(ctx.usuario || '') + (ctx.nombre ? ' · ' + esc(ctx.nombre) : '') + '</div><div><span>Fecha y hora</span>' + esc(fechaHora()) + ' · ' + esc(navegador()) + '</div></div></div>' +
      '<div class="ft"><small>Al pulsar "Acepto y continuar" se guarda su aceptación (usuario, versión del texto, fecha, hora y equipo) como constancia. Si no acepta, se cerrará su sesión; consulte con Coordinación RR.LL.</small>' +
      '<div class="err" id="ghiErr"></div><button type="button" class="no" id="ghiNo">No acepto</button><button type="button" class="si" id="ghiSi" disabled>✓ Acepto y continuar</button></div></div>';
    document.body.appendChild(ov);
    var c1 = $('ghiC1'), c2 = $('ghiC2'), si = $('ghiSi'), no = $('ghiNo'), err = $('ghiErr'), paso = 0;
    function habil() { si.disabled = !(c1.checked && c2.checked); }
    c1.onchange = habil; c2.onchange = habil;
    no.onclick = function () {
      if (paso === 0) { paso = 1; err.textContent = 'Sin aceptar el compromiso no puede usar el sistema. Si pulsa otra vez "No acepto", se cerrará su sesión.'; no.textContent = 'No acepto, cerrar sesión'; return; }
      try { ov.remove(); } catch (e) {} salir(s);
    };
    si.onclick = function () {
      si.disabled = true; si.textContent = 'Guardando…'; err.textContent = '';
      post('compromiso/aceptar', { version: ctx.version || VERSION, nombre: nombreCompleto(s), navegador: navegador() }, ctx.token, 15000).then(function (j) {
        if (j && j.success) { cerrar(); return; }
        if (j && j._status === 401) { err.textContent = 'Su sesión no es válida. Cierre sesión y vuelva a ingresar.'; si.textContent = '✓ Acepto y continuar'; habil(); return; }
        err.textContent = (j && j.error) || 'No se pudo guardar. Intente de nuevo.'; si.textContent = '✓ Acepto y continuar'; habil();
      }).catch(function () { err.textContent = 'No hay conexión con el servidor. Intente de nuevo en un momento.'; si.textContent = '✓ Acepto y continuar'; habil(); });
    };
    function cerrar() { try { ov.remove(); } catch (e) {} alAceptar(); }
  }

  function mostrarSaludo(s, ctx) {
    if ($('ghiOv')) return;
    css();
    var h = new Date().getHours(), mom = h < 12 ? 'Buenos días' : (h < 19 ? 'Buenas tardes' : 'Buenas noches');
    var nom = nombreDe(s), sede = textoSede(ctx.sede, s);
    var chip = ctx.sede === 'OLMOS' || (ctx.sede === 'TODO' && vistaElegida(s) === 'OLMOS') ? 'ol' : '';
    var chipT = ctx.sede === 'PIURA' ? 'Sede Piura' : ctx.sede === 'OLMOS' ? 'Sede Olmos' : ctx.sede === 'TODO' ? (vistaElegida(s) === 'OLMOS' ? 'Sede Olmos' : vistaElegida(s) === 'PIURA' ? 'Sede Piura' : 'Piura y Olmos') : '';
    var ov = document.createElement('div'); ov.id = 'ghiOv'; ov.className = 'sal'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'ghiSalT');
    ov.innerHTML = '<div class="sl"><div class="lg" role="img" aria-label="Unifrutti"></div>' +
      '<div class="hl">' + esc(mom) + '</div>' +
      '<h2 id="ghiSalT">' + (nom ? esc(nom) + ' 👋' : '👋') + '</h2>' +
      '<div class="bv">Le damos la bienvenida' + (sede ? ' <b>' + esc(sede) + '</b>' : '') + '</div>' +
      '<div class="ch"><span>' + esc(NOMBRES[s] || '') + '</span>' + (chipT ? '<span class="' + chip + '">' + esc(chipT) + '</span>' : '') + '<span>Unifrutti Perú</span></div>' +
      '<div class="cf">🔐 La información de este sistema es <b>confidencial</b> (Ley N.° 29733). Úsela solo para las funciones de su cargo; cada consulta y registro queda a su nombre.</div>' +
      '<div class="br"><i></i></div><button type="button" id="ghiOk">Ingresar</button></div>';
    document.body.appendChild(ov);
    var t = setTimeout(cerrar, 6000);
    function cerrar() { clearTimeout(t); if (!ov.parentNode) return; ov.style.transition = 'opacity .25s'; ov.style.opacity = '0'; setTimeout(function () { try { ov.remove(); } catch (e) {} }, 260); }
    $('ghiOk').onclick = cerrar;
    ov.addEventListener('click', function (e) { if (e.target === ov) cerrar(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape' || e.key === 'Enter') { document.removeEventListener('keydown', k); cerrar(); } });
  }

  /* ── flujo: una vez por ingreso (por token de sesion) ── */
  var enCurso = false, listoDesde = 0, reintentoComp = 0;
  function clave(s) { return 'gh_ingreso_' + s; }
  function marca(tk) { return tk ? tk.slice(-24) : ''; }
  function revisar() {
    var s = sistema(); if (!s || enCurso) return;
    if (!conSesion(s)) { listoDesde = 0; return; }
    var tk = tokenDe(s); if (!tk) return;
    if (ses(clave(s)) === marca(tk)) return;
    if (ocupado()) { listoDesde = 0; return; }
    if (!listoDesde) { listoDesde = Date.now(); return; }
    if (Date.now() - listoDesde < 1500) return;   /* deja salir primero la identidad y la eleccion de sede */
    enCurso = true;
    var ctx = { token: tk, usuario: '', nombre: nombreCompleto(s), sede: '', version: VERSION };
    var pSede = post('auth/sso', { accion: 'sesion', token: tk }, '', 8000).then(function (j) {
      if (j && j.success && j.user) { ctx.sede = String(j.user.sede || '').toUpperCase(); ctx.usuario = String(j.user.usuario || ''); }
    }).catch(function () {});
    var pComp = Date.now() < reintentoComp ? Promise.resolve(null) : post('compromiso/estado', {}, tk, 10000).catch(function () { return null; });
    Promise.all([pSede, pComp]).then(function (r) {
      var c = r[1];
      if (!ctx.usuario) { var a = sesionBS(); ctx.usuario = s === 'bs' && a ? String(a.usuario || '') : ''; }
      function saludo() {
        try { sessionStorage.setItem(clave(s), marca(tk)); } catch (e) {}
        enCurso = false;
        if (ocupado()) return;
        mostrarSaludo(s, ctx);
      }
      if (c && c.success && c.aceptado === false) {
        if (c.version) ctx.version = String(c.version);
        enCurso = false;   /* mientras el compromiso esta abierto, ocupado() evita repetir */
        mostrarCompromiso(s, ctx, function () { enCurso = true; saludo(); });
        return;
      }
      if (!c || !c.success) { reintentoComp = Date.now() + 90000; try { console.warn('[_INGRESO_GH_V1] no se pudo consultar el compromiso (' + ((c && c._status) || 'sin respuesta') + '); no se bloquea'); } catch (e) {} }
      saludo();
    });
  }
  function iniciar() {
    setInterval(revisar, 500);
    try { console.log('[_INGRESO_GH_V1] listo (' + sistema() + ')'); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
