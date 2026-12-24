/* ═══════════════════════════════════════════════════════════════════════════
   inventario-eventos.js — _INV_EVENTOS_V1 (12-dic-2026, decisiones de Joel)
   INVENTARIO DE CANASTAS POR EVENTOS
   ---------------------------------------------------------------------------
   · Cada evento (canasta navideña 2026, Día del Trabajo, Día de la Madre…) lleva su cuenta
     aparte: recepciones, armado, entregas y saldo. El saldo de un evento nunca pasa a otro.
   · Recepción por cajas o paquetes: cuántos llegaron × unidades en cada uno = unidades al stock.
   · Armar descuenta de cada producto lo que lleva la canasta; el descuento queda guardado.
   · Entrega del día: solo el conteo (lista, tickets, donaciones). El saldo pasa al día siguiente.
   · El saldo que queda al final se justifica y recién entonces el evento se cierra.
   · Configuración (eventos y qué lleva la canasta): solo Joel o quien él autorice (casilla inv_config).
   Todo se guarda en Supabase (rutas inve/…; la dirección lleva el nombre antiguo y el enrutador la
   lleva a Supabase). Lo registrado antes queda en las pestañas "Evento anterior", solo de consulta.
   · _INV_SEDE_V1 (12-dic-2026, decisión de Joel): cada evento es de una sede (Piura u Olmos). Cada usuario entra a su
     sede; quien ve las dos elige a cuál entra («¿A qué sede quieres ingresar?») y todo lo que registra va a esa sede.
     La sede la decide el servidor; aquí solo se muestra y se envía la elegida. Lo anterior (pestañas «Evento anterior»)
     es de Piura y no se muestra en Olmos. Responsables y quién autoriza: usuarios del sistema, o se escribe otro nombre.
   · _INV_CASILLAS_V1 (12-dic-2026, decisión de Joel): cada parte se da por separado en Acceso a Módulos (Recepción, Armar,
     Entrega del día, Reporte del día, Justificar el saldo, Configuración). Lo que no está marcado no aparece; el servidor
     también lo rechaza. La pestaña Evento (stock y cuenta por día) la ve quien entra al módulo, solo de lectura.
   · _INV_ACTIVIDAD_V1 (12-dic-2026, decisión de Joel): pestaña Actividad (casilla inv_actividad): quién registró qué y a qué hora,
     con resumen por persona y de hoy. Se actualiza sola cada 20 segundos mientras la pestaña está abierta. Solo lectura.
   · _INV_MERMA_V1 (21-dic-2026, pedido de Joel): pestaña Merma (casilla inv_merma): unidades que se dañan después de la
     recepción (al abrir cajas o paquetes). Sale del stock útil. Corregir con motivo e historial, o anular. También se
     pueden corregir los armados (fecha, cantidad, responsable) con motivo e historial.
   · _INV_EXPORTAR_V1 (21-dic-2026): botón Exportar a Excel en el Evento (una hoja por tipo de registro, lo que cada uno ve).
   · _INV_GRAFICOS_V2 (21-dic-2026): gráficos del Dashboard modernizados y legibles en el celular.
   Volver a la pantalla anterior en un equipo: localStorage.rl_inv_eventos = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  try { if (localStorage.getItem('rl_inv_eventos') === 'off') return; } catch (e) {}
  if (window._invEv) return;
  var BASE = 'https://rl-fn-verfrut.azurewebsites.net/api/inve/';
  var S = { est: null, id: null, fecha: null, tab: 'inicio', recetaEd: null, sede: '' };
  var SEDE_NOMBRE = { PIURA: 'Piura', OLMOS: 'Olmos' };
  /* sede con la que se entra: la elegida aquí en esta sesión; si no, la que se eligió al ingresar al sistema */
  try { var _sd = String(sessionStorage.getItem('rl_inv_sede') || sessionStorage.getItem('rl_sede_vista') || '').toUpperCase(); if (SEDE_NOMBRE[_sd]) S.sede = _sd; } catch (e) {}
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var f = function (n) { var x = Number(n) || 0; return x.toLocaleString('en-US', { maximumFractionDigits: 2 }); };
  var hoy = function () { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10); } };
  var dma = function (s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : s; };
  var usr = function () { try { return JSON.parse(sessionStorage.getItem('user') || '{}') || {}; } catch (e) { return {}; } };
  var tok = function () { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } };
  var TIPO = { CANASTA: 'canasta', BOLSA: 'bolsa de víveres', OTRO: 'unidad' };
  var RESTRINGIDO = 'Esta parte está restringida por seguridad. Si necesitas acceso, llama a Joel Timoteo.';

  async function api(accion, cuerpo) {
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 25000);
    try {
      var op = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tok() }, body: JSON.stringify(Object.assign({ sede: S.sede || '' }, cuerpo || {})) };
      if (ctrl) op.signal = ctrl.signal;
      var r = await fetch(BASE + accion, op), j = {};
      try { j = await r.json(); } catch (e) { j = {}; }
      clearTimeout(reloj);
      if (r.status === 401) return { success: false, error: 'Tu sesión venció. Vuelve a ingresar al sistema.' };
      if (r.status === 403 && j && j.otra_sede) return { success: false, otra_sede: true, error: j.error || 'No cuenta con acceso a la información de la otra sede.' };
      if (r.status === 403) return { success: false, restringido: true, error: (j && j.error) || RESTRINGIDO };
      if (r.status !== 200) return { success: false, error: (j && j.error) || 'El servidor no respondió. Intenta de nuevo en unos segundos.' };
      return j;
    } catch (e) { clearTimeout(reloj); return { success: false, error: 'El servidor no respondió. Revisa tu conexión e intenta de nuevo.' }; }
  }
  function aviso(id, tipo, msg) {
    var el = $(id); if (!el) return;
    el.innerHTML = msg ? '<div class="alert ' + (tipo === 'ok' ? 'alert-ok' : tipo === 'warn' ? 'alert-warn' : 'alert-err') + '">' + esc(msg) + '</div>' : '';
    if (msg && tipo === 'ok') setTimeout(function () { if (el) el.innerHTML = ''; }, 6000);
  }
  var ev = function () { return S.est && S.est.evento; };
  /* _INV_CASILLAS_V1: partes habilitadas para el usuario (las dice el servidor). Si el servidor aún no las envía, como antes. */
  var PARTE_NOMBRE = { recepcion: 'Recepción', armar: 'Armar', entrega: 'Entrega del día', reporte: 'Reporte del día', cierre: 'Justificar el saldo', config: 'Configuración', actividad: 'Actividad', merma: 'Merma', gerencia: 'Reporte para gerencia' };   /* _INV_MERMA_V1 */
  var P = function (k) { var E = S.est; if (!E) return false; if (!E.permisos) return k === 'config' ? !!E.config : k !== 'actividad'; return !!E.permisos[k]; };
  var tabPermitida = function (t) { return t === 'inicio' || t === 'config' || (t === 'dashboard' ? dashPermitido() : t === 'entrega' ? P('entrega') || P('reporte') : P(t)); };
  function restringida(nombre) {
    return '<div class="card ev-restringida" style="text-align:center;padding:36px 20px"><div style="font-size:40px">🔒</div><div style="font-size:17px;font-weight:800;color:#0a2463;margin-top:8px">' + esc(nombre) + ' restringida</div>' +
      '<div style="color:#475569;margin-top:8px;font-size:14px;line-height:1.5">No puedes ingresar: esta parte está restringida por temas de seguridad.<br>Si necesitas acceso, llama a <b>Joel Timoteo</b> para que te lo habilite.</div></div>';
  }
  /* solo se muestran las pestañas de las partes habilitadas (Evento y Configuración siempre; Configuración avisa si está restringida) */
  function casillasArmazon() {
    if (!S.est || S.est.elegirSede) return;
    ['recepcion', 'armar', 'merma', 'entrega', 'actividad', 'dashboard', 'gerencia'].forEach(function (t) { var b = $('evBtn-' + t); if (b) b.style.display = tabPermitida(t) ? '' : 'none'; });
    if (!tabPermitida(S.tab)) { S.tab = 'inicio'; if (typeof window.showTab === 'function') window.showTab('ev-inicio', $('evBtn-inicio')); }
  }
  var abierto = function () { var e = ev(); return !!e && e.estado === 'ABIERTO'; };
  var unidad = function (n) { var e = ev(), t = TIPO[(e && e.tipo) || 'CANASTA'] || 'canasta'; return n === 1 ? t : (t === 'canasta' ? 'canastas' : t === 'unidad' ? 'unidades' : 'bolsas de víveres'); };

  async function cargar(id) {
    var j = await api('estado', { evento_id: id == null ? S.id : id });
    if (!j.success) {
      if (!S.est) {   /* primera carga sin respuesta: se dice en la pestaña, con botón para reintentar */
        var c0 = $('tab-ev-' + S.tab);
        if (c0) { c0.innerHTML = '<div class="card" id="evSinCarga"><div class="alert alert-err">' + esc(j.error || 'No se pudo cargar.') + '</div><button class="btn btn-gray btn-sm" id="evReintentar" type="button">Reintentar</button></div>'; var br = $('evReintentar'); if (br) br.addEventListener('click', function () { c0.innerHTML = '<div class="card"><div class="empty">⏳ Cargando...</div></div>'; cargar(null); }); }
      } else aviso('evAl-inicio', 'err', j.error);
      return false;
    }
    S.est = j; S.id = j.evento ? j.evento.id : null;
    S.sede = SEDE_NOMBRE[j.sede] ? j.sede : '';   /* la sede la dice el servidor */
    if (!S.fecha) S.fecha = hoy();
    sedeArmazon();
    casillasArmazon();
    pintar();
    return true;
  }
  /* ───────────── _INV_SEDE_V1: sede Piura / Olmos ───────────── */
  function sedeElegir(sd) {
    sd = SEDE_NOMBRE[sd] ? sd : '';
    S.sede = sd; S.id = null; S.est = null; S.nuevo = false; S.recetaEd = null; S.verCierre = false;
    try { if (sd) sessionStorage.setItem('rl_inv_sede', sd); else { sessionStorage.removeItem('rl_inv_sede'); } } catch (e) {}
    TABS.forEach(function (t) { var c = $('tab-ev-' + t[0]); if (c) c.innerHTML = '<div class="card"><div class="empty">⏳ Cargando...</div></div>'; });   /* nada de la otra sede queda en pantalla */
    sedeArmazon();
    return cargar(null);
  }
  /* lo anterior a los eventos es de Piura: sus pestañas solo se muestran estando en Piura; el título dice la sede */
  function sedeArmazon() {
    var enPiura = S.sede === 'PIURA';
    Array.prototype.forEach.call(document.querySelectorAll('.tabs .tab-btn'), function (b) {
      var oc = String(b.getAttribute('onclick') || '');
      if (/'resumen'|'reportes'/.test(oc)) b.style.display = enPiura ? '' : 'none';
    });
    if (!enPiura && !/^ev-/.test(String((document.querySelector('.tab-content.on') || {}).id || '').replace(/^tab-/, ''))) { try { ir(S.tab || 'inicio'); } catch (e) {} }
    var t = document.querySelector('.topbar-title');
    if (t) { if (!t.dataset.base) t.dataset.base = t.textContent; t.textContent = t.dataset.base + (S.sede ? ' · Sede ' + SEDE_NOMBRE[S.sede] : ''); }
  }
  function pSede(c) {
    c.innerHTML = '<div class="card" id="evSedeCard" style="text-align:center;padding:32px 20px"><div style="font-size:38px">📍</div>' +
      '<div style="font-size:18px;font-weight:800;color:#0a2463;margin-top:6px">¿A qué sede quieres ingresar?</div>' +
      '<div style="color:#475569;margin:8px auto 18px;font-size:14px;line-height:1.5;max-width:560px">Cada sede lleva sus propios eventos (Navidad, Día del Trabajo, Día de la Madre u otra actividad). Todo lo que registres quedará en la sede que elijas.</div>' +
      '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><button class="btn btn-primary ev-sede-btn" data-sede="PIURA" style="min-width:170px;padding:14px 18px;font-size:15px;justify-content:center;text-align:center">Sede Piura</button>' +
      '<button class="btn btn-primary ev-sede-btn" data-sede="OLMOS" style="min-width:170px;padding:14px 18px;font-size:15px;justify-content:center;text-align:center">Sede Olmos</button></div><div id="evAl-sede" style="margin-top:12px"></div></div>';
    enlazarSede(c);
  }
  function enlazarSede(c) {
    Array.prototype.forEach.call(c.querySelectorAll('.ev-sede-btn'), function (b) { b.addEventListener('click', function () { b.disabled = true; sedeElegir(b.dataset.sede); }); });
    Array.prototype.forEach.call(c.querySelectorAll('.ev-sede-cambiar'), function (b) { b.addEventListener('click', function () { sedeElegir(''); }); });
  }
  async function enviar(accion, cuerpo, alId, okMsg, btn) {
    var txt0 = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Guardando...'; }
    var j = await api(accion, Object.assign({ evento_id: S.id }, cuerpo || {}));
    if (btn) { btn.disabled = false; btn.innerHTML = txt0; }
    if (!j.success) { aviso(alId, 'err', j.error || 'No se pudo guardar.'); return null; }
    await cargar(accion === 'eventoGuardar' && j.id != null ? j.id : S.id);
    aviso(alId, 'ok', okMsg || 'Guardado.');
    return j;
  }
  var val = function (id) { var e = $(id); return e ? String(e.value).trim() : ''; };

  /* ───────────── armazón: pestañas nuevas y pestañas anteriores ───────────── */
  var TABS = [['inicio', '🎯 Evento'], ['recepcion', '📦 Recepción'], ['armar', '🧺 Armar'], ['merma', '🧯 Merma'], ['entrega', '🚚 Entrega del día'], ['actividad', '📡 Actividad'], ['dashboard', '📊 Dashboard'], ['gerencia', '📑 Reporte gerencia'], ['config', '⚙️ Configuración']];   /* _INV_DASHBOARD_V1; _INV_GERENCIA_V1: + Reporte gerencia */
  function armazon() {
    var tabs = document.querySelector('.tabs'); if (!tabs || $('tab-ev-inicio')) return !!tabs;
    var viejos = Array.prototype.slice.call(tabs.querySelectorAll('.tab-btn'));
    viejos.forEach(function (b) {
      var oc = String(b.getAttribute('onclick') || '');
      if (/'resumen'/.test(oc)) b.textContent = '📁 Evento anterior';
      else if (/'reportes'/.test(oc)) b.textContent = '📄 Reportes anteriores';
      else b.style.display = 'none';
      b.classList.remove('on');
    });
    var primero = tabs.firstChild;
    TABS.forEach(function (t) {
      var b = document.createElement('button'); b.className = 'tab-btn'; b.id = 'evBtn-' + t[0]; b.textContent = t[1];
      b.onclick = function () { ir(t[0]); };
      tabs.insertBefore(b, primero);
      var d = document.createElement('div'); d.className = 'tab-content'; d.id = 'tab-ev-' + t[0];
      tabs.parentNode.insertBefore(d, tabs.nextSibling);
    });
    /* _INV_TABS_FIJAS_V1 (12-dic): las pestañas quedan fijas arriba (estilo en inventario.html). Al cambiar de pestaña con la
       página ya bajada, vuelve al inicio para que se vea el comienzo de esa pestaña; en el celular deja a la vista el botón elegido. */
    tabs.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.tab-btn') : null; if (!b) return;
      try { if (window.scrollY > 0) window.scrollTo(0, 0); } catch (e) {}
      try { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
    });
    return true;
  }
  function ir(t) {
    S.tab = t;
    if (typeof window.showTab === 'function') window.showTab('ev-' + t, $('evBtn-' + t));
    pintar();
  }

  function cabecera(alId) {
    var E = S.est, e = ev(); if (!E) return '<div class="card"><div class="empty">⏳ Cargando...</div></div>';
    var ops = (E.eventos || []).map(function (x) {
      return '<option value="' + x.id + '"' + (e && x.id === e.id ? ' selected' : '') + '>' + esc(x.titulo + ' ' + x.anio) + (x.estado === 'ABIERTO' ? '' : x.estado === 'CERRADO' ? ' (cerrado)' : ' (anterior)') + '</option>';
    }).join('');
    var estado = !e ? '' : e.estado === 'ABIERTO' ? '<span class="badge badge-ok">Abierto</span>' : e.estado === 'CERRADO' ? '<span class="badge badge-blue">Cerrado · solo consulta</span>' : '<span class="badge badge-warn">Evento anterior · solo consulta</span>';
    var fechas = e && e.desde ? ' · armado y entrega del ' + dma(e.desde) + (e.hasta ? ' al ' + dma(e.hasta) : '') : '';
    var sede = S.sede ? '<span class="badge badge-blue ev-sede-chip" title="Todo lo que se registra aquí es de esta sede">📍 Sede ' + esc(SEDE_NOMBRE[S.sede]) + '</span>' + (E.puedeElegir ? '<button class="btn btn-gray btn-sm ev-sede-cambiar" type="button">Cambiar de sede</button>' : '') : '';
    return '<div class="card" style="margin-bottom:14px"><div style="display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center">' + sede +
      '<label class="lbl" style="margin:0" for="evSel-' + alId + '">Evento</label>' +
      '<select id="evSel-' + alId + '" class="ev-sel" style="min-width:240px;max-width:100%">' + (e ? '' : '<option value="">— Elige un evento —</option>') + ops + '</select>' + estado +
      '<span style="color:#64748b;font-size:13px">' + esc(fechas) + '</span></div><div id="' + alId + '" style="margin-top:8px"></div></div>';
  }
  function sinEvento() {
    return '<div class="card"><div class="empty">Todavía no hay un evento abierto' + (S.sede ? ' en la sede ' + esc(SEDE_NOMBRE[S.sede]) : '') + '.<br>' + (S.est && S.est.config ? 'Créalo en la pestaña ⚙️ Configuración.' : 'Pide a Joel Timoteo que cree el evento para empezar a registrar.') + '</div></div>';
  }
  function soloConsulta() {
    var e = ev(); if (!e || e.estado === 'ABIERTO') return '';
    return '<div class="alert alert-warn">Este evento es solo de consulta: no se puede registrar en él. Elige arriba el evento abierto.</div>';
  }

  /* _INV_BIENV_DUENO_V1 (14-dic-2026, pedido de Joel): el creador del sistema no ve la bienvenida de un usuario más, sino un saludo
     con lo que registran los usuarios: el evento elegido y quiénes registran HOY (de la pestaña Actividad, que ya es suya). */
  var esDueno = function (u) { return String((u && u.usuario) || '').trim().toLowerCase() === 'jtimoteo'; };
  var nombreEv = function (e) { var t = String((e && e.titulo) || '').trim(), a = String((e && e.anio) || ''); return a && t.slice(-a.length) !== a ? t + ' ' + a : t; };
  var diaLima = function (ts) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts)); } catch (x) { return ''; } };
  var capi = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); };
  function bienvenidaDueno(e, u) {
    var nom = capi(String(u.nombre || 'Joel').trim().split(/\s+/)[0] || 'Joel');
    var est = 'margin-top:6px;color:#334155;font-size:13.5px;line-height:1.5';
    var h = '<div class="card" id="evBienvenidaDueno" style="margin-bottom:14px;border-left:4px solid #0a2463"><div style="font-size:16px;font-weight:800;color:#0a2463">👋 Hola ' + esc(nom) + '</div>';
    if (!e) return h + '<div style="' + est + '">Aquí puedes observar lo registrado por los usuarios en cada evento. Elige un evento para verlo.</div></div>';
    h += '<div style="' + est + '">Aquí puedes observar lo registrado por los usuarios en el evento <b>' + esc(nombreEv(e)) + '</b>' + (S.sede ? ' (sede ' + esc(SEDE_NOMBRE[S.sede]) + ')' : '') + '.</div>';
    if (!P('actividad')) return h + '</div>';
    var D = (ACT.datos && ACT.ev === e.id) ? ACT.datos : null;
    if (!D) {
      if (ACT.error && ACT.ev === e.id) return h + '<div style="' + est + ';color:#92400e">No se pudo revisar quién registra hoy. Míralo en 📡 Actividad.</div></div>';
      if (!ACT.cargando) actCargar();
      return h + '<div style="' + est + ';color:#64748b">⏳ Revisando quién registra hoy...</div></div>';
    }
    if (Date.now() - ACT.t > 60000 && !ACT.cargando) actCargar();
    var hy = hoy(), Q = {};
    (D.movimientos || []).forEach(function (m) { if (!m || diaLima(m.ts) !== hy) return; var k = m.usuario || '—'; (Q[k] = Q[k] || { nombre: m.nombre || k, usuario: k, n: 0 }).n++; });
    var L = Object.keys(Q).map(function (k) { return Q[k]; }).sort(function (a, b) { return b.n - a.n; });
    var dd = hy.split('-').reverse().join('/');
    if (!L.length) h += '<div style="' + est + '">Hoy (' + esc(dd) + ') todavía nadie ha registrado en este evento.</div>';
    else h += '<div style="' + est + '">' + (L.length === 1 ? 'Quien está registrando' : 'Quienes están registrando') + ' hoy (' + esc(dd) + '): ' +
      L.map(function (p) { return '<b>' + esc(p.nombre) + '</b>' + (p.usuario && p.usuario !== p.nombre ? ' (' + esc(p.usuario) + ')' : '') + ' · ' + p.n + ' ' + (p.n === 1 ? 'registro' : 'registros'); }).join('; ') + '.</div>';
    h += '<div style="margin-top:10px"><button class="btn btn-gray btn-sm" id="evDuenoAct" type="button">📡 Ver el detalle en Actividad</button></div>';
    return h + '</div>';
  }

  /* ───────────── pestaña Evento ───────────── */
  function pInicio() {
    var c = $('tab-ev-inicio'); if (!c) return;
    var E = S.est, e = ev(), u = usr();
    var h = '';
    var visto = false; try { visto = sessionStorage.getItem('rl_inv_bienvenida') === '1'; } catch (x) {}
    if (esDueno(u)) h += bienvenidaDueno(e, u);   /* _INV_BIENV_DUENO_V1 */
    else if (!visto) {
      h += '<div class="card" id="evBienvenida" style="margin-bottom:14px;border-left:4px solid #0a2463"><div style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:240px"><div style="font-size:16px;font-weight:800;color:#0a2463">Bienvenido(a)' + (u.nombre ? ', ' + esc(String(u.nombre).split(' ')[0]) : '') + ', al Inventario de canastas del equipo de Relaciones Laborales</div>' +
        '<div style="margin-top:6px;color:#334155;font-size:13.5px;line-height:1.5">Aquí se registra lo que llega, lo que se arma y lo que se entrega en cada evento. Si tienes dudas o consultas, no dudes en llamar a <b>Joel Timoteo</b>, Coordinador de Relaciones Laborales y creador del sistema, quien te podrá ayudar.</div>' +
        '<div style="margin-top:6px;color:#92400e;font-size:12.5px;font-weight:600">La información de este módulo es confidencial: no compartas reportes con personas no autorizadas.</div></div>' +
        '<button class="btn btn-gray btn-sm" id="evBienvenidaOk">Entendido</button></div></div>';
    }
    h += cabecera('evAl-inicio');
    if (!E) { c.innerHTML = h; return; }
    /* eventos con saldo sin cerrar */
    (E.eventos || []).forEach(function (x) {
      if (x.estado !== 'CERRADO' && x.estado !== 'ABIERTO' && x.saldo > 0 && (!e || x.id !== e.id)) {
        h += '<div class="alert alert-warn" style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between"><span>⚠️ <b>' + esc(x.titulo + ' ' + x.anio) + '</b> tiene un saldo de <b>' + f(x.saldo) + '</b> sin cerrar. Ese saldo no se suma a ningún otro evento: indica en qué se usó.</span>' +
          (P('cierre') ? '<button class="btn btn-amber btn-sm ev-ir" data-id="' + x.id + '">Justificar el saldo</button>' : '') + '</div>';
      }
    });
    if (!e) { c.innerHTML = h + sinEvento(); enlazar(c); return; }
    var prev = e.previstas ? ' de ' + f(e.previstas) + ' previstas' : '';
    h += '<div class="grid3" style="margin-bottom:14px">' +
      '<div class="stat-card green"><div class="stat-label">Armadas</div><div class="stat-val">' + f(e.armadas) + '</div><div class="stat-sub">' + esc(unidad(e.armadas) + prev) + '</div></div>' +
      '<div class="stat-card"><div class="stat-label">Entregadas</div><div class="stat-val">' + f(e.entregadas) + '</div><div class="stat-sub">lista + tickets + donaciones</div></div>' +
      '<div class="stat-card amber"><div class="stat-label">Saldo en almacén</div><div class="stat-val">' + f(e.saldo) + '</div><div class="stat-sub">' + (e.cierres ? f(e.cierres) + ' ya justificadas al cierre' : 'armadas que aún no se entregan') + '</div></div></div>';
    if (e.id !== 0) {
      h += '<div class="card" style="margin-bottom:14px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:6px"><div class="card-title" style="margin:0">🥫 Productos del evento</div>' +
        '<button class="btn btn-gray btn-sm" id="evXls" type="button" title="Descargar los registros del evento en Excel">📥 Exportar a Excel</button></div>';   /* _INV_EXPORTAR_V1 */
      if (!e.productos.length) h += '<div class="empty">Aún no hay productos. ' + (E.config ? 'Define en ⚙️ Configuración qué lleva cada ' + esc(unidad(1)) + '.' : 'Joel Timoteo debe definir qué lleva cada ' + esc(unidad(1)) + '.') + '</div>';
      else {
        h += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Producto</th><th>Por ' + esc(unidad(1)) + '</th><th>Pedido</th><th>Recibido</th><th>Dañado</th><th>Merma</th><th>Falta llegar</th><th>Usado</th><th>Stock útil</th><th>Alcanza para</th><th>Observación</th></tr></thead><tbody>' +
          e.productos.map(function (p) {
            return '<tr><td><b>' + esc(p.producto) + '</b>' + (p.en_receta ? '' : ' <span class="badge badge-warn">no está en la lista</span>' + (abierto() && P('recepcion') && p.recibido > 0 && (e.receta || []).length ? ' <button class="btn-tbl ev-pasar" data-de="' + esc(p.producto) + '" data-n="' + p.recibido + '" title="Pasar sus recepciones a un producto de la lista" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;white-space:nowrap">🔗 Pasar a…</button>' : '')) + '</td><td>' + (p.en_receta ? f(p.por_canasta) + ' ' + esc(p.unidad || '') : '—') + '</td><td>' + (p.pedido == null ? '—' : f(p.pedido)) + '</td><td>' + f(p.recibido) + '</td><td>' + (Number(p.danado) > 0 ? '<b style="color:#b91c1c">' + f(p.danado) + '</b>' : '—') + '</td><td>' + (Number(p.merma) > 0 ? '<b style="color:#b91c1c">' + f(p.merma) + '</b>' : '—') + '</td><td>' + (p.falta == null ? '—' : p.falta > 0 ? '<b style="color:#b45309">' + f(p.falta) + '</b>' : '0') + '</td><td>' + f(p.usado + p.salidas) + '</td><td><b>' + f(p.stock) + '</b></td><td>' + (p.alcanza == null ? '—' : f(p.alcanza)) + '</td><td style="font-size:12px;color:#64748b;max-width:260px">' + (p.danado_obs || p.merma_obs ? [p.danado_obs ? '⚠️ ' + esc(p.danado_obs) : '', p.merma_obs ? '🧯 ' + esc(p.merma_obs) : ''].filter(Boolean).join('<br>') : '—') + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div style="margin-top:10px;font-weight:700;color:#0a2463">Ahora se pueden armar como máximo ' + f(e.max_armables) + ' ' + esc(unidad(e.max_armables)) + '.</div>';
      }
      h += '</div>';
      h += '<div class="card" style="margin-bottom:14px"><div class="card-title">📅 Cuenta por día</div>' + tablaDias(e) + '</div>';
    }
    if (P('cierre')) h += cierreHtml(e, E);
    c.innerHTML = h; enlazar(c);
  }
  /* _INV_DANADO_V1 (19-dic-2026): producto que llego danado o en mal estado (no entra al stock) */
  var DANO_TIPOS = ['Envase roto o derramado', 'Abollado o aplastado', 'Vencido o por vencer', 'Húmedo o contaminado', 'Otro'];
  function danoHtml(R) {
    if (!(S.est && S.est.danadoActivo)) return '';
    var si = !!(R && Number(R.danado) > 0), tipos = (S.est.danoTipos || DANO_TIPOS).slice(); if (si && R.danado_tipo && tipos.indexOf(R.danado_tipo) < 0) tipos.push(R.danado_tipo);
    return '<div id="rcDanW" style="border:1px solid #fecaca;background:#fef2f2;border-radius:10px;padding:12px 14px;margin-top:12px">' +
      '<label style="display:flex;align-items:center;gap:8px;font-weight:700;color:#b91c1c;cursor:pointer;margin:0"><input type="checkbox" id="rcDan"' + (si ? ' checked' : '') + '> ⚠️ Llegó producto dañado o en mal estado</label>' +
      '<div id="rcDanB" style="display:' + (si ? 'flex' : 'none') + ';flex-wrap:wrap;gap:12px;margin-top:10px">' +
      '<div class="fg" style="margin:0"><label class="lbl">Unidades dañadas *</label><input type="number" id="rcDanN" min="0" step="1" placeholder="0" style="width:150px"' + (si ? ' value="' + esc(R.danado) + '"' : '') + '></div>' +
      '<div class="fg" style="margin:0"><label class="lbl">Tipo de daño *</label><select id="rcDanT"><option value="">Seleccionar...</option>' + tipos.map(function (t) { return '<option' + (si && R.danado_tipo === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
      '<div class="fg" style="margin:0;flex:1;min-width:240px"><label class="lbl">Observación del daño *</label><input type="text" id="rcDanO" maxlength="300" placeholder="Ej: 2 cajas llegaron mojadas; se avisó al proveedor"' + (si && R.danado_obs ? ' value="' + esc(R.danado_obs) + '"' : '') + '></div></div>' +
      '<div id="rcDanRes" style="font-size:13px;color:#b91c1c;margin-top:8px"></div></div>';
  }
  function danoDatos() {
    var k = $('rcDan');
    if (!k || !k.checked) return { danado: 0 };
    return { danado: val('rcDanN'), danado_tipo: val('rcDanT'), danado_obs: val('rcDanO') };
  }
  function danoError() {
    var k = $('rcDan'); if (!k || !k.checked) return '';
    var n = Number(val('rcDanN')) || 0, lleg = (Number(val('rcN')) || 0) * (Number(val('rcU')) || 0);
    if (!(n > 0)) return 'Indica cuántas unidades llegaron dañadas (o desmarca "Llegó producto dañado").';
    if (n > lleg) return 'Las unidades dañadas no pueden ser más de las que llegaron (' + f(lleg) + ').';
    if (!val('rcDanT')) return 'Elige el tipo de daño.';
    if (String(val('rcDanO')).trim().length < 3) return 'Escribe la observación del producto dañado.';
    return '';
  }
  function tablaDias(e) {
    if (!e.dias.length) return '<div class="empty">Aún no hay armado ni entregas.</div>';
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Día</th><th>Saldo anterior</th><th>Armadas</th><th>Stock del día</th><th>Por lista</th><th>Por tickets</th><th>Donaciones</th><th>Entregadas</th><th>Saldo</th></tr></thead><tbody>' +
      e.dias.map(function (d) { return '<tr><td><b>' + dma(d.fecha) + '</b></td><td>' + f(d.saldo_anterior) + '</td><td>' + f(d.armadas) + '</td><td><b>' + f(d.stock_dia) + '</b></td><td>' + f(d.lista) + '</td><td>' + f(d.tickets) + '</td><td>' + f(d.donaciones) + '</td><td>' + f(d.entregadas) + (d.cierres ? ' <span class="badge badge-blue">+' + f(d.cierres) + ' cierre</span>' : '') + '</td><td><b style="color:#b45309">' + f(d.saldo) + '</b></td></tr>'; }).join('') +
      '</tbody></table></div>';
  }
  var DESTINOS = ['Donación', 'Entregadas a otra área', 'Se desarmaron y se repartieron los productos', 'Merma o productos vencidos', 'Otro'];
  function cierreHtml(e, E) {
    if (e.estado === 'CERRADO') { var lc = listaCierres(e); return lc ? '<div class="card"><div class="card-title">🔒 Cómo se cerró el saldo</div>' + lc + '</div>' : ''; }
    var sobr = (e.productos || []).filter(function (p) { return p.stock > 0; });
    /* en un evento abierto el saldo del dia es normal (pasa al dia siguiente): el cierre se abre solo cuando el evento termino */
    if (e.estado === 'ABIERTO' && !S.verCierre && !(e.cierres_lista || []).length) {
      if (!(e.saldo > 0 || sobr.length) || !e.dias.length) return '';
      return '<div class="card" id="evCierre"><div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between"><span style="color:#475569;font-size:13.5px">Cuando termine el evento, lo que quede se justifica (en qué se usó) y recién entonces el evento se cierra.</span>' +
        '<button class="btn btn-gray btn-sm" id="ciAbrir">El evento terminó: justificar lo que quedó</button></div></div>';
    }
    var h = '<div class="card" id="evCierre" style="border-left:4px solid #d97706"><div class="card-title">🔒 Cierre del saldo del evento</div>';
    if (e.saldo <= 0 && !sobr.length) h += '<div style="color:#475569;font-size:13.5px;margin-bottom:8px">No hay saldo pendiente. ' + (e.id === 0 || e.dias.length ? 'El evento se puede cerrar' + (E.config ? ' en ⚙️ Configuración.' : ' (lo cierra Joel Timoteo).') : '') + '</div>';
    else h += '<div style="color:#475569;font-size:13.5px;margin-bottom:10px">Cuando termina el evento, lo que queda (' + f(Math.max(0, e.saldo)) + ' ' + esc(unidad(e.saldo)) + (sobr.length ? ' y productos sueltos' : '') + ') se justifica aquí. Se puede hacer en varias partes. Con todo en cero, el evento se cierra.</div>';
    if (e.saldo > 0 || sobr.length) {
      h += '<div id="evAl-cierre"></div><div class="grid3">' +
        '<div class="fg"><label class="lbl">Qué se justifica *</label><select id="ciTipo">' + (e.saldo > 0 ? '<option value="CANASTA">' + esc(unidad(2)) + ' armadas (quedan ' + f(e.saldo) + ')</option>' : '') + (sobr.length ? '<option value="PRODUCTO">Producto suelto</option>' : '') + '</select></div>' +
        '<div class="fg" id="ciProdW"><label class="lbl">Producto</label><select id="ciProd">' + sobr.map(function (p) { return '<option value="' + esc(p.producto) + '">' + esc(p.producto) + ' (quedan ' + f(p.stock) + ')</option>'; }).join('') + '</select></div>' +
        '<div class="fg"><label class="lbl">Cantidad *</label><input type="number" id="ciCant" min="1" step="1" placeholder="0"></div>' +
        '<div class="fg"><label class="lbl">En qué se usaron *</label><select id="ciDest">' + DESTINOS.map(function (d) { return '<option>' + esc(d) + '</option>'; }).join('') + '</select></div>' +
        '<div class="fg"><label class="lbl">Fecha *</label><input type="date" id="ciFecha" value="' + hoy() + '" max="' + (new Date().getFullYear() + 1) + '-12-31"></div>' +
        '<div class="fg"><label class="lbl">Autoriza</label><input type="text" id="ciAut" list="evRespList" placeholder="Quién autoriza"></div>' +
        '<div class="fg full"><label class="lbl">Detalle</label><input type="text" id="ciDet" placeholder="A quién o para qué se entregaron"></div></div>' +
        '<div style="margin-top:10px"><button class="btn btn-amber" id="ciBtn">Registrar el cierre del saldo</button></div>';
    }
    return h + listaCierres(e) + '</div>';
  }
  function listaCierres(e) {
    var L = e.cierres_lista || []; if (!L.length) return '';
    return '<div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Fecha</th><th>Qué</th><th>Cantidad</th><th>En qué se usaron</th><th>Detalle</th><th>Autoriza</th><th>Registró</th><th></th></tr></thead><tbody>' +
      L.map(function (x) { return '<tr><td>' + dma(x.fecha) + '</td><td>' + (x.tipo === 'PRODUCTO' ? esc(x.producto) : esc(unidad(2))) + '</td><td><b>' + f(x.cantidad) + '</b></td><td>' + esc(x.destino) + '</td><td>' + esc(x.detalle || '') + '</td><td>' + esc(x.autoriza || '') + '</td><td>' + esc(x.usuario || '') + '</td><td>' + (e.estado === 'CERRADO' ? '' : '<button class="btn-tbl btn-del ev-anular" data-acc="cierreAnular" data-id="' + x.id + '" data-al="evAl-inicio" title="Anular">✕</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }

  /* ───────────── pestaña Recepción ───────────── */
  function pRecepcion() {
    var c = $('tab-ev-recepcion'); if (!c) return;
    var e = ev(), h = cabecera('evAl-rec');
    if (!S.est) { c.innerHTML = h; return; }
    if (!P('recepcion')) { c.innerHTML = h + restringida('Recepción'); enlazar(c); return; }
    if (!e) { c.innerHTML = h + sinEvento(); enlazar(c); return; }
    h += soloConsulta();
    if (abierto()) {
      /* _INV_REC_EDITAR_V1: el mismo formulario sirve para corregir una recepcion (S.recEd) */
      var R = S.recEd && S.recEd.evento === e.id ? S.recEd.r : null, va = function (k) { return R && R[k] != null ? ' value="' + esc(R[k]) + '"' : ''; };
      var enLista = R ? e.productos.some(function (p) { return p.en_receta && p.producto.toLowerCase() === String(R.producto).toLowerCase(); }) : false;
      var prods = e.productos.filter(function (p) { return p.en_receta; }).map(function (p) { return '<option value="' + esc(p.producto) + '"' + (enLista && p.producto.toLowerCase() === String(R.producto).toLowerCase() ? ' selected' : '') + '>' + esc(p.producto) + '</option>'; }).join('');
      var emps = ['Caja', 'Paquete', 'Bolsa', 'Saco', 'Unidad suelta']; if (R && R.empaque && emps.indexOf(R.empaque) < 0) emps.push(R.empaque);
      h += '<div class="card" id="rcCard" style="margin-bottom:14px' + (R ? ';border:2px solid #f59e0b;background:#fffbeb' : '') + '"><div class="card-title">' + (R ? '✏️ Corregir la recepción del ' + dma(R.fecha) + ' · ' + esc(R.producto) + ' (' + f(R.unidades) + ' unidades)' : '📦 Registrar lo que llegó') + '</div>' +
        (R ? '<div style="font-size:12.5px;color:#92400e;margin:-4px 0 10px">Cambia lo que esté mal (por ejemplo el producto correcto de la lista o la cantidad real). Queda registrado quién corrigió, cuándo y qué había antes.</div>' : '') + '<div class="grid3">' +
        '<div class="fg"><label class="lbl">Producto *</label><select id="rcProd"><option value="">Seleccionar...</option>' + prods + '<option value="__otro"' + (R && !enLista ? ' selected' : '') + '>Otro producto…</option></select></div>' +
        '<div class="fg" id="rcOtroW" style="display:' + (R && !enLista ? '' : 'none') + '"><label class="lbl">Nombre del producto *</label><input type="text" id="rcOtro" placeholder="Ej: Bolso"' + (R && !enLista ? va('producto') : '') + '></div>' +
        '<div class="fg"><label class="lbl">Marca</label><input type="text" id="rcMarca" placeholder="Ej: Osito"' + va('marca') + '></div>' +
        '<div class="fg"><label class="lbl">Contenido</label><input type="text" id="rcCont" placeholder="Ej: 250 g"' + va('contenido') + '></div>' +
        '<div class="fg"><label class="lbl">Viene en *</label><select id="rcEmp">' + emps.map(function (x) { return '<option' + (R && R.empaque === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
        '<div class="fg"><label class="lbl">Fecha de llegada *</label><input type="date" id="rcFecha" value="' + (R ? esc(R.fecha) : hoy()) + '" max="' + (new Date().getFullYear() + 1) + '-12-31"></div>' +
        '<div class="fg"><label class="lbl">Vence</label><input type="date" id="rcVence" max="2100-12-31"' + va('vence') + '></div></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;background:#f1f5f9;border-radius:10px;padding:14px;margin-top:12px">' +
        '<div class="fg" style="margin:0"><label class="lbl">Cajas o paquetes que llegaron *</label><input type="number" id="rcN" min="0" step="1" placeholder="0" style="width:170px"' + va('empaques') + '></div><div style="font-size:22px;font-weight:800;color:#64748b;padding-bottom:6px">×</div>' +
        '<div class="fg" style="margin:0"><label class="lbl">Unidades en cada uno *</label><input type="number" id="rcU" min="1" step="1" placeholder="0" style="width:170px"' + va('und_empaque') + '></div><div style="font-size:22px;font-weight:800;color:#64748b;padding-bottom:6px">=</div>' +
        '<div><div class="lbl">Unidades que llegaron</div><div id="rcTot" style="font-size:28px;font-weight:800;color:#0a2463">' + (R ? f(R.unidades) : '0') + '</div></div></div>' + danoHtml(R) +
        '<div class="grid2" style="margin-top:12px"><div class="fg"><label class="lbl">Recibe</label><input type="text" id="rcResp" list="evRespList" placeholder="Quién recibe en almacén"' + va('responsable') + '></div>' +
        '<div class="fg"><label class="lbl">Observaciones</label><input type="text" id="rcObs" placeholder="Proveedor, guía, etc."' + va('obs') + '></div></div>' +
        (R ? '<div class="fg" style="margin-top:12px"><label class="lbl">Motivo de la corrección *</label><input type="text" id="rcMotivo" maxlength="200" placeholder="Ej: se registró con otro nombre / la cantidad real era otra"></div>' +
          '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-green" id="rcEdBtn">💾 Guardar corrección</button><button class="btn btn-ghost" id="rcEdNo">Cancelar</button></div></div>'
          : '<div style="margin-top:12px"><button class="btn btn-green" id="rcBtn">✅ Registrar recepción</button></div></div>');
    }
    h += '<div class="card"><div class="card-title">📋 Recepciones del evento</div>';
    if (!e.recepciones.length) h += '<div class="empty">Sin recepciones</div>';
    else h += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Producto</th><th>Viene en</th><th>Llegaron</th><th>Unidades c/u</th><th>Unidades</th><th>Vence</th><th>Recibe</th><th>Registró</th><th></th></tr></thead><tbody>' +
      e.recepciones.map(function (r) { return '<tr><td>' + dma(r.fecha) + '</td><td><b>' + esc(r.producto) + '</b>' + (r.marca || r.contenido ? '<div style="font-size:11.5px;color:#64748b">' + esc([r.marca, r.contenido].filter(Boolean).join(' · ')) + '</div>' : '') + '</td><td>' + esc(r.empaque || '') + '</td><td>' + f(r.empaques) + '</td><td>' + f(r.und_empaque) + '</td><td><b>' + f(r.unidades) + '</b>' + (Number(r.danado) > 0 ? '<div><span class="badge" style="background:#fee2e2;color:#b91c1c;white-space:nowrap" title="' + esc((r.danado_tipo || 'Dañado') + (r.danado_obs ? ': ' + r.danado_obs : '')) + '">⚠️ ' + f(r.danado) + ' dañadas</span></div>' : '') + '</td><td>' + (r.vence ? dma(r.vence) : '—') + '</td><td>' + esc(r.responsable || '') + '</td><td>' + esc(r.usuario || '') + (r.editado_por ? '<div><span class="badge badge-warn" title="Corregido por ' + esc(r.editado_por) + '">✏️ corregido</span></div>' : '') + '</td><td style="white-space:nowrap">' + (abierto() ? '<button class="btn-tbl ev-editar" data-id="' + r.id + '" title="Corregir (nombre, cantidad o datos)" style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;margin-right:4px">✏️</button><button class="btn-tbl btn-del ev-anular" data-acc="recepcionAnular" data-id="' + r.id + '" data-al="evAl-rec" title="Anular">✕</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    c.innerHTML = h + '</div>'; enlazar(c);
  }

  /* ───────────── pestaña Armar ───────────── */
  function pArmar() {
    var c = $('tab-ev-armar'); if (!c) return;
    var e = ev(), h = cabecera('evAl-arm');
    if (!S.est) { c.innerHTML = h; return; }
    if (!P('armar')) { c.innerHTML = h + restringida('Armar'); enlazar(c); return; }
    if (!e) { c.innerHTML = h + sinEvento(); enlazar(c); return; }
    h += soloConsulta();
    if (abierto()) {
      h += '<div class="panel-max" style="margin-bottom:14px"><div class="panel-max-lbl">Se pueden armar como máximo</div><div class="panel-max-num">' + f(e.max_armables) + '</div><div class="panel-max-lbl">' + esc(unidad(e.max_armables)) + ' con el stock de hoy</div></div>' +
        '<div class="card" style="margin-bottom:14px"><div class="card-title">🧺 Registrar armado</div><div class="grid3">' +
        '<div class="fg"><label class="lbl">Fecha *</label><input type="date" id="arFecha" value="' + hoy() + '" max="' + (new Date().getFullYear() + 1) + '-12-31"></div>' +
        '<div class="fg"><label class="lbl">Cantidad armada *</label><input type="number" id="arCant" min="1" step="1" placeholder="0"></div>' +
        '<div class="fg"><label class="lbl">Responsable</label><input type="text" id="arResp" list="evRespList" placeholder="Quién dirige el armado"></div></div>' +
        '<div id="arPrev" style="margin-top:10px"></div><div style="margin-top:12px"><button class="btn btn-green" id="arBtn">✓ Confirmar armado</button></div></div>';
    }
    var AE = S.armEd && S.armEd.evento === e.id ? S.armEd.r : null;   /* _INV_MERMA_V1: corregir un armado */
    if (AE && abierto()) h += '<div class="card" id="aeCard" style="margin-bottom:14px;border:2px solid #f59e0b;background:#fffbeb"><div class="card-title">✏️ Corregir el armado del ' + dma(AE.fecha) + ' (' + f(AE.cantidad) + ')</div>' +
      '<div style="font-size:12.5px;color:#92400e;margin:-4px 0 10px">El descuento de productos se recalcula con la cantidad nueva. Queda registrado quién corrigió, cuándo y qué había antes.</div><div class="grid3">' +
      '<div class="fg"><label class="lbl" for="aeFecha">Fecha *</label><input type="date" id="aeFecha" value="' + esc(AE.fecha) + '"></div>' +
      '<div class="fg"><label class="lbl" for="aeCant">Cantidad armada *</label><input type="number" id="aeCant" min="1" step="1" value="' + esc(AE.cantidad) + '"></div>' +
      '<div class="fg"><label class="lbl" for="aeResp">Responsable</label><input type="text" id="aeResp" list="evRespList" value="' + esc(AE.responsable || '') + '"></div></div>' +
      '<div class="fg"><label class="lbl" for="aeMotivo">Motivo de la corrección *</label><input type="text" id="aeMotivo" maxlength="200" placeholder="Ej: se armaron 40, no 50"></div>' +
      '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-green" id="aeBtn">💾 Guardar corrección</button><button class="btn btn-ghost" id="aeNo">Cancelar</button></div></div>';
    h += '<div class="card"><div class="card-title">📋 Armados del evento</div>';
    if (!e.armados.length) h += '<div class="empty">Sin armados</div>';
    else h += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Cantidad</th><th>Responsable</th><th>Registró</th><th></th></tr></thead><tbody>' +
      e.armados.map(function (a) { return '<tr><td>' + dma(a.fecha) + '</td><td><b>' + f(a.cantidad) + '</b></td><td>' + esc(a.responsable || '') + '</td><td>' + esc(a.usuario || '') + '</td><td>' + (abierto() ? (S.est.armEditActivo ? '<button class="btn-tbl ar-editar" data-id="' + a.id + '" title="Corregir" style="background:#fffbeb;border:1px solid #fde68a;color:#92400e">✏️</button> ' : '') + '<button class="btn-tbl btn-del ev-anular" data-acc="armadoAnular" data-id="' + a.id + '" data-al="evAl-arm" title="Anular">✕</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    c.innerHTML = h + '</div>'; enlazar(c);
  }
  function previewArmado() {
    var e = ev(), el = $('arPrev'); if (!e || !el) return;
    var n = parseInt(val('arCant'), 10) || 0, rec = e.productos.filter(function (p) { return p.en_receta; });
    if (!n || !rec.length) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Producto</th><th>Por ' + esc(unidad(1)) + '</th><th>Se descuenta</th><th>Stock después</th></tr></thead><tbody>' +
      rec.map(function (p) { var d = n * p.por_canasta, q = p.stock - d; return '<tr' + (q < 0 ? ' class="row-err"' : '') + '><td><b>' + esc(p.producto) + '</b></td><td>' + f(p.por_canasta) + '</td><td>' + f(d) + '</td><td><b>' + (q < 0 ? 'faltan ' + f(-q) : f(q)) + '</b></td></tr>'; }).join('') + '</tbody></table></div>';
  }

  /* ───────────── _INV_MERMA_V1 (21-dic-2026, pedido de Joel): pestaña Merma ─────────────
     Merma = unidades que se dañan DESPUÉS de la recepción (al abrir cajas o paquetes, al manipular). Sale del stock útil y no
     cambia lo que falta llegar. Casilla propia (inv_merma): registrar, corregir (con motivo e historial) y anular. */
  var MERMA_TIPOS = ['Se dañó al abrir la caja o paquete', 'Envase roto o derramado', 'Abollado o aplastado', 'Vencido o en mal estado', 'Húmedo o contaminado', 'Otro'];
  function pMerma() {
    var c = $('tab-ev-merma'); if (!c) return;
    var E = S.est, e = ev(), h = cabecera('evAl-mer');
    if (!E) { c.innerHTML = h; return; }
    if (!P('merma')) { c.innerHTML = h + restringida('Merma'); enlazar(c); return; }
    if (!e) { c.innerHTML = h + sinEvento(); enlazar(c); return; }
    if (!E.mermaActivo) { c.innerHTML = h + '<div class="card"><div class="empty">🧯 El registro de merma aún no está activado. Avisa a Joel Timoteo.</div></div>'; enlazar(c); return; }
    h += soloConsulta();
    var R = S.merEd && S.merEd.evento === e.id ? S.merEd.r : null;
    var prods = e.productos.filter(function (p) { return Number(p.recibido) > 0; });
    if (abierto()) {
      var tipos = (E.mermaTipos || MERMA_TIPOS).slice(); if (R && R.tipo && tipos.indexOf(R.tipo) < 0) tipos.push(R.tipo);
      h += '<div class="card" id="meCard" style="margin-bottom:14px' + (R ? ';border:2px solid #f59e0b;background:#fffbeb' : '') + '"><div class="card-title">' + (R ? '✏️ Corregir la merma del ' + dma(R.fecha) + ' · ' + esc(R.producto) + ' (' + f(R.cantidad) + ')' : '🧯 Registrar merma') + '</div>' +
        '<div style="font-size:12.5px;color:#64748b;margin:-4px 0 10px">' + (R ? 'Cambia lo que esté mal. Queda registrado quién corrigió, cuándo y qué había antes.' : 'Unidades que se dañaron después de recibirlas, por ejemplo al abrir las cajas o los paquetes. Se descuentan del stock útil.') + '</div>' +
        (!prods.length ? '<div class="empty">Todavía no se ha recibido ningún producto en este evento.</div>' :
        '<div class="grid3">' +
        '<div class="fg"><label class="lbl" for="meProd">Producto *</label><select id="meProd"><option value="">Seleccionar...</option>' + prods.map(function (p) { return '<option value="' + esc(p.producto) + '"' + (R && String(R.producto).toLowerCase() === p.producto.toLowerCase() ? ' selected' : '') + '>' + esc(p.producto) + ' (stock útil ' + f(p.stock) + ')</option>'; }).join('') + '</select></div>' +
        '<div class="fg"><label class="lbl" for="meCant">Unidades dañadas *</label><input type="number" id="meCant" min="0" step="1" placeholder="0"' + (R ? ' value="' + esc(R.cantidad) + '"' : '') + '></div>' +
        '<div class="fg"><label class="lbl" for="meFecha">Fecha *</label><input type="date" id="meFecha" value="' + (R ? esc(R.fecha) : hoy()) + '" max="' + (new Date().getFullYear() + 1) + '-12-31"></div></div>' +
        '<div class="grid2"><div class="fg"><label class="lbl" for="meTipo">Tipo de merma *</label><select id="meTipo"><option value="">Seleccionar...</option>' + tipos.map(function (t) { return '<option' + (R && R.tipo === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
        '<div class="fg"><label class="lbl" for="meObs">Observación *</label><input type="text" id="meObs" maxlength="300" placeholder="Ej: al abrir la caja 14 se reventaron 12 botellas"' + (R ? ' value="' + esc(R.obs || '') + '"' : '') + '></div></div>' +
        '<div id="meRes" style="font-size:13px;color:#b91c1c;margin-top:4px"></div>' +
        (R ? '<div class="fg" style="margin-top:10px"><label class="lbl" for="meMotivo">Motivo de la corrección *</label><input type="text" id="meMotivo" maxlength="200" placeholder="Ej: se recontó y eran menos"></div>' +
          '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-green" id="meEdBtn">💾 Guardar corrección</button><button class="btn btn-ghost" id="meEdNo">Cancelar</button></div>'
          : '<div style="margin-top:12px"><button class="btn btn-green" id="meBtn">✅ Registrar merma</button></div>')) + '</div>';
    }
    var L = e.mermas || [], tot = L.reduce(function (s, m) { return s + (Number(m.cantidad) || 0); }, 0);
    h += '<div class="card"><div class="card-title">📋 Mermas del evento' + (L.length ? ' · ' + f(tot) + ' unidades' : '') + '</div>';
    if (!L.length) h += '<div class="empty">Sin mermas registradas</div>';
    else h += '<div class="tbl-wrap"><table class="tbl" id="meTabla"><thead><tr><th>Fecha</th><th>Producto</th><th>Unidades</th><th>Tipo</th><th>Observación</th><th>Registró</th><th></th></tr></thead><tbody>' +
      L.map(function (m) { return '<tr><td>' + dma(m.fecha) + '</td><td><b>' + esc(m.producto) + '</b></td><td><b style="color:#b91c1c">' + f(m.cantidad) + '</b></td><td>' + esc(m.tipo || '') + '</td><td style="font-size:12.5px;max-width:280px">' + esc(m.obs || '') + (m.editado_por ? ' <span class="badge badge-warn" title="Corregido por ' + esc(m.editado_por) + '">corregido</span>' : '') + '</td><td>' + esc(m.usuario || '') + '</td><td style="white-space:nowrap">' +
        (abierto() ? '<button class="btn-tbl me-editar" data-id="' + m.id + '" title="Corregir" style="background:#fffbeb;border:1px solid #fde68a;color:#92400e">✏️</button> <button class="btn-tbl btn-del ev-anular" data-acc="mermaAnular" data-id="' + m.id + '" data-al="evAl-mer" title="Anular">✕</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    c.innerHTML = h + '</div>'; enlazar(c);
  }
  function mermaDatos() { return { producto: val('meProd'), cantidad: val('meCant'), fecha: val('meFecha'), tipo: val('meTipo'), obs: val('meObs') }; }
  function mermaError(d) {
    var e = ev(), p = e && e.productos.filter(function (x) { return x.producto === d.producto; })[0], n = Number(d.cantidad) || 0, extra = S.merEd && S.merEd.r && S.merEd.r.producto === d.producto ? Number(S.merEd.r.cantidad) || 0 : 0;
    if (!d.producto) return 'Elige el producto.';
    if (!(n > 0)) return 'Indica cuántas unidades se dañaron.';
    if (p && n > (Number(p.stock) || 0) + extra) return 'No puede ser más que el stock útil de ' + d.producto + ' (' + f((Number(p.stock) || 0) + extra) + ').';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha)) return 'Revisa la fecha.';
    if (!d.tipo) return 'Elige el tipo de merma.';
    if (String(d.obs).trim().length < 3) return 'Escribe la observación de la merma.';
    return '';
  }
  function mermaVivo() {
    var el = $('meRes'), e = ev(); if (!el || !e) return;
    var d = mermaDatos(), p = e.productos.filter(function (x) { return x.producto === d.producto; })[0], n = Number(d.cantidad) || 0, extra = S.merEd && S.merEd.r && S.merEd.r.producto === d.producto ? Number(S.merEd.r.cantidad) || 0 : 0;
    el.textContent = p && n > 0 ? 'Stock útil de ' + p.producto + ': ' + f((Number(p.stock) || 0) + extra) + ' → ' + f((Number(p.stock) || 0) + extra - n) : '';
  }

  /* ───────────── _INV_EXPORTAR_V1 (21-dic-2026, pedido de Joel): exportar los registros del evento a Excel ─────────────
     Un libro con una hoja por tipo. Cada usuario exporta solo lo que ya puede ver (lo decide el servidor con sus casillas). */
  function cargarXlsx() {
    return new Promise(function (ok, mal) {
      if (window.XLSX) return ok(window.XLSX);
      var s = document.createElement('script'); s.src = '/sistema-rl-verfrut/frontend/lib/xlsx.full.min.js';
      s.onload = function () { window.XLSX ? ok(window.XLSX) : mal(new Error('sin XLSX')); }; s.onerror = function () { mal(new Error('no cargó')); };
      document.head.appendChild(s);
    });
  }
  function hojasEvento(e) {
    var H = [], n = function (v) { return Number(v) || 0; };
    H.push(['Productos', [['Producto', 'Por ' + unidad(1), 'Pedido', 'Recibido', 'Dañado al llegar', 'Merma', 'Usado en armado', 'Salidas justificadas', 'Stock útil', 'Falta llegar', 'Alcanza para', 'Observación']].concat((e.productos || []).map(function (p) {
      return [p.producto, p.en_receta ? n(p.por_canasta) : '', p.pedido == null ? '' : n(p.pedido), n(p.recibido), n(p.danado), n(p.merma), n(p.usado), n(p.salidas), n(p.stock), p.falta == null ? '' : n(p.falta), p.alcanza == null ? '' : n(p.alcanza), [p.danado_obs, p.merma_obs].filter(Boolean).join(' | ')];
    }))]);
    H.push(['Cuenta por día', [['Fecha', 'Saldo anterior', 'Armadas', 'Stock del día', 'Lista', 'Tickets', 'Donaciones', 'Entregadas', 'Justificadas', 'Saldo']].concat((e.dias || []).map(function (d) {
      return [dma(d.fecha), n(d.saldo_anterior), n(d.armadas), n(d.stock_dia), n(d.lista), n(d.tickets), n(d.donaciones), n(d.entregadas), n(d.cierres), n(d.saldo)];
    }))]);
    if ((e.recepciones || []).length) H.push(['Recepciones', [['Fecha', 'Producto', 'Marca', 'Contenido', 'Viene en', 'Cantidad', 'Unidades c/u', 'Unidades', 'Dañadas', 'Tipo de daño', 'Observación del daño', 'Vence', 'Recibe', 'Observaciones', 'Registró']].concat(e.recepciones.map(function (r) {
      return [dma(r.fecha), r.producto, r.marca || '', r.contenido || '', r.empaque || '', n(r.empaques), n(r.und_empaque), n(r.unidades), n(r.danado), r.danado_tipo || '', r.danado_obs || '', r.vence ? dma(r.vence) : '', r.responsable || '', r.obs || '', r.usuario || ''];
    }))]);
    if ((e.mermas || []).length) H.push(['Merma', [['Fecha', 'Producto', 'Unidades', 'Tipo', 'Observación', 'Registró', 'Corregido por']].concat(e.mermas.map(function (m) {
      return [dma(m.fecha), m.producto, n(m.cantidad), m.tipo || '', m.obs || '', m.usuario || '', m.editado_por || ''];
    }))]);
    if ((e.armados || []).length) H.push(['Armados', [['Fecha', 'Cantidad', 'Responsable', 'Observación', 'Registró']].concat(e.armados.map(function (a) { return [dma(a.fecha), n(a.cantidad), a.responsable || '', a.obs || '', a.usuario || '']; }))]);
    if ((e.jornadas || []).length) H.push(['Entregas', [['Fecha', 'Por lista', 'Por tickets', 'Sectores', 'Responsable', 'Sub responsable', 'Autoriza', 'Cerrado']].concat(e.jornadas.map(function (j) { return [dma(j.fecha), n(j.lista), n(j.tickets), j.sectores || '', j.responsable || '', j.subresponsable || '', j.autoriza || '', j.cerrado ? 'Sí' : 'No']; }))]);
    if ((e.donaciones || []).length) H.push(['Donaciones', [['Fecha', 'Cantidad', 'Recibe', 'Autoriza', 'Sustento', 'Registró']].concat(e.donaciones.map(function (d) { return [dma(d.fecha), n(d.cantidad), d.recibe || '', d.autoriza || '', d.sustento || '', d.usuario || '']; }))]);
    if ((e.cierres_lista || []).length) H.push(['Justificaciones', [['Fecha', 'Qué se justifica', 'Producto', 'Cantidad', 'En qué se usaron', 'Detalle', 'Autoriza', 'Registró']].concat(e.cierres_lista.map(function (x) { return [dma(x.fecha), x.tipo === 'PRODUCTO' ? 'Producto suelto' : unidad(2), x.producto || '', n(x.cantidad), x.destino || '', x.detalle || '', x.autoriza || '', x.usuario || '']; }))]);
    return H;
  }
  async function exportarExcel(btn) {
    var e = ev(); if (!e) return;
    var t0 = btn ? btn.innerHTML : ''; if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Preparando...'; }
    try {
      var X = await cargarXlsx(), wb = X.utils.book_new();
      hojasEvento(e).forEach(function (hj) {
        var ws = X.utils.aoa_to_sheet(hj[1]);
        ws['!cols'] = hj[1][0].map(function (_, i) { var m = 10; hj[1].forEach(function (r) { m = Math.max(m, String(r[i] == null ? '' : r[i]).length + 2); }); return { wch: Math.min(60, m) }; });
        X.utils.book_append_sheet(wb, ws, hj[0]);
      });
      var nom = ('Inventario ' + e.titulo + ' ' + e.anio + (S.sede ? ' ' + SEDE_NOMBRE[S.sede] : '') + ' ' + hoy()).replace(/[^\p{L}\p{N}\s.-]/gu, '').replace(/\s+/g, ' ').trim();
      X.writeFile(wb, nom + '.xlsx');
      aviso('evAl-inicio', 'ok', '📥 Excel descargado con ' + hojasEvento(e).length + ' hojas.');
    } catch (x) { aviso('evAl-inicio', 'err', 'No se pudo preparar el Excel. Revisa tu conexión e intenta de nuevo.'); }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = t0; } }
  }

  /* ───────────── pestaña Entrega del día ───────────── */
  function diaDe(e, fecha) {
    var d = e.dias.filter(function (x) { return x.fecha === fecha; })[0]; if (d) return d;
    var ant = 0; e.dias.forEach(function (x) { if (x.fecha < fecha) ant = x.saldo; });
    return { fecha: fecha, saldo_anterior: ant, armadas: 0, stock_dia: ant, lista: 0, tickets: 0, donaciones: 0, entregadas: 0, cierres: 0, saldo: ant };
  }
  function pEntrega() {
    var c = $('tab-ev-entrega'); if (!c) return;
    var E = S.est, e = ev(), h = cabecera('evAl-ent');
    if (!E) { c.innerHTML = h; return; }
    if (!P('entrega') && !P('reporte')) { c.innerHTML = h + restringida('Entrega del día'); enlazar(c); return; }
    if (!e) { c.innerHTML = h + sinEvento(); enlazar(c); return; }
    if (e.id === 0) { c.innerHTML = h + '<div class="alert alert-warn">El evento anterior se consulta en las pestañas 📁 Evento anterior y 📄 Reportes anteriores.</div>'; enlazar(c); return; }
    h += soloConsulta();
    var d = diaDe(e, S.fecha), j = e.jornadas.filter(function (x) { return x.fecha === S.fecha; })[0] || {}, dons = e.donaciones.filter(function (x) { return x.fecha === S.fecha; });
    var cerr = !!j.cerrado, puede = abierto() && !cerr && P('entrega'), sel = String(j.sectores || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    h += '<div class="card" style="margin-bottom:14px"><div style="display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center"><label class="lbl" style="margin:0" for="enFecha">Día de la entrega</label>' +
      '<input type="date" id="enFecha" value="' + esc(S.fecha) + '" max="' + (new Date().getFullYear() + 1) + '-12-31" style="width:auto">' + (cerr ? '<span class="badge badge-blue">Día cerrado' + (j.cerrado_por ? ' por ' + esc(j.cerrado_por) : '') + '</span>' : '') +
      (P('reporte') ? '<button class="btn btn-primary btn-sm" id="enPdf">📄 Reporte del día (PDF)</button>' : '') + '</div>' + (P('entrega') ? '' : '<div style="margin-top:8px;color:#64748b;font-size:13px">Solo consulta: no tienes habilitado registrar la entrega del día.</div>') + '</div>' +
      '<div class="grid3" style="margin-bottom:14px">' +
      '<div class="stat-card"><div class="stat-label">Saldo del día anterior</div><div class="stat-val">' + f(d.saldo_anterior) + '</div><div class="stat-sub">+ ' + f(d.armadas) + ' armadas hoy</div></div>' +
      '<div class="stat-card green"><div class="stat-label">Stock del día</div><div class="stat-val">' + f(d.stock_dia) + '</div><div class="stat-sub">saldo anterior + armadas</div></div>' +
      '<div class="stat-card amber"><div class="stat-label">Saldo que pasa a mañana</div><div class="stat-val" id="enSaldo">' + f(d.saldo) + '</div><div class="stat-sub" id="enEntTxt">' + f(d.entregadas) + ' entregadas</div></div></div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-title">🚚 Conteo de la entrega del día</div><div class="grid3">' +
      '<div class="fg"><label class="lbl">Entregadas por lista</label><input type="number" id="enLista" min="0" step="1" value="' + (j.lista || 0) + '"' + (puede ? '' : ' disabled') + '></div>' +
      '<div class="fg"><label class="lbl">Entregadas por tickets</label><input type="number" id="enTickets" min="0" step="1" value="' + (j.tickets || 0) + '"' + (puede ? '' : ' disabled') + '></div>' +
      '<div class="fg"><label class="lbl">Donaciones (se registran abajo)</label><input type="text" value="' + f(d.donaciones) + '" disabled></div>' +
      '<div class="fg"><label class="lbl">Responsable de la entrega</label><input type="text" id="enResp" list="evRespList" value="' + esc(j.responsable || '') + '"' + (puede ? '' : ' disabled') + '></div>' +
      '<div class="fg"><label class="lbl">Subresponsable (opcional)</label><input type="text" id="enSub" list="evRespList" value="' + esc(j.subresponsable || '') + '"' + (puede ? '' : ' disabled') + '></div>' +
      '<div class="fg"><label class="lbl">Autoriza las donaciones</label><input type="text" id="enAut" list="evRespList" value="' + esc(j.autoriza || '') + '"' + (puede ? '' : ' disabled') + '></div></div>' +
      '<div class="sectores-box" style="margin-top:12px"><div class="sectores-box-title">Sectores programados para este día</div><div class="sectores-box-help">Solo se marca qué sectores recogen; la cantidad por sector no se pide.</div><div class="sectores-grid">' +
      ((E.sectores || []).concat(sel.filter(function (s) { return (E.sectores || []).indexOf(s) < 0; })).map(function (s) { return '<label class="sector-check-lbl"><input type="checkbox" class="en-sec" value="' + esc(s) + '"' + (sel.indexOf(s) >= 0 ? ' checked' : '') + (puede ? '' : ' disabled') + '>' + esc(s) + '</label>'; }).join('') || '<div class="empty" style="grid-column:1/-1;padding:8px">Sin sectores</div>') + '</div></div>' +
      (puede ? '<div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px"><button class="btn btn-green" id="enBtn">💾 Guardar el conteo del día</button><button class="btn btn-amber" id="enCerrar">🔒 Cerrar el día</button></div>' : (cerr && E.config && abierto() ? '<div style="margin-top:12px"><button class="btn btn-gray" id="enReabrir">Reabrir el día</button></div>' : '')) + '</div>';
    h += '<div class="card"><div class="card-title">🤝 Donaciones del día</div>';
    if (puede) h += '<div class="grid3"><div class="fg"><label class="lbl">Cantidad *</label><input type="number" id="doCant" min="1" step="1" placeholder="0"></div>' +
      '<div class="fg"><label class="lbl">Quién recibe *</label><input type="text" id="doRec" placeholder="Institución o persona"></div>' +
      '<div class="fg"><label class="lbl">Autoriza *</label><input type="text" id="doAut" list="evRespList" value="' + esc(j.autoriza || '') + '"></div>' +
      '<div class="fg full"><label class="lbl">Sustento</label><input type="text" id="doSus" placeholder="N.° de carta o correo de autorización"></div></div><div style="margin:10px 0 12px"><button class="btn btn-primary" id="doBtn">Agregar donación</button></div>';
    if (!dons.length) h += '<div class="empty">Sin donaciones este día</div>';
    else h += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Quién recibe</th><th>Cantidad</th><th>Autoriza</th><th>Sustento</th><th>Registró</th><th></th></tr></thead><tbody>' +
      dons.map(function (x) { return '<tr><td><b>' + esc(x.recibe) + '</b></td><td>' + f(x.cantidad) + '</td><td>' + esc(x.autoriza) + '</td><td>' + esc(x.sustento || '') + '</td><td>' + esc(x.usuario || '') + '</td><td>' + (puede ? '<button class="btn-tbl btn-del ev-anular" data-acc="donacionAnular" data-id="' + x.id + '" data-al="evAl-ent" title="Anular">✕</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    c.innerHTML = h + '</div>'; enlazar(c);
  }
  function saldoVivo() {
    var e = ev(); if (!e || !$('enLista')) return;
    var d = diaDe(e, S.fecha), ent = (parseInt(val('enLista'), 10) || 0) + (parseInt(val('enTickets'), 10) || 0) + d.donaciones, s = d.stock_dia - ent - d.cierres;
    $('enSaldo').textContent = s < 0 ? 'faltan ' + f(-s) : f(s); $('enSaldo').style.color = s < 0 ? '#dc2626' : '';
    $('enEntTxt').textContent = f(ent) + ' entregadas';
  }

  /* ───────────── pestaña Configuración ───────────── */
  function pConfig() {
    var c = $('tab-ev-config'); if (!c) return;
    var E = S.est, e = ev();
    if (!E) { c.innerHTML = cabecera('evAl-cfg'); return; }
    if (!E.config) {
      c.innerHTML = '<div class="card" style="text-align:center;padding:36px 20px"><div style="font-size:40px">🔒</div><div style="font-size:17px;font-weight:800;color:#0a2463;margin-top:8px">Configuración restringida</div>' +
        '<div style="color:#475569;margin-top:8px;font-size:14px;line-height:1.5">No puedes ingresar: esta parte está restringida por temas de seguridad.<br>Si necesitas acceso, llama a <b>Joel Timoteo</b> para que te lo habilite.</div></div>';
      return;
    }
    var n = S.nuevo || !e, x = n ? { titulo: '', anio: new Date().getFullYear(), tipo: 'CANASTA', desde: '', hasta: '', previstas: '' } : e;
    var h = cabecera('evAl-cfg') + '<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><div class="card-title" style="margin:0">' + (n ? '➕ Crear evento' : '✏️ Datos del evento') + '</div>' +
      (n ? (e ? '<button class="btn btn-gray btn-sm" id="cfCancelar">Cancelar</button>' : '') : '<button class="btn btn-primary btn-sm" id="cfNuevo">➕ Crear otro evento</button>') + '</div><div class="grid3" style="margin-top:12px">' +
      (n && S.sede ? '<div class="fg full" id="cfSedeNota" style="color:#0a2463;font-weight:700;font-size:13px">📍 Este evento se creará en la sede ' + esc(SEDE_NOMBRE[S.sede]) + '. Solo lo verá y lo usará esa sede.</div>' : '') +
      '<div class="fg full"><label class="lbl">Título del evento *</label><input type="text" id="cfTit" value="' + esc(x.titulo) + '" placeholder="Ej: Entrega de canasta navideña"></div>' +
      '<div class="fg"><label class="lbl">Año *</label><input type="number" id="cfAnio" min="2020" max="2100" value="' + esc(x.anio) + '"></div>' +
      '<div class="fg"><label class="lbl">Qué se entrega *</label><select id="cfTipo"><option value="CANASTA"' + (x.tipo === 'CANASTA' ? ' selected' : '') + '>Canasta</option><option value="BOLSA"' + (x.tipo === 'BOLSA' ? ' selected' : '') + '>Bolsa de víveres</option><option value="OTRO"' + (x.tipo === 'OTRO' ? ' selected' : '') + '>Otro</option></select></div>' +
      '<div class="fg"><label class="lbl">Cantidad prevista</label><input type="number" id="cfPrev" min="0" step="1" value="' + esc(x.previstas == null ? '' : x.previstas) + '"></div>' +
      '<div class="fg"><label class="lbl">Armado y entrega: desde</label><input type="date" id="cfDesde" value="' + esc(x.desde || '') + '" max="2100-12-31"></div>' +
      '<div class="fg"><label class="lbl">Hasta</label><input type="date" id="cfHasta" value="' + esc(x.hasta || '') + '" max="2100-12-31"></div></div>' +
      '<div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px"><button class="btn btn-green" id="cfGuardar">💾 ' + (n ? 'Crear evento' : 'Guardar cambios') + '</button>' +
      (!n && e.estado !== 'CERRADO' ? '<button class="btn btn-amber" id="cfCerrar">🔒 Cerrar evento</button>' : '') + (!n && e.estado === 'CERRADO' ? '<button class="btn btn-gray" id="cfReabrir">Reabrir evento</button>' : '') + '</div></div>';
    if (!n && e.id !== 0 && e.estado === 'ABIERTO') {
      if (!S.recetaEd || S.recetaEd.id !== e.id) S.recetaEd = { id: e.id, items: e.receta.map(function (r) { return { producto: r.producto, cantidad: r.cantidad, unidad: r.unidad || '', pedido: r.pedido == null ? '' : r.pedido }; }) };
      if (!S.recetaEd.items.length) S.recetaEd.items.push({ producto: '', cantidad: 1, unidad: '', pedido: '' });
      h += '<div class="card"><div class="card-title">🧾 Qué lleva cada ' + esc(unidad(1)) + ' de este evento</div><div style="color:#475569;font-size:13px;margin-bottom:10px">Al armar, de cada producto se descuenta esta cantidad por ' + esc(unidad(1)) + '. «Pedido» es el total que se espera recibir (opcional). Si cambias la lista después de armar, lo ya armado no se altera.</div><div id="evAl-rec2"></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Producto</th><th>Por ' + esc(unidad(1)) + '</th><th>Unidad</th><th>Pedido</th><th></th></tr></thead><tbody>' +
        S.recetaEd.items.map(function (r, i) { return '<tr><td><input type="text" class="re-in" data-i="' + i + '" data-k="producto" value="' + esc(r.producto) + '" placeholder="Ej: Panetón"></td><td><input type="number" class="re-in" data-i="' + i + '" data-k="cantidad" min="0" step="0.01" value="' + esc(r.cantidad) + '" style="width:90px"></td><td><input type="text" class="re-in" data-i="' + i + '" data-k="unidad" value="' + esc(r.unidad) + '" placeholder="unidad, lata, kg" style="width:120px"></td><td><input type="number" class="re-in" data-i="' + i + '" data-k="pedido" min="0" step="1" value="' + esc(r.pedido) + '" style="width:120px"></td><td><button class="btn-tbl btn-del re-del" data-i="' + i + '" title="Quitar">✕</button></td></tr>'; }).join('') +
        '</tbody></table></div><div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px"><button class="btn btn-gray" id="reMas">➕ Agregar producto</button><button class="btn btn-green" id="reGuardar">💾 Guardar la lista</button></div></div>';
    }
    c.innerHTML = h; enlazar(c);
  }


  /* ───────────── _INV_DASHBOARD_V1 (14-dic-2026, pedido de Joel): Dashboard en vivo de los ingresos ─────────────
     Solo administradores (rol administrador) con la casilla Actividad (inv_actividad; Joel la tiene siempre). Muestra lo que se
     va registrando: unidades recibidas hoy, avance de cada producto contra lo pedido, ingresos de hoy por persona y los últimos
     ingresos (lo nuevo resaltado). Se actualiza solo cada 20 segundos mientras la pestaña está abierta. Solo lectura: usa los mismos
     datos que Evento y Actividad (el servidor ya exige la casilla para Actividad). */
  var DASH = { reloj: null, desde: '', t: 0, cargando: false };
  var esAdminRol = function () { return /^admin/i.test(String(usr().rol || '').trim()); };
  var dashPermitido = function () { return esAdminRol() && P('actividad'); };
  async function dashRefrescar() {
    if (DASH.cargando) return; DASH.cargando = true;
    try { await cargar(S.id); await actCargar(); DASH.t = Date.now(); } finally { DASH.cargando = false; }
    if (S.tab === 'dashboard') pDashboard();
  }
  function dashReloj() {
    if (DASH.reloj) return;
    DASH.reloj = setInterval(function () {
      if (S.tab !== 'dashboard') { clearInterval(DASH.reloj); DASH.reloj = null; DASH.desde = ''; return; }
      if (document.hidden) return;
      dashRefrescar();
    }, S.dashMs || 20000);
  }
  function pDashboard() {
    var c = $('tab-ev-dashboard'); if (!c) return;
    var E = S.est, e = ev(), h = cabecera('evAl-dash');
    if (!E) { c.innerHTML = h; return; }
    if (!dashPermitido()) { c.innerHTML = h + restringida('El Dashboard'); enlazar(c); return; }
    if (!e) { c.innerHTML = h + sinEvento(); enlazar(c); return; }
    dashReloj();
    var D = (ACT.datos && ACT.ev === e.id) ? ACT.datos : null;
    if (!D && !ACT.cargando && !(ACT.error && ACT.ev === e.id)) actCargar();
    var hy = hoy(), MV = D ? (D.movimientos || []) : [];
    var REC = MV.filter(function (m) { return m.tipo === 'RECEPCION'; });
    if (D && DASH.desde === '') DASH.desde = (REC[0] || {}).ts || '0';
    var recHoy = REC.filter(function (m) { return !m.anulado && diaLima(m.ts) === hy; });
    var undHoy = recHoy.reduce(function (s, m) { return s + (Number(m.cantidad) || 0); }, 0);
    var PR = e.productos || [], pedT = 0, recT = 0;
    PR.forEach(function (p) { if (p.pedido != null) { pedT += Number(p.pedido) || 0; recT += Math.min(Number(p.recibido) || 0, Number(p.pedido) || 0); } });
    var pctT = pedT > 0 ? Math.round(recT / pedT * 100) : null;
    var dd = hy.split('-').reverse().join('/');
    h += '<div class="card" style="margin-bottom:14px"><div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between"><div><div class="card-title" style="margin:0">📊 Dashboard en vivo · ' + esc(nombreEv(e)) + '</div>' +
      '<div style="color:#64748b;font-size:12.5px;margin-top:4px">Lo que registran los usuarios aparece aquí solo. Se actualiza cada 20 segundos. ' +
      (DASH.t || ACT.t ? 'Última actualización: <b id="dbHora">' + esc(horaL(new Date(DASH.t || ACT.t).toISOString(), true)) + '</b>' : '') + '</div></div>' +
      '<button class="btn btn-gray btn-sm" id="dbBtn" type="button">🔄 Actualizar ahora</button></div>' +
      (ACT.error && ACT.ev === e.id ? '<div class="alert alert-err" style="margin-top:10px">' + esc(ACT.error) + '</div>' : '') + '</div>';
    h += '<div class="grid3" style="margin-bottom:14px">' +
      '<div class="stat-card green"><div class="stat-label">Unidades recibidas hoy (' + esc(dd) + ')</div><div class="stat-val" id="dbUndHoy">' + (D ? f(undHoy) : '…') + '</div><div class="stat-sub">' + (D ? f(recHoy.length) + ' ' + (recHoy.length === 1 ? 'ingreso registrado' : 'ingresos registrados') : 'cargando…') + '</div></div>' +
      '<div class="stat-card"><div class="stat-label">Avance de lo pedido</div><div class="stat-val">' + (pctT == null ? '—' : pctT + '%') + '</div><div class="stat-sub">' + (pedT > 0 ? f(recT) + ' de ' + f(pedT) + ' unidades' : 'sin cantidades pedidas') + '</div></div>' +
      '<div class="stat-card amber"><div class="stat-label">' + esc(unidad(2)) + ' que se pueden armar</div><div class="stat-val">' + f(e.max_armables) + '</div><div class="stat-sub">' + f(e.armadas) + ' armadas · ' + f(e.entregadas) + ' entregadas</div></div></div>';
    h += graficosDash(e, D);   /* _INV_GRAFICOS_V1 */
    h += '<div class="card" style="margin-bottom:14px"><div class="card-title">📦 Avance por producto</div>';
    if (!PR.length) h += '<div class="empty">Aún no hay productos en este evento.</div>';
    else h += '<div class="tbl-wrap"><table class="tbl" id="dbProd"><thead><tr><th>Producto</th><th>Pedido</th><th>Recibido</th><th style="min-width:160px">Avance</th><th>En almacén</th></tr></thead><tbody>' +
      PR.map(function (p) {
        var ped = p.pedido == null ? null : Number(p.pedido) || 0, rc = Number(p.recibido) || 0, pc = ped ? Math.min(100, Math.round(rc / ped * 100)) : null;
        var col = pc == null ? '#94a3b8' : pc >= 100 ? '#16a34a' : pc >= 50 ? '#f59e0b' : '#dc2626';
        return '<tr><td><b>' + esc(p.producto) + '</b></td><td>' + (ped == null ? '—' : f(ped)) + '</td><td><b>' + f(rc) + '</b></td><td>' +
          (pc == null ? '<span style="color:#64748b">sin pedido</span>' : '<div style="display:flex;align-items:center;gap:8px"><div style="flex:1;background:#e2e8f0;border-radius:6px;height:10px;overflow:hidden"><div style="width:' + pc + '%;height:100%;background:' + col + '"></div></div><b style="min-width:38px;text-align:right">' + pc + '%</b></div>') +
          '</td><td>' + f(p.stock) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    h += '</div>';
    var Q = {};
    recHoy.forEach(function (m) { var k = m.usuario || '—'; var q = Q[k] || (Q[k] = { nombre: m.nombre || k, usuario: k, n: 0, und: 0, ultimo: m.ts }); q.n++; q.und += Number(m.cantidad) || 0; if (m.ts > q.ultimo) q.ultimo = m.ts; });
    var L = Object.keys(Q).map(function (k) { return Q[k]; }).sort(function (a, b) { return b.und - a.und; });
    h += '<div class="card" style="margin-bottom:14px"><div class="card-title">👥 Ingresos de hoy por persona</div>';
    if (!D) h += '<div class="empty">⏳ Cargando...</div>';
    else if (!L.length) h += '<div class="empty">Hoy todavía nadie ha registrado ingresos.</div>';
    else h += '<div class="tbl-wrap"><table class="tbl" id="dbPersonas"><thead><tr><th>Persona</th><th>Ingresos</th><th>Unidades</th><th>Último</th></tr></thead><tbody>' +
      L.map(function (p) { return '<tr><td><b>' + esc(p.nombre) + '</b><br><span style="color:#64748b;font-size:11.5px">' + esc(p.usuario) + '</span></td><td>' + f(p.n) + '</td><td><b>' + f(p.und) + '</b></td><td>' + esc(horaL(p.ultimo, true)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '</div>';
    var UL = REC.slice(0, 15);
    h += '<div class="card"><div class="card-title">🕒 Últimos ingresos (lo último primero)</div>';
    if (!D) h += '<div class="empty">⏳ Cargando...</div>';
    else if (!UL.length) h += '<div class="empty">Todavía no hay ingresos en este evento.</div>';
    else h += '<div class="tbl-wrap"><table class="tbl" id="dbUltimos"><thead><tr><th>Fecha y hora</th><th>Quién</th><th>Qué ingresó</th></tr></thead><tbody>' +
      UL.map(function (m) {
        var nuevo = DASH.desde && DASH.desde !== '0' ? m.ts > DASH.desde : (DASH.desde === '0');
        return '<tr' + (nuevo ? ' class="db-nuevo" style="background:#ecfdf5"' : '') + '><td style="white-space:nowrap"><b>' + esc(horaL(m.ts)) + '</b>' + (nuevo ? ' <span class="badge badge-ok">nuevo</span>' : '') + '</td><td>' + esc(m.nombre) + '</td><td' + (m.anulado ? ' style="color:#94a3b8;text-decoration:line-through"' : '') + '>' + esc(m.texto) + (m.anulado ? ' (anulado)' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    h += '</div>';
    c.innerHTML = h; enlazar(c);
    var b = $('dbBtn'); if (b) b.addEventListener('click', function () { dashRefrescar(); });
  }


  /* ───────────── _INV_GRAFICOS_V2 (21-dic-2026, pedido de Joel: "los gráficos no se ven bien, modernizarlos") ─────────────
     Barras horizontales con el nombre completo del producto, colores por significado (usado, dañado y merma, salidas, stock útil),
     cifras al pasar el mouse o tocar, y tamaño calculado al ancho de la pantalla para que en el celular no se encoja la letra.
     Se mantienen los mismos ids (grEntrega, grStock, grMerca, grArmEnt). Sin librerías. */
  var GC = { azul: '#2563eb', verde: '#16a34a', ambar: '#f59e0b', rojo: '#dc2626', gris: '#94a3b8', tinta: '#0f172a', suave: '#64748b', linea: '#e2e8f0' };
  var corto = function (n) { n = Number(n) || 0; var a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e4 ? Math.round(n / 1e3) + 'k' : f(n); };
  var ddmmC = function (s) { var p = String(s || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : String(s || ''); };
  var anchoG = function () { var w = 0; try { var c = document.getElementById('tab-ev-dashboard'); w = c && c.clientWidth ? c.clientWidth - 48 : (window.innerWidth || 800) - 64; } catch (e) { w = 700; } return Math.max(300, Math.min(1400, w)); };
  var redondo = function (max) { if (max <= 5) return 5; var p = Math.pow(10, Math.floor(Math.log10(max))), m = max / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
  function leyenda(series) {
    return '<div style="display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;color:#334155;margin:2px 0 10px">' + series.map(function (s) {
      return '<span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;border-radius:3px;background:' + s.color + ';display:inline-block"></span>' + esc(s.nombre) + '</span>'; }).join('') + '</div>';
  }
  /* filas de barras apiladas horizontales: filas [{nombre, partes:[valores], total, nota}], series [{nombre, color}] */
  function svgFilas(id, filas, series) {
    if (!filas.length) return '<div class="empty">Sin datos todavía.</div>';
    var W = anchoG(), angosto = W < 560, fila = angosto ? 60 : 46, H = filas.length * fila + 6, max = 0, h = '';
    filas.forEach(function (r) { var t = r.partes.reduce(function (s, v) { return s + Math.max(0, Number(v) || 0); }, 0); if (t > max) max = t; }); if (!max) max = 1;
    filas.forEach(function (r, i) {
      var y = i * fila, x = 0, bw = W, nom = String(r.nombre);
      h += '<text x="0" y="' + (y + 15) + '" font-size="13" font-weight="600" fill="' + GC.tinta + '">' + esc(nom.length > (angosto ? 44 : 90) ? nom.slice(0, angosto ? 43 : 89) + '…' : nom) + '<title>' + esc(nom) + '</title></text>';
      if (r.nota) h += angosto ? '<text x="0" y="' + (y + 52) + '" font-size="12" fill="' + GC.suave + '">' + esc(r.nota) + '</text>'   /* celular: la nota va debajo para no tapar el nombre */
        : '<text x="' + W + '" y="' + (y + 15) + '" text-anchor="end" font-size="12" fill="' + GC.suave + '">' + esc(r.nota) + '</text>';
      h += '<rect x="0" y="' + (y + 22) + '" width="' + W + '" height="14" rx="7" fill="#f1f5f9"/>';
      r.partes.forEach(function (v, j) {
        v = Math.max(0, Number(v) || 0); if (!v) return;
        var w = bw * v / max;
        h += '<rect x="' + x.toFixed(1) + '" y="' + (y + 22) + '" width="' + Math.max(2, w).toFixed(1) + '" height="14" fill="' + series[j].color + '"><title>' + esc(nom + ' · ' + series[j].nombre + ': ' + f(v)) + '</title></rect>';
        x += w;
      });
    });
    return leyenda(series) + '<svg id="' + id + '" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="max-width:100%;height:auto;display:block;overflow:visible" role="img" aria-label="' + esc(series.map(function (s) { return s.nombre; }).join(', ')) + '">' + h + '</svg>';
  }
  /* tendencia por dia: fechas ['YYYY-MM-DD'], series [{nombre, color, valores:[]}] */
  function svgLineas(id, fechas, series) {
    if (!fechas.length) return '<div class="empty">Sin datos todavía.</div>';
    var W = anchoG(), H = W < 480 ? 220 : 260, iz = 44, de = 16, ar = 18, ab = 30, aw = W - iz - de, ah = H - ar - ab;
    var max = 0; series.forEach(function (s) { s.valores.forEach(function (v) { if ((Number(v) || 0) > max) max = Number(v) || 0; }); }); max = redondo(max || 1);
    var n = fechas.length, X = function (i) { return n === 1 ? iz + aw / 2 : iz + aw * i / (n - 1); }, Y = function (v) { return ar + ah - ah * (Number(v) || 0) / max; }, h = '';
    for (var k = 0; k <= 4; k++) { var y = ar + ah - ah * k / 4; h += '<line x1="' + iz + '" x2="' + (W - de) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + GC.linea + '"' + (k ? ' stroke-dasharray="3 4"' : '') + '/><text x="' + (iz - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11.5" fill="' + GC.suave + '">' + corto(max * k / 4) + '</text>'; }
    var paso = Math.max(1, Math.ceil(n / Math.max(3, Math.floor(aw / 64))));
    fechas.forEach(function (d, i) { if (i % paso === 0 || i === n - 1) h += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11.5" fill="#334155">' + esc(ddmmC(d)) + '</text>'; });
    series.forEach(function (s) {
      var pts = s.valores.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
      if (n > 1) {
        h += '<polygon points="' + X(0).toFixed(1) + ',' + (ar + ah) + ' ' + pts.join(' ') + ' ' + X(n - 1).toFixed(1) + ',' + (ar + ah) + '" fill="' + s.color + '" fill-opacity="0.08" stroke="none"/>';
        h += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + s.color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
      }
      s.valores.forEach(function (v, i) { h += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="' + (n > 30 ? 2.5 : 4) + '" fill="#fff" stroke="' + s.color + '" stroke-width="2"><title>' + esc(ddmmC(fechas[i]) + ' · ' + s.nombre + ': ' + f(v)) + '</title></circle>'; });
    });
    return leyenda(series) + '<svg id="' + id + '" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="max-width:100%;height:auto;display:block" role="img" aria-label="' + esc(series.map(function (s) { return s.nombre; }).join(' y ')) + ' por día">' + h + '</svg>';
  }
  function graficosDash(e, D) {
    var tarjeta = function (t, sub, cuerpo) { return '<div class="card" style="margin-bottom:14px"><div class="card-title">' + t + '</div>' + (sub ? '<div style="color:#64748b;font-size:12.5px;margin:-4px 0 8px">' + sub + '</div>' : '') + cuerpo + '</div>'; };
    var h = '', U = unidad(2), PR = e.productos || [];
    var dan = PR.reduce(function (s, p) { return s + (Number(p.danado) || 0); }, 0), mer = PR.reduce(function (s, p) { return s + (Number(p.merma) || 0); }, 0);
    var chip = function (t, v, c) { return '<div style="flex:1;min-width:120px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px"><div style="font-size:12px;color:#64748b">' + t + '</div><div style="font-size:22px;font-weight:800;color:' + (c || GC.tinta) + '">' + f(v) + '</div></div>'; };
    /* 1. canastas: armadas = entregadas + justificadas + en almacen */
    var U1 = U.charAt(0).toUpperCase() + U.slice(1);
    h += tarjeta('📊 ' + esc(U1) + ': entrega y almacén', 'De lo armado, cuánto ya se entregó, cuánto se justificó al cierre y cuánto queda en almacén.',
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">' + chip('Armadas', e.armadas) + chip('Entregadas', e.entregadas, GC.verde) + chip('En almacén', Math.max(0, Number(e.saldo) || 0), '#b45309') + chip('Dañado y merma (unid.)', dan + mer, GC.rojo) + '</div>' +
      svgFilas('grEntrega', [{ nombre: U1 + (e.previstas ? ' (previstas ' + f(e.previstas) + ')' : ''), partes: [e.entregadas, e.cierres, Math.max(0, Number(e.saldo) || 0)], nota: f(e.armadas) + ' armadas' }],
        [{ nombre: 'Entregadas', color: GC.verde }, { nombre: 'Justificadas al cierre', color: GC.gris }, { nombre: 'En almacén', color: GC.ambar }]));
    /* 2. productos: recibido = usado + danado y merma + salidas + stock util */
    h += tarjeta('📦 Productos: en qué se fue lo recibido', 'Cada barra es lo recibido del producto: lo usado en el armado, lo dañado (al llegar o merma), las salidas justificadas y el stock útil que queda.',
      svgFilas('grStock', PR.map(function (p) {
        return { nombre: p.producto, partes: [p.usado, (Number(p.danado) || 0) + (Number(p.merma) || 0), p.salidas, Math.max(0, Number(p.stock) || 0)], nota: 'stock útil ' + f(Math.max(0, Number(p.stock) || 0)) + ' de ' + f(p.recibido) };
      }), [{ nombre: 'Usado en armado', color: GC.azul }, { nombre: 'Dañado y merma', color: GC.rojo }, { nombre: 'Salidas justificadas', color: GC.gris }, { nombre: 'Stock útil', color: GC.verde }]));
    /* 3. tendencia diaria de mercaderia: ingresos y salidas (armado, salidas y merma) */
    var PD = (D && D.porDia) || [];
    h += tarjeta('📈 Tendencia diaria de mercadería', 'Unidades que ingresaron (recepciones, sin lo dañado) y que salieron (consumo del armado, salidas justificadas y merma), por día.',
      !D ? '<div class="empty">⏳ Cargando...</div>' : svgLineas('grMerca', PD.map(function (x) { return x.fecha; }), [{ nombre: 'Ingresos', color: GC.verde, valores: PD.map(function (x) { return x.ingresos; }) }, { nombre: 'Salidas', color: GC.rojo, valores: PD.map(function (x) { return x.salidas; }) }]));
    /* 4. tendencia diaria de armado y entrega */
    var DI = e.dias || [];
    h += tarjeta('📉 Tendencia diaria de armado y entrega', esc(U1) + ' armadas y entregadas (lista + tickets + donaciones) cada día.',
      svgLineas('grArmEnt', DI.map(function (x) { return x.fecha; }), [{ nombre: 'Armadas', color: GC.azul, valores: DI.map(function (x) { return x.armadas; }) }, { nombre: 'Entregadas', color: GC.verde, valores: DI.map(function (x) { return x.entregadas; }) }]));
    return h;
  }

  /* ───────────── pestaña Actividad (_INV_ACTIVIDAD_V1): quién registró qué y a qué hora ───────────── */
  var ACT = { datos: null, ev: null, t: 0, reloj: null, cargando: false, error: '', nuevoDesde: '', quien: '' };
  var TIPO_ACT = { RECEPCION: ['📦', 'Recepción'], ARMADO: ['🧺', 'Armado'], MERMA: ['🧯', 'Merma'], ENTREGA: ['🚚', 'Entrega del día'], CIERRE_DIA: ['🔒', 'Cierre del día'], DONACION: ['🤝', 'Donación'], JUSTIFICACION: ['📝', 'Justificación'], ANULACION: ['✕', 'Anulación'], EDICION: ['✏️', 'Corrección'] };
  var horaL = function (iso, soloHora) { try { var o = { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }; if (!soloHora) { o.day = '2-digit'; o.month = '2-digit'; } return new Date(iso).toLocaleString('es-PE', o); } catch (e) { return String(iso || ''); } };
  async function actCargar() {
    var e = ev(); if (!e || !P('actividad') || ACT.cargando) return;
    ACT.cargando = true;
    var j = await api('actividad', { evento_id: e.id });
    ACT.cargando = false; ACT.t = Date.now();
    if (!j.success) { ACT.error = j.error || 'No se pudo cargar la actividad.'; if (ACT.ev !== e.id) ACT.datos = null; ACT.ev = e.id; }
    else {
      ACT.error = '';
      /* se resalta como «nuevo» lo que llegó después de abrir la pestaña (hasta salir de ella o cambiar de evento) */
      if (ACT.nuevoDesde === '' || ACT.ev !== e.id) ACT.nuevoDesde = ((j.movimientos || [])[0] || {}).ts || '0';
      ACT.datos = j; ACT.ev = e.id;
    }
    if (S.tab === 'actividad') pActividad();
    else if (S.tab === 'inicio' && esDueno(usr())) pInicio();   /* _INV_BIENV_DUENO_V1: el saludo del dueño muestra quién registra hoy */
    else if (S.tab === 'dashboard') pDashboard();   /* _INV_DASHBOARD_V1 */
  }
  function actReloj() {
    if (ACT.reloj) return;
    ACT.reloj = setInterval(function () {
      if (S.tab !== 'actividad') { clearInterval(ACT.reloj); ACT.reloj = null; ACT.nuevoDesde = ''; return; }
      if (document.hidden) return;
      actCargar();
    }, S.actMs || 20000);
  }
  function pActividad() {
    var c = $('tab-ev-actividad'); if (!c) return;
    var E = S.est, e = ev(), h = cabecera('evAl-act');
    if (!E) { c.innerHTML = h; return; }
    if (!P('actividad')) { c.innerHTML = h + restringida('Actividad'); enlazar(c); return; }
    if (!e) { c.innerHTML = h + sinEvento(); enlazar(c); return; }
    var D = (ACT.datos && ACT.ev === e.id) ? ACT.datos : null;
    actReloj();
    if (ACT.ev !== e.id || (!D && !ACT.error)) { c.innerHTML = h + '<div class="card"><div class="empty">⏳ Cargando la actividad...</div></div>'; enlazar(c); ACT.error = ''; ACT.ev = e.id; ACT.datos = null; ACT.quien = ''; ACT.nuevoDesde = ''; actCargar(); return; }
    if (D && Date.now() - ACT.t > (S.actMs || 20000)) actCargar();
    h += '<div class="card" style="margin-bottom:14px"><div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between"><div><div class="card-title" style="margin:0">📡 Actividad del evento</div>' +
      '<div style="color:#64748b;font-size:12.5px;margin-top:4px">Quién registró qué y a qué hora. Se actualiza sola cada 20 segundos. <span id="acHora">' + (ACT.t ? 'Última actualización: ' + esc(horaL(new Date(ACT.t).toISOString(), true)) : '') + '</span></div></div>' +
      '<button class="btn btn-gray btn-sm" id="acBtn" type="button">🔄 Actualizar ahora</button></div>' +
      (ACT.error ? '<div class="alert alert-err" style="margin-top:10px" id="acError">' + esc(ACT.error) + '</div>' : '') + '</div>';
    if (!D) { c.innerHTML = h; enlazar(c); enlazarAct(c); return; }
    var hy = D.hoy || {};
    h += '<div class="grid3" style="margin-bottom:14px">' +
      '<div class="stat-card"><div class="stat-label">Movimientos de hoy</div><div class="stat-val">' + f(hy.movimientos) + '</div><div class="stat-sub">' + f(D.total) + ' en todo el evento</div></div>' +
      '<div class="stat-card green"><div class="stat-label">Unidades recibidas hoy</div><div class="stat-val">' + f(hy.recibidas) + '</div><div class="stat-sub">productos que entraron al almacén</div></div>' +
      '<div class="stat-card amber"><div class="stat-label">Armadas hoy</div><div class="stat-val">' + f(hy.armadas) + '</div><div class="stat-sub">' + (hy.donadas ? f(hy.donadas) + ' donadas hoy' : esc(unidad(2))) + '</div></div></div>';
    var PU = D.porUsuario || [];
    h += '<div class="card" style="margin-bottom:14px"><div class="card-title">👥 Resumen por persona</div>';
    if (!PU.length) h += '<div class="empty">Todavía nadie ha registrado en este evento.</div>';
    else h += '<div class="tbl-wrap"><table class="tbl" id="acPersonas"><thead><tr><th>Persona</th><th>Movimientos</th><th>Recepciones</th><th>Unidades recibidas</th><th>Armados</th><th>' + esc(unidad(2)) + ' armadas</th><th>Conteos de entrega</th><th>Donaciones</th><th>Justificaciones</th><th>Anulaciones</th><th>Último movimiento</th></tr></thead><tbody>' +
      PU.map(function (p) { return '<tr><td><b>' + esc(p.nombre) + '</b><br><span style="color:#64748b;font-size:11.5px">' + esc(p.usuario) + '</span></td><td><b>' + f(p.movimientos) + '</b></td><td>' + f(p.recepciones) + '</td><td>' + f(p.recibidas) + '</td><td>' + f(p.armados) + '</td><td>' + f(p.armadas) + '</td><td>' + f(p.conteos) + '</td><td>' + f(p.donaciones) + (p.donadas ? ' (' + f(p.donadas) + ')' : '') + '</td><td>' + f(p.justificaciones) + '</td><td>' + (p.anulaciones ? '<b style="color:#b91c1c">' + f(p.anulaciones) + '</b>' : '0') + '</td><td>' + esc(horaL(p.ultimo)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '</div>';
    var MV = (D.movimientos || []).filter(function (m) { return !ACT.quien || m.usuario === ACT.quien; });
    h += '<div class="card"><div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;margin-bottom:10px"><div class="card-title" style="margin:0">🕒 Movimientos (lo último primero)</div>' +
      '<select id="acQuien" style="width:auto;min-width:200px"><option value="">Todas las personas</option>' + PU.map(function (p) { return '<option value="' + esc(p.usuario) + '"' + (ACT.quien === p.usuario ? ' selected' : '') + '>' + esc(p.nombre) + '</option>'; }).join('') + '</select></div>';
    if (!MV.length) h += '<div class="empty">Sin movimientos.</div>';
    else h += '<div class="tbl-wrap"><table class="tbl" id="acMovs"><thead><tr><th>Fecha y hora</th><th>Quién</th><th>Tipo</th><th>Qué registró</th></tr></thead><tbody>' +
      MV.map(function (m) {
        var t = TIPO_ACT[m.tipo] || ['•', m.tipo], nuevo = ACT.nuevoDesde && m.ts > ACT.nuevoDesde;
        return '<tr' + (nuevo ? ' class="ac-nuevo" style="background:#ecfdf5"' : '') + '><td style="white-space:nowrap"><b>' + esc(horaL(m.ts)) + '</b>' + (nuevo ? ' <span class="badge badge-ok">nuevo</span>' : '') + '</td><td>' + esc(m.nombre) + '</td><td style="white-space:nowrap">' + t[0] + ' ' + esc(t[1]) + '</td><td' + (m.anulado ? ' style="color:#94a3b8;text-decoration:line-through"' : '') + '>' + esc(m.texto) + (m.anulado ? ' <span class="badge badge-warn" style="text-decoration:none;display:inline-block">anulado</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (D.total > (D.movimientos || []).length ? '<div style="color:#64748b;font-size:12.5px;margin-top:8px">Se muestran los ' + f((D.movimientos || []).length) + ' movimientos más recientes de ' + f(D.total) + '.</div>' : '');
    c.innerHTML = h + '</div>'; enlazar(c); enlazarAct(c);
  }
  function enlazarAct(c) {
    var b = $('acBtn'); if (b) b.addEventListener('click', function () { b.disabled = true; b.textContent = 'Actualizando...'; actCargar(); });
    var q = $('acQuien'); if (q) q.addEventListener('change', function () { ACT.quien = q.value; pActividad(); });
  }

  /* ───────────── reporte del día (PDF) ───────────── */
  function reportePdf() {
    var e = ev(); if (!e || !P('reporte')) return;
    if (!window.jspdf || !window.jspdf.jsPDF) { aviso('evAl-ent', 'err', 'No se pudo cargar el generador de PDF. Recarga la página (Ctrl+F5).'); return; }
    var d = diaDe(e, S.fecha), j = e.jornadas.filter(function (x) { return x.fecha === S.fecha; })[0] || {}, dons = e.donaciones.filter(function (x) { return x.fecha === S.fecha; }), u = usr();
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), W = 210, M = 15, y = 16;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(90); doc.text(S.sede === 'OLMOS' ? 'UNIFRUTTI · SEDE OLMOS · RELACIONES LABORALES' : 'UNIFRUTTI · RAPEL y VERFRUT · RELACIONES LABORALES', M, y);
    doc.setFontSize(16); doc.setTextColor(10, 36, 99); doc.text('Reporte del día: ingresos y entrega de ' + unidad(2), M, y + 8);   /* _INV_REP_INGRESOS_V1 */
    doc.setFontSize(10); doc.setTextColor(30); doc.text(e.titulo + ' ' + e.anio + (S.sede ? ' · Sede ' + SEDE_NOMBRE[S.sede] : ''), M, y + 14);
    doc.text('Día: ' + dma(S.fecha) + (j.cerrado ? '  (día cerrado)' : '  (día abierto: cifras preliminares)'), W - M, y + 14, { align: 'right' });
    doc.setDrawColor(10, 36, 99); doc.setLineWidth(0.6); doc.line(M, y + 17, W - M, y + 17); y += 23;
    var tabla = function (head, body, opt) { doc.autoTable(Object.assign({ startY: y, head: [head], body: body, margin: { left: M, right: M }, styles: { fontSize: 10, cellPadding: 2 }, headStyles: { fillColor: [10, 36, 99] }, theme: 'grid' }, opt || {})); y = doc.lastAutoTable.finalY + 7; };
    tabla(['Cuenta del día', unidad(2)], [['Saldo del día anterior', f(d.saldo_anterior)], ['Armadas en el día', f(d.armadas)], ['Stock del día', f(d.stock_dia)], ['Entregadas por lista', f(d.lista)], ['Entregadas por tickets', f(d.tickets)], ['Donaciones', f(d.donaciones)], ['Total entregado', f(d.entregadas)], ['Saldo en almacén (pasa al día siguiente)', f(d.saldo)]],
      { columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } }, didParseCell: function (h) { if (h.section === 'body' && (h.row.index === 2 || h.row.index === 6 || h.row.index === 7)) h.cell.styles.fontStyle = 'bold'; } });
    /* _INV_REP_INGRESOS_V1 (15-dic-2026, pedido de Joel): los ingresos de productos de ese dia (recepciones) tambien van en el reporte */
    var ing = (e.recepciones || []).filter(function (x) { return x.fecha === S.fecha; });
    if (ing.length) {
      var totI = ing.reduce(function (s, x) { return s + (Number(x.unidades) || 0); }, 0);
      tabla(['Ingresos de productos del día', 'Marca / contenido', 'Empaques', 'Und. c/u', 'Unidades', 'Responsable'],
        ing.map(function (x) { return [x.producto, [x.marca, x.contenido].filter(Boolean).join(' · '), f(x.empaques) + (x.empaque ? ' ' + String(x.empaque).toLowerCase() : ''), f(x.und_empaque), f(x.unidades), x.responsable || x.usuario || '']; })
          .concat([['Total del día', '', '', '', f(totI), '']]),
        { styles: { fontSize: 9, cellPadding: 1.8 }, columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right', fontStyle: 'bold' } },
          didParseCell: function (h) { if (h.section === 'body' && h.row.index === ing.length) h.cell.styles.fontStyle = 'bold'; } });
    } else { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text('Ingresos de productos del día: no hubo ingresos este día.', M, y); y += 8; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('Sectores programados:', M, y); doc.setFont('helvetica', 'normal');
    var sec = doc.splitTextToSize(j.sectores || '—', W - 2 * M - 42); doc.text(sec, M + 42, y); y += 5 * sec.length + 4;
    if (dons.length) tabla(['Donación: quién recibe', 'Cantidad', 'Autoriza', 'Sustento'], dons.map(function (x) { return [x.recibe, f(x.cantidad), x.autoriza, x.sustento || '']; }), { columnStyles: { 1: { halign: 'right' } } });
    var rec = e.productos.filter(function (p) { return p.en_receta || p.stock; });
    if (rec.length) tabla(['Stock de productos (al momento del reporte)', 'Recibido', 'Dañado', 'Merma', 'Usado', 'Stock'], rec.map(function (p) { return [p.producto, f(p.recibido), f(Number(p.danado) || 0), f(Number(p.merma) || 0), f(p.usado + p.salidas), f(p.stock)]; }), { columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right', fontStyle: 'bold' } } });   /* _INV_MERMA_V1 */   /* _INV_DANADO_V1 */
    if (y > 235) { doc.addPage(); y = 30; }
    y = Math.max(y + 18, 240); var cw = (W - 2 * M - 16) / 3;
    [[j.responsable, 'Responsable de la entrega'], [j.subresponsable, 'Subresponsable'], [j.autoriza, 'Autoriza las donaciones']].forEach(function (p, i) {
      var x = M + i * (cw + 8); doc.setDrawColor(40); doc.setLineWidth(0.3); doc.line(x, y, x + cw, y);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text(String(p[0] || ''), x, y + 5); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(90); doc.text(p[1], x, y + 9); doc.setTextColor(30);
    });
    doc.setFontSize(8); doc.setTextColor(110);
    doc.text('Documento confidencial de uso interno. No compartir con personas no autorizadas. Generado por el Sistema RR.LL. · ' + (u.nombre || u.usuario || '') + ' · ' + new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' }), M, 287);
    doc.save('Reporte_del_dia_' + String(e.titulo).replace(/[^A-Za-z0-9áéíóúñÁÉÍÓÚÑ]+/g, '_') + (S.sede ? '_' + SEDE_NOMBRE[S.sede] : '') + '_' + S.fecha + '.pdf');
  }

  /* ───────────── eventos de la pantalla ───────────── */
  /* _INV_REC_EDITAR_V1: pasar todas las recepciones de un nombre que no esta en la lista a un producto de la lista */
  function sinTilde(x) { return String(x || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function parecido(de, lista) {
    var w = sinTilde(de).split(/\s+/).filter(Boolean), mejor = null, pts = 0;
    lista.forEach(function (p) { var n = sinTilde(p), k = w.filter(function (x) { return (' ' + n + ' ').indexOf(' ' + x + ' ') >= 0 || n.indexOf(x) === 0; }).length; if (k === w.length && k > pts) { pts = k; mejor = p; } });
    return mejor;
  }
  function pasarA(de, n) {
    var e = ev(); if (!e) return;
    var lista = (e.receta || []).map(function (r) { return r.producto; }), sug = parecido(de, lista);
    var o = $('evPasarOv'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'evPasarOv'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:4000;padding:16px';
    o.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:480px;width:100%;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,.3)">' +
      '<div style="font-size:17px;font-weight:800;color:#1d4ed8;margin-bottom:6px">🔗 Pasar a un producto de la lista</div>' +
      '<div style="font-size:13.5px;color:#334155;margin-bottom:10px">Todas las recepciones de <b>' + esc(de) + '</b> (' + f(n) + ' unidades) pasarán al producto que elijas. Así cuentan para armar la ' + esc(unidad(1)) + '.</div>' +
      '<label class="lbl">Producto correcto *</label><select id="evPasarA" style="width:100%"><option value="">Seleccionar...</option>' + lista.map(function (p) { return '<option value="' + esc(p) + '"' + (p === sug ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>' +
      (sug ? '<div style="font-size:11.5px;color:#64748b;margin-top:4px">Sugerido por el nombre: revisa que sea el correcto.</div>' : '') +
      '<label class="lbl" style="margin-top:10px;display:block">Motivo</label><input type="text" id="evPasarMot" maxlength="200" value="Se registró con otro nombre" style="width:100%">' +
      '<div id="evPasarAl" style="margin-top:8px"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn btn-ghost" id="evPasarNo">Cancelar</button><button class="btn btn-green" id="evPasarSi">✅ Pasar ' + f(n) + ' unidades</button></div></div>';
    document.body.appendChild(o);
    $('evPasarNo').addEventListener('click', function () { o.remove(); });
    $('evPasarSi').addEventListener('click', async function () {
      var a = val('evPasarA'); if (!a) { aviso('evPasarAl', 'err', 'Elige el producto correcto.'); return; }
      var j = await enviar('recepcionRenombrar', { de: de, a: a, motivo: val('evPasarMot') }, 'evPasarAl', null, $('evPasarSi'));
      if (j) { o.remove(); aviso('evAl-inicio', 'ok', '🔗 ' + f(j.unidades) + ' unidades de ' + de + ' (' + f(j.recepciones) + ' recepción(es)) pasaron a ' + j.producto + '.'); }
    });
  }
  function enlazar(c) {
    enlazarSede(c);
    var on = function (id, evn, fn) { var el = $(id); if (el) el.addEventListener(evn, fn); };
    Array.prototype.forEach.call(c.querySelectorAll('.ev-sel'), function (s) { s.addEventListener('change', function () { if (s.value === '') return; S.nuevo = false; S.recetaEd = null; S.verCierre = false; cargar(parseInt(s.value, 10)); }); });
    Array.prototype.forEach.call(c.querySelectorAll('.ev-ir'), function (b) { b.addEventListener('click', async function () { await cargar(parseInt(b.dataset.id, 10)); ir('inicio'); var k = $('evCierre'); if (k && k.scrollIntoView) k.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); });
    Array.prototype.forEach.call(c.querySelectorAll('.ev-anular'), function (b) { b.addEventListener('click', async function () {
      var okc = typeof window.appConfirm === 'function' ? await window.appConfirm('¿Anular este registro? Las cuentas se recalculan.') : true; if (!okc) return;
      await enviar(b.dataset.acc, { id: parseInt(b.dataset.id, 10) }, b.dataset.al, 'Registro anulado.');
    }); });
    on('evDuenoAct', 'click', function () { ir('actividad'); });   /* _INV_BIENV_DUENO_V1 */
    on('evBienvenidaOk', 'click', function () { try { sessionStorage.setItem('rl_inv_bienvenida', '1'); } catch (e) {} var b = $('evBienvenida'); if (b) b.remove(); });
    /* cierre */
    var ciT = function () { var w = $('ciProdW'); if (w) w.style.display = val('ciTipo') === 'PRODUCTO' ? '' : 'none'; }; on('ciTipo', 'change', ciT); ciT();
    on('ciAbrir', 'click', function () { S.verCierre = true; pInicio(); });
    on('ciBtn', 'click', function () { enviar('cierreGuardar', { tipo: val('ciTipo'), producto: val('ciProd'), cantidad: val('ciCant'), destino: val('ciDest'), detalle: val('ciDet'), autoriza: val('ciAut'), fecha: val('ciFecha') }, 'evAl-cierre', 'Cierre registrado.', $('ciBtn')); });
    /* recepcion */
    var tot = function () {
      var lleg = (Number(val('rcN')) || 0) * (Number(val('rcU')) || 0), t = $('rcTot'); if (t) t.textContent = f(lleg);
      var k = $('rcDan'), b = $('rcDanB'), res = $('rcDanRes'); if (b) b.style.display = k && k.checked ? 'flex' : 'none';   /* _INV_DANADO_V1 */
      if (res) { var d = k && k.checked ? Number(val('rcDanN')) || 0 : 0; res.textContent = d > 0 ? 'Llegaron ' + f(lleg) + ' · dañadas ' + f(d) + ' · entran al stock ' + f(Math.max(0, lleg - d)) : ''; }
    };
    on('rcN', 'input', tot); on('rcU', 'input', tot); on('rcDan', 'change', tot); on('rcDanN', 'input', tot); tot();
    on('rcProd', 'change', function () { var w = $('rcOtroW'); if (w) w.style.display = val('rcProd') === '__otro' ? '' : 'none'; });
    /* _INV_REC_EDITAR_V1: corregir una recepcion y pasar un nombre mal escrito a un producto de la lista */
    Array.prototype.forEach.call(c.querySelectorAll('.ev-editar'), function (b) { b.addEventListener('click', function () {
      var e = ev(), r = e && (e.recepciones || []).find(function (x) { return String(x.id) === String(b.dataset.id); }); if (!r) return;
      S.recEd = { evento: e.id, r: r }; pRecepcion(); var k = $('rcCard'); if (k) window.scrollTo({ top: Math.max(0, k.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });   /* que el titulo no quede debajo de las pestanas fijas */
    }); });
    on('rcEdNo', 'click', function () { S.recEd = null; pRecepcion(); });
    on('rcEdBtn', 'click', async function () {
      if (!S.recEd) return;
      var p = val('rcProd') === '__otro' ? val('rcOtro') : val('rcProd');
      if (val('rcMotivo').length < 3) { aviso('evAl-rec', 'err', 'Indica el motivo de la corrección.'); return; }
      var de = danoError(); if (de) { aviso('evAl-rec', 'err', de); return; }   /* _INV_DANADO_V1 */
      var j = await enviar('recepcionEditar', Object.assign({ id: S.recEd.r.id, motivo: val('rcMotivo'), producto: p, marca: val('rcMarca'), contenido: val('rcCont'), empaque: val('rcEmp'), fecha: val('rcFecha'), vence: val('rcVence'), empaques: val('rcN'), und_empaque: val('rcU'), responsable: val('rcResp'), obs: val('rcObs') }, danoDatos()), 'evAl-rec', null, $('rcEdBtn'));
      if (j) { S.recEd = null; pRecepcion(); aviso('evAl-rec', 'ok', 'Recepción corregida: ' + f(j.unidades) + ' unidades de ' + p + '. Las cuentas ya se recalcularon.'); }
    });
    Array.prototype.forEach.call(c.querySelectorAll('.ev-pasar'), function (b) { b.addEventListener('click', function () { pasarA(b.dataset.de, Number(b.dataset.n) || 0); }); });
    on('rcBtn', 'click', async function () {
      var p = val('rcProd') === '__otro' ? val('rcOtro') : val('rcProd');
      var de = danoError(); if (de) { aviso('evAl-rec', 'err', de); return; }   /* _INV_DANADO_V1 */
      var j = await enviar('recepcionGuardar', Object.assign({ producto: p, marca: val('rcMarca'), contenido: val('rcCont'), empaque: val('rcEmp'), fecha: val('rcFecha'), vence: val('rcVence'), empaques: val('rcN'), und_empaque: val('rcU'), responsable: val('rcResp'), obs: val('rcObs') }, danoDatos()), 'evAl-rec', null, $('rcBtn'));
      if (j) aviso('evAl-rec', 'ok', 'Recepción registrada: ' + f(j.unidades) + ' unidades de ' + p + (Number(j.danado) > 0 ? ' (' + f(j.danado) + ' dañadas; entran ' + f(j.util) + ' al stock)' : '') + '.');
    });
    /* armar */
    on('arCant', 'input', previewArmado);
    on('arBtn', 'click', async function () {
      var n = parseInt(val('arCant'), 10) || 0; if (!n) { aviso('evAl-arm', 'err', 'Indica cuántas se armaron.'); return; }
      var okc = typeof window.appConfirm === 'function' ? await window.appConfirm('¿Confirmar el armado de ' + f(n) + ' ' + unidad(n) + '? Se descontará el stock de los productos.') : true; if (!okc) return;
      var j = await enviar('armar', { fecha: val('arFecha'), cantidad: n, responsable: val('arResp') }, 'evAl-arm', null, $('arBtn'));
      if (j) aviso('evAl-arm', 'ok', f(n) + ' ' + unidad(n) + ' armadas. El stock de productos ya se descontó.');
    });
    /* entrega */
    on('enFecha', 'change', function () { var v = val('enFecha'); if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { S.fecha = v; pEntrega(); } });
    on('enLista', 'input', saldoVivo); on('enTickets', 'input', saldoVivo);
    var jor = function () { return { fecha: S.fecha, lista: val('enLista'), tickets: val('enTickets'), responsable: val('enResp'), subresponsable: val('enSub'), autoriza: val('enAut'), sectores: Array.prototype.map.call(document.querySelectorAll('.en-sec:checked'), function (x) { return x.value; }).join(', ') }; };
    on('enBtn', 'click', function () { enviar('jornadaGuardar', jor(), 'evAl-ent', 'Conteo del día guardado.', $('enBtn')); });
    on('enCerrar', 'click', async function () {
      var okc = typeof window.appConfirm === 'function' ? await window.appConfirm('¿Cerrar la entrega del ' + dma(S.fecha) + '? Después ya no se podrá cambiar el conteo.') : true; if (!okc) return;
      var j = await api('jornadaGuardar', Object.assign({ evento_id: S.id }, jor())); if (!j.success) { aviso('evAl-ent', 'err', j.error); return; }
      await enviar('jornadaCerrar', { fecha: S.fecha }, 'evAl-ent', 'Día cerrado. Ya puedes sacar el reporte.', $('enCerrar'));
    });
    on('enReabrir', 'click', function () { enviar('jornadaReabrir', { fecha: S.fecha }, 'evAl-ent', 'Día reabierto.', $('enReabrir')); });
    on('doBtn', 'click', function () { enviar('donacionGuardar', { fecha: S.fecha, cantidad: val('doCant'), recibe: val('doRec'), autoriza: val('doAut'), sustento: val('doSus') }, 'evAl-ent', 'Donación registrada.', $('doBtn')); });
    on('enPdf', 'click', reportePdf);
    /* _INV_MERMA_V1: merma y corregir armados */
    on('meProd', 'change', mermaVivo); on('meCant', 'input', mermaVivo); mermaVivo();
    on('meBtn', 'click', async function () {
      var d = mermaDatos(), er = mermaError(d); if (er) { aviso('evAl-mer', 'err', er); return; }
      var j = await enviar('mermaGuardar', d, 'evAl-mer', null, $('meBtn'));
      if (j) aviso('evAl-mer', 'ok', '🧯 Merma registrada: ' + f(j.cantidad) + ' de ' + j.producto + '. El stock útil ya se descontó.');
    });
    Array.prototype.forEach.call(c.querySelectorAll('.me-editar'), function (b) { b.addEventListener('click', function () {
      var e = ev(), m = e && (e.mermas || []).find(function (x) { return String(x.id) === String(b.dataset.id); }); if (!m) return;
      S.merEd = { evento: e.id, r: m }; pMerma(); var k = $('meCard'); if (k) window.scrollTo({ top: Math.max(0, k.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
    }); });
    on('meEdNo', 'click', function () { S.merEd = null; pMerma(); });
    on('meEdBtn', 'click', async function () {
      if (!S.merEd) return;
      var d = mermaDatos(), er = mermaError(d); if (er) { aviso('evAl-mer', 'err', er); return; }
      if (val('meMotivo').length < 3) { aviso('evAl-mer', 'err', 'Indica el motivo de la corrección.'); return; }
      var j = await enviar('mermaEditar', Object.assign({ id: S.merEd.r.id, motivo: val('meMotivo') }, d), 'evAl-mer', null, $('meEdBtn'));
      if (j) { S.merEd = null; pMerma(); aviso('evAl-mer', 'ok', 'Merma corregida. Las cuentas ya se recalcularon.'); }
    });
    Array.prototype.forEach.call(c.querySelectorAll('.ar-editar'), function (b) { b.addEventListener('click', function () {
      var e = ev(), a = e && (e.armados || []).find(function (x) { return String(x.id) === String(b.dataset.id); }); if (!a) return;
      S.armEd = { evento: e.id, r: a }; pArmar(); var k = $('aeCard'); if (k) window.scrollTo({ top: Math.max(0, k.getBoundingClientRect().top + window.scrollY - 150), behavior: 'smooth' });
    }); });
    on('aeNo', 'click', function () { S.armEd = null; pArmar(); });
    on('aeBtn', 'click', async function () {
      if (!S.armEd) return;
      var n = parseInt(val('aeCant'), 10) || 0; if (!n) { aviso('evAl-arm', 'err', 'Indica cuántas se armaron.'); return; }
      if (val('aeMotivo').length < 3) { aviso('evAl-arm', 'err', 'Indica el motivo de la corrección.'); return; }
      var j = await enviar('armadoEditar', { id: S.armEd.r.id, fecha: val('aeFecha'), cantidad: n, responsable: val('aeResp'), obs: S.armEd.r.obs || '', motivo: val('aeMotivo') }, 'evAl-arm', null, $('aeBtn'));
      if (j) { S.armEd = null; pArmar(); aviso('evAl-arm', 'ok', 'Armado corregido a ' + f(n) + '. El stock de productos ya se recalculó.'); }
    });
    on('evXls', 'click', function () { exportarExcel($('evXls')); });   /* _INV_EXPORTAR_V1 */
    /* configuracion */
    on('cfNuevo', 'click', function () { S.nuevo = true; pConfig(); }); on('cfCancelar', 'click', function () { S.nuevo = false; pConfig(); });
    on('cfGuardar', 'click', async function () {
      var b = { titulo: val('cfTit'), anio: val('cfAnio'), tipo: val('cfTipo'), previstas: val('cfPrev'), desde: val('cfDesde'), hasta: val('cfHasta') };
      if (!(S.nuevo || !ev())) b.id = ev().id;
      var j = await enviar('eventoGuardar', b, 'evAl-cfg', 'Evento guardado.', $('cfGuardar')); if (j) { S.nuevo = false; S.recetaEd = null; pintar(); }
    });
    on('cfCerrar', 'click', async function () {
      var okc = typeof window.appConfirm === 'function' ? await window.appConfirm('¿Cerrar el evento? Quedará solo de consulta.') : true; if (!okc) return;
      enviar('eventoCerrar', {}, 'evAl-cfg', 'Evento cerrado.', $('cfCerrar'));
    });
    on('cfReabrir', 'click', function () { enviar('eventoReabrir', {}, 'evAl-cfg', 'Evento reabierto.', $('cfReabrir')); });
    Array.prototype.forEach.call(c.querySelectorAll('.re-in'), function (i) { i.addEventListener('input', function () { if (S.recetaEd) S.recetaEd.items[+i.dataset.i][i.dataset.k] = i.value; }); });
    Array.prototype.forEach.call(c.querySelectorAll('.re-del'), function (b) { b.addEventListener('click', function () { S.recetaEd.items.splice(+b.dataset.i, 1); pConfig(); }); });
    on('reMas', 'click', function () { S.recetaEd.items.push({ producto: '', cantidad: 1, unidad: '', pedido: '' }); pConfig(); });
    on('reGuardar', 'click', async function () { var j = await enviar('recetaGuardar', { items: S.recetaEd.items }, 'evAl-rec2', 'Lista guardada.', $('reGuardar')); if (j) { S.recetaEd = null; pConfig(); } });
  }
  function pintar() {
    var dl = $('evRespList');
    if (!dl) { dl = document.createElement('datalist'); dl.id = 'evRespList'; document.body.appendChild(dl); }
    dl.innerHTML = ((S.est && S.est.responsables) || []).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
    if (S.est && S.est.elegirSede) { var cs = $('tab-ev-' + S.tab); if (cs) pSede(cs); return; }   /* _INV_SEDE_V1: primero la sede */
    ({ inicio: pInicio, recepcion: pRecepcion, armar: pArmar, merma: pMerma, entrega: pEntrega, actividad: pActividad, dashboard: pDashboard, config: pConfig, gerencia: function () { if (window._invGerencia) window._invGerencia.pintar(); else { var cg = $('tab-ev-gerencia'); if (cg) cg.innerHTML = '<div class="card"><div class="empty">⏳ Cargando...</div></div>'; } } })[S.tab]();   /* _INV_GERENCIA_V1 */
  }

  async function iniciar() {
    if (!tok()) return;
    if (!armazon()) return;
    S.fecha = hoy();
    ir('inicio');
    await cargar(null);
  }
  window._invEv = { S: S, cargar: cargar, ir: ir, pintar: pintar, api: api, sede: sedeElegir, puede: P, act: ACT, actCargar: actCargar, dash: DASH };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(iniciar, 0); }); else setTimeout(iniciar, 0);
  console.log('[_INV_EVENTOS_V1] listo: inventario por eventos');
})();
