/* ═══════════════════════════════════════════════════════════════════════════
   _KPI_EXCEP_CLIMA_V1 (24-dic-2026, decision de Joel) — DÍAS DE EXCEPCIÓN POR CLIMA en la pantalla de KPIs
   · Pestaña "🌧️ Excepciones": lista, registro y anulación (con motivo) de días sin acceso a campo, trabajo remoto
     o suspensión de labores, por sede y sectores. Se pueden registrar días pasados. No bloquea el ingreso.
   · Registran: jtimoteo, lcovenas y administradores con alcance general (el servidor lo verifica).
   · Cada sede ve solo lo suyo (el servidor filtra). La emergencia personal se registra en Gestión Usuarios → 🔄 Ausencia.
   · Servidor: /api/cumpl/cumplExcepciones (leer) y /api/cumpl/guardar/cumplExcepcion (registrar / anular).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var AZ = 'https://rl-fn-verfrut.azurewebsites.net/api/cumpl/';
  var TIPOS = { SIN_ACCESO: 'Sin acceso a campo', REMOTO: 'Trabajo remoto', SUSPENSION: 'Suspensión de labores' };
  var EFECTO = {
    SIN_ACCESO: 'El día no cuenta como hábil para los plazos. Capacitaciones y visitas de campo de esos días: por reprogramar.',
    REMOTO: 'Cuenta como hábil para lo que se hace en computadora (informes, registros). Capacitaciones y visitas de campo: por reprogramar.',
    SUSPENSION: 'El día no cuenta para nada. Capacitaciones y visitas de campo de esos días: por reprogramar.'
  };
  var X = { lista: [], sectores: { PIURA: [], OLMOS: [] }, sedes: [], puede: false, hoy: '', cargado: false, error: '' };
  var ocupado = false;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dmy(s) { s = String(s || ''); return s.length >= 10 ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : s; }
  function hoyL() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function tk() { try { return sessionStorage.getItem('rl_token'); } catch (e) { return null; } }
  function toast(t, err) { try { if (window._kpi && window._kpi.aviso) { window._kpi.aviso(esc(t), err ? 'av-e' : 'av-i'); window.scrollTo(0, 0); return; } } catch (e) {} alert(t); }
  function nomSede(s) { return s === 'OLMOS' ? 'Olmos' : s === 'PIURA' ? 'Piura' : s; }
  function estado(x) { var h = X.hoy || hoyL(); return x.anulada ? 'ANULADA' : (x.desde <= h && h <= x.hasta) ? 'VIGENTE' : x.desde > h ? 'PROGRAMADA' : 'TERMINADA'; }
  function dias(x) { return Math.round((Date.parse(x.hasta + 'T00:00:00Z') - Date.parse(x.desde + 'T00:00:00Z')) / 864e5) + 1; }

  async function llamar(ruta, cuerpo) {
    var t = tk(); if (!t) return { status: 0, j: null };
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null, reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 25000);
    try {
      var op = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + t }, body: JSON.stringify(cuerpo || {}) };
      if (ctrl) op.signal = ctrl.signal;
      var r = await fetch(AZ + ruta, op);
      return { status: r.status, j: await r.json().catch(function () { return null; }) };
    } catch (e) { return { status: 0, j: null }; } finally { clearTimeout(reloj); }
  }

  function montar() {
    var tabs = $('tabs'), wrap = document.querySelector('.wrap');
    if (!tabs || !wrap || $('s-excep')) return;
    var bt = document.createElement('button');
    bt.setAttribute('data-t', 's-excep'); bt.textContent = '🌧️ Excepciones';
    var reglas = tabs.querySelector('[data-t="s-reglas"]');
    tabs.insertBefore(bt, reglas || null);
    bt.onclick = function () { if (window._kpi) window._kpi.ir('s-excep'); cargar(); };
    var sec = document.createElement('section');
    sec.id = 's-excep'; sec.className = 'sec';
    sec.innerHTML =
      '<div class="card"><h2>🌧️ DÍAS DE EXCEPCIÓN POR CLIMA</h2>' +
      '<div class="sub" style="line-height:1.55">Lluvias, vías cortadas o días de trabajo remoto. Se registran por sede y sectores, también días pasados, y los KPIs y el Cumplimiento se recalculan solos.' +
      '<br>· <b>Sin acceso a campo</b>: ' + esc(EFECTO.SIN_ACCESO) +
      '<br>· <b>Trabajo remoto</b>: ' + esc(EFECTO.REMOTO) +
      '<br>· <b>Suspensión de labores</b>: ' + esc(EFECTO.SUSPENSION) +
      '<br>Lo que queda <b>por reprogramar</b> tiene 10 días hábiles desde que termina la excepción; si no se reprograma, vuelve a contar como no ejecutado.' +
      '<br>🏠 La <b>emergencia personal</b> (por ejemplo, casa inundada) se registra en Gestión Usuarios → 🔄 Ausencia → Motivo "Emergencia personal" (puede ir sin reemplazo).</div></div>' +
      '<div class="card" id="exResumen"></div>' +
      '<div class="card" id="exFormCard" style="display:none"><h2>REGISTRAR EXCEPCIÓN</h2><div id="exForm"></div></div>' +
      '<div class="card"><h2>EXCEPCIONES REGISTRADAS</h2><div id="exLista"><div class="sub">Abre esta pestaña para cargar la lista…</div></div></div>';
    var antes = $('s-reglas');
    if (antes && antes.parentNode === wrap) wrap.insertBefore(sec, antes); else wrap.appendChild(sec);
  }

  function pintarResumen() {
    var box = $('exResumen'); if (!box) return;
    var D = window._kpi && window._kpi.D ? window._kpi.D() : null, L = (D && D.excepciones) || [];
    var R = (D && D.rango) || {};
    if (!L.length) { box.innerHTML = '<h2>EN EL PERIODO CONSULTADO</h2><div class="sub">Sin días de excepción' + (R.desde ? ' del ' + dmy(R.desde) + ' al ' + dmy(R.hasta) : '') + '.</div>'; return; }
    var porMes = {};
    L.forEach(function (x) {
      for (var d = new Date(x.desde + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= x.hasta; d.setUTCDate(d.getUTCDate() + 1)) {
        var s = d.toISOString().slice(0, 10); if (R.desde && (s < R.desde || s > R.hasta)) continue;
        var k = s.slice(0, 7) + '|' + x.sede + '|' + x.tipo; porMes[k] = (porMes[k] || 0) + 1;
      }
    });
    var filas = Object.keys(porMes).sort().map(function (k) { var p = k.split('|'); return '<tr><td>' + esc(p[0].slice(5, 7) + '/' + p[0].slice(0, 4)) + '</td><td>' + esc(nomSede(p[1])) + '</td><td>' + esc(TIPOS[p[2]] || p[2]) + '</td><td class="c"><b>' + porMes[k] + '</b></td></tr>'; }).join('');
    box.innerHTML = '<h2>EN EL PERIODO CONSULTADO' + (R.desde ? ' (' + dmy(R.desde) + ' al ' + dmy(R.hasta) + ')' : '') + '</h2>' +
      '<div class="tw"><table class="src" style="min-width:480px"><tr><th>Mes</th><th>Sede</th><th>Tipo</th><th class="c">Días (calendario)</th></tr>' + filas + '</table></div>' +
      '<div class="sub" style="margin-top:6px">El detalle de cada supervisor (🔍 Detalle y evidencia) dice qué plazo se corrió y qué quedó por reprogramar.</div>';
  }

  function pintarForm() {
    var card = $('exFormCard'), box = $('exForm'); if (!card || !box) return;
    card.style.display = X.puede ? '' : 'none';
    if (!X.puede) { box.innerHTML = ''; return; }
    var sedes = X.sedes.length ? X.sedes : ['PIURA', 'OLMOS'], h = X.hoy || hoyL();
    box.innerHTML =
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">' +
      '<label style="font-size:12px;font-weight:700">Tipo<br><select id="exTipo" class="sel" style="margin:0">' + Object.keys(TIPOS).map(function (k) { return '<option value="' + k + '">' + esc(TIPOS[k]) + '</option>'; }).join('') + '</select></label>' +
      '<label style="font-size:12px;font-weight:700">Sede<br><select id="exSede" class="sel" style="margin:0">' + sedes.map(function (s) { return '<option value="' + s + '">' + esc(nomSede(s)) + '</option>'; }).join('') + '</select></label>' +
      '<label style="font-size:12px;font-weight:700">Desde<br><input type="date" id="exDesde" class="sel" style="margin:0" value="' + h + '" max="9999-12-31"></label>' +
      '<label style="font-size:12px;font-weight:700">Hasta<br><input type="date" id="exHasta" class="sel" style="margin:0" value="' + h + '" max="9999-12-31"></label>' +
      '</div>' +
      '<div class="sub" id="exEfecto" style="margin:8px 0 4px"></div>' +
      '<div style="margin-top:8px;font-size:12px;font-weight:700">Sectores afectados</div>' +
      '<label style="font-size:13px;display:inline-flex;gap:6px;align-items:center;margin:4px 0"><input type="checkbox" id="exTodos" checked> Todos los sectores de la sede</label>' +
      '<div id="exSecs" style="display:none;flex-wrap:wrap;gap:6px 14px;margin:4px 0 6px"></div>' +
      '<label style="font-size:12px;font-weight:700;display:block;margin-top:8px">Motivo<br><input type="text" id="exMotivo" class="sel" style="margin:0;width:100%" maxlength="300" placeholder="Ej.: lluvias intensas, carretera a San Vicente cortada"></label>' +
      '<label style="font-size:12px;font-weight:700;display:block;margin-top:8px">Sustento (opcional)<br><input type="text" id="exSustento" class="sel" style="margin:0;width:100%" maxlength="500" placeholder="Enlace a foto, comunicado o correo"></label>' +
      '<div style="margin-top:10px"><button class="bt bt-a" id="exGuardar">💾 Registrar excepción</button> <span class="sub">Queda con tu usuario, fecha y hora.</span></div>';
    function secs() {
      var s = $('exSede').value, L = X.sectores[s] || [], box2 = $('exSecs');
      box2.innerHTML = L.length ? L.map(function (n, i) { return '<label style="font-size:13px;display:inline-flex;gap:5px;align-items:center"><input type="checkbox" class="exSec" value="' + esc(n) + '" id="exS' + i + '"> ' + esc(n) + '</label>'; }).join('') : '<span class="sub">No hay lista de sectores para esta sede: se aplicará a todos.</span>';
    }
    function efecto() { $('exEfecto').textContent = EFECTO[$('exTipo').value] || ''; }
    $('exSede').onchange = secs; $('exTipo').onchange = efecto;
    $('exTodos').onchange = function () { $('exSecs').style.display = this.checked ? 'none' : 'flex'; };
    $('exGuardar').onclick = registrar;
    secs(); efecto();
  }

  function pintarLista() {
    var box = $('exLista'); if (!box) return;
    if (X.error) { box.innerHTML = '<div class="sub" style="color:#991b1b">' + esc(X.error) + '</div>'; return; }
    if (!X.cargado) { box.innerHTML = '<div class="sub">⏳ Cargando…</div>'; return; }
    var L = X.lista.slice().sort(function (a, b) { var o = { VIGENTE: 0, PROGRAMADA: 1, TERMINADA: 2, ANULADA: 3 }; return (o[estado(a)] - o[estado(b)]) || String(b.desde).localeCompare(String(a.desde)); });
    if (!L.length) { box.innerHTML = '<div class="sub">Aún no hay excepciones registradas.</div>'; return; }
    var col = { VIGENTE: '#d1fae5;color:#065f46', PROGRAMADA: '#e0f2fe;color:#075985', TERMINADA: '#f1f5f9;color:#475569', ANULADA: '#fee2e2;color:#991b1b' };
    box.innerHTML = '<div class="tw"><table class="src" style="min-width:900px"><tr><th>Estado</th><th>Tipo</th><th>Sede</th><th>Sectores</th><th>Fechas</th><th>Motivo</th><th>Registró</th><th></th></tr>' + L.map(function (x) {
      var e = estado(x);
      return '<tr><td><span class="tag" style="background:' + col[e] + '">' + e + '</span></td><td><b>' + esc(TIPOS[x.tipo] || x.tipo) + '</b></td><td>' + esc(nomSede(x.sede)) + '</td>' +
        '<td>' + esc((x.sectores || []).length ? x.sectores.join(', ') : 'Todos') + '</td>' +
        '<td>' + dmy(x.desde) + (x.hasta !== x.desde ? ' al ' + dmy(x.hasta) : '') + ' <span class="sub">(' + dias(x) + ' d)</span></td>' +
        '<td>' + esc(x.motivo) + (x.sustento ? '<br><span class="sub">📎 ' + (/^https?:\/\//i.test(x.sustento) ? '<a href="' + esc(x.sustento) + '" target="_blank" rel="noopener">sustento</a>' : esc(x.sustento)) + '</span>' : '') +
        (x.anulada ? '<br><span class="sub" style="color:#991b1b">Anulada por ' + esc(x.anulado_por) + ' el ' + esc(x.anulado) + ': ' + esc(x.anulado_motivo) + '</span>' : '') + '</td>' +
        '<td><span class="sub">' + esc(x.por) + '<br>' + esc(x.registrado) + '</span></td>' +
        '<td>' + (X.puede && !x.anulada ? '<button class="bt bt-g exAnular" data-id="' + esc(x.id) + '" style="padding:5px 9px">🗑️ Anular</button>' : '') + '</td></tr>';
    }).join('') + '</table></div>';
    Array.prototype.forEach.call(box.querySelectorAll('.exAnular'), function (b) { b.onclick = function () { anular(b.getAttribute('data-id')); }; });
  }

  async function cargar() {
    montar();
    var r = await llamar('cumplExcepciones', {});
    if (r.status === 403) { X.error = 'No tienes permiso para ver las excepciones por clima.'; X.cargado = true; }
    else if (!r.j || !r.j.success) { X.error = 'No se pudo cargar la lista de excepciones. Intenta de nuevo en unos segundos.'; }
    else {
      X.error = ''; X.cargado = true; X.lista = r.j.excepciones || []; X.hoy = r.j.hoy || hoyL(); X.puede = !!r.j.puede_registrar;
      X.sectores = r.j.sectores || X.sectores; X.sedes = r.j.sedes || [];
      if (r.j.tipos) Object.keys(r.j.tipos).forEach(function (k) { TIPOS[k] = r.j.tipos[k]; });
    }
    if (!$('exGuardar') || !X.puede) pintarForm();
    pintarLista(); pintarResumen();
  }

  function huella(b) { var s = JSON.stringify(b), h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return 'exc-' + (h >>> 0).toString(36) + '-' + Date.now().toString(36); }
  async function guardar(b, msgOk) {
    if (ocupado) return false; ocupado = true;
    b.client_id = huella(b);
    var bt = $('exGuardar'); if (bt) bt.disabled = true;
    try {
      var r = await llamar('guardar/cumplExcepcion', b), j = r.j;
      if (j && j.success) {
        X.lista = j.excepciones || X.lista; pintarLista();
        toast('✅ ' + msgOk + ' Los KPIs se actualizan en aproximadamente 1 minuto.');
        setTimeout(function () { try { if (window._kpi && window._kpi.cargar) window._kpi.cargar(); } catch (e) {} }, 65000);
        return true;
      }
      toast('❌ ' + ((j && j.error) || 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.'), true);
      return false;
    } finally { ocupado = false; if (bt) bt.disabled = false; }
  }
  async function registrar() {
    var b = { op: 'registrar', tipo: $('exTipo').value, sede: $('exSede').value, desde: $('exDesde').value, hasta: $('exHasta').value || $('exDesde').value,
      motivo: $('exMotivo').value.trim(), sustento: $('exSustento').value.trim(), sectores: [] };
    if (!$('exTodos').checked) {
      b.sectores = Array.prototype.map.call(document.querySelectorAll('.exSec:checked'), function (c) { return c.value; });
      if (!b.sectores.length && (X.sectores[b.sede] || []).length) { toast('❌ Marca al menos un sector, o "Todos los sectores".', true); return; }
    }
    if (!b.desde) { toast('❌ Indica la fecha de inicio.', true); return; }
    if (b.hasta < b.desde) { toast('❌ La fecha fin es anterior al inicio.', true); return; }
    if (b.motivo.length < 5) { toast('❌ Escribe el motivo (mínimo 5 caracteres).', true); return; }
    var txt = TIPOS[b.tipo] + ' · ' + nomSede(b.sede) + ' · ' + (b.sectores.length ? b.sectores.join(', ') : 'todos los sectores') + ' · ' + dmy(b.desde) + (b.hasta !== b.desde ? ' al ' + dmy(b.hasta) : '');
    var ok = typeof appConfirm === 'function' ? await appConfirm('¿Registrar esta excepción?\n' + txt) : window.confirm('¿Registrar esta excepción?\n' + txt);
    if (!ok) return;
    if (await guardar(b, 'Excepción registrada.')) { $('exMotivo').value = ''; $('exSustento').value = ''; }
  }
  async function anular(id) {
    var x = X.lista.filter(function (y) { return y.id === id; })[0]; if (!x) return;
    var m = window.prompt('¿Por qué se anula la excepción ' + (TIPOS[x.tipo] || x.tipo) + ' del ' + dmy(x.desde) + '? (mínimo 5 caracteres)\nSus días vuelven a contar en los KPIs.', '');
    if (m === null) return;
    m = String(m).trim();
    if (m.length < 5) { toast('❌ Escribe el motivo de la anulación (mínimo 5 caracteres).', true); return; }
    await guardar({ op: 'anular', id: id, motivo: m }, 'Excepción anulada.');
  }

  function iniciar() {
    montar();
    var prev = window._kpiTrasCargar;
    window._kpiTrasCargar = function () { if (typeof prev === 'function') { try { prev.apply(this, arguments); } catch (e) {} } try { pintarResumen(); } catch (e) {} };
    window._kpiExcep = { cargar: cargar, estado: function () { return X; } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
