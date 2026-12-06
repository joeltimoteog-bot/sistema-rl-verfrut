/* ═══════════════════════════════════════════════════════════════════════════
   96-reasignar-aviso-v1.js — _REASIGNAR_QUEJAS_V1 (06-dic-2026, decision de Joel)
   Al entrar al panel, Dora (jefatura de Bienestar con el modulo Seguimiento del equipo) y Joel ven un aviso si hay
   quejas pendientes sin cerrar registradas por cuentas DADAS DE BAJA: "Reasignar ahora" abre Seguimiento del equipo
   en el paso de reasignar; "Recordarme mañana" lo oculta hasta el dia siguiente (el correo de las 7:30 lo sigue diciendo).
   Quien puede verlo lo decide el servidor (mod/equipo -> equipoAvisoReasignar). Solo se consulta si el boton del
   modulo esta visible para el usuario (asi nadie mas recibe un "sin acceso").
   Apagar: localStorage.rl_reasig_aviso = 'off'
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._REASIG_AVISO_V1) return; window._REASIG_AVISO_V1 = true;
  try { if (localStorage.getItem('rl_reasig_aviso') === 'off') return; } catch (e) {}
  var URL_API = 'https://rl-fn-verfrut.azurewebsites.net/api/mod/equipo/equipoAvisoReasignar';
  function hoy() { return new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10); }
  function usr() { try { return (typeof USER !== 'undefined' && USER && USER.usuario) ? String(USER.usuario).toLowerCase().trim() : ''; } catch (e) { return ''; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var n = 0, hecho = false;
  function intentar() {
    if (hecho) return true;
    var u = usr(); if (!u) return false;
    var b = document.getElementById('navEquipo');
    if (!b) return ++n > 40;
    var visible = b.style.display !== 'none' && b.offsetParent !== null;
    if (!visible) return ++n > 40;   /* el menu aplica las casillas unos segundos despues del ingreso */
    hecho = true;
    try { if (localStorage.getItem('rl_reasig_posp_' + u) === hoy()) return true; } catch (e) {}
    fetch(URL_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.success && d.mostrar && d.total > 0) mostrar(d, u); })
      .catch(function () {});
    return true;
  }
  function mostrar(d, u) {
    if (document.getElementById('rlReasigAviso')) return;
    var main = document.querySelector('.main'); if (!main) return;
    var cu = (d.cuentas || []).map(function (c) { return esc(c.nombre) + ' (' + c.total + ')'; }).join(', ');
    var el = document.createElement('div');
    el.id = 'rlReasigAviso'; el.setAttribute('role', 'alert');
    el.style.cssText = 'margin:12px 16px 0;background:#FFF7ED;border:1px solid #FDBA74;border-radius:14px;padding:14px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:12px;font-family:inherit;color:#7C2D12';
    el.innerHTML = '<span aria-hidden="true" style="width:42px;height:42px;border-radius:12px;background:#FFEDD5;color:#C2410C;display:flex;align-items:center;justify-content:center;flex:0 0 auto"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 11h-6"></path><path d="M19 8l3 3-3 3"></path></svg></span>' +
      '<div style="flex:1 1 320px;display:flex;flex-direction:column;gap:3px"><b style="font-size:14px;color:#9A3412">' + esc(d.nombre || '') + (d.nombre ? ', hay ' : 'Hay ') + d.total + ' queja' + (d.total === 1 ? '' : 's') + ' pendiente' + (d.total === 1 ? '' : 's') + ' sin cerrar que deben reasignarse</b>' +
      '<span style="font-size:13px">Las registr\u00f3 una cuenta dada de baja' + (cu ? ' (' + cu + ')' : '') + ', as\u00ed que nadie las est\u00e1 atendiendo. As\u00edgnalas a una persona activa de tu equipo.</span></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" id="rlReasigIr" style="border:0;background:#C2410C;color:#fff;border-radius:10px;padding:10px 16px;font-weight:700;font-size:13px;cursor:pointer;min-height:42px;font-family:inherit">Reasignar ahora</button>' +
      '<button type="button" id="rlReasigPosp" style="border:1px solid #FDBA74;background:#fff;color:#9A3412;border-radius:10px;padding:10px 14px;font-weight:700;font-size:13px;cursor:pointer;min-height:42px;font-family:inherit">Recordarme ma\u00f1ana</button></div>';
    main.insertBefore(el, main.firstChild);
    document.getElementById('rlReasigIr').onclick = function () { location.href = 'seguimiento-equipo.html#reasignar'; };
    document.getElementById('rlReasigPosp').onclick = function () { try { localStorage.setItem('rl_reasig_posp_' + u, hoy()); } catch (e) {} el.remove(); };
  }
  var t = setInterval(function () { if (intentar()) clearInterval(t); }, 1000);
})();
