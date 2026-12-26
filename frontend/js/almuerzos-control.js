/* ════════════════════════════════════════════════════════════════════════════
   _ALM_CONTROL_V1 (17-dic-2026) — Programar Almuerzos: control diario e indicadores
   Decision de Joel: saber cada dia quien recibio y por que no, con estadisticas por dia y por mes.
   · 🗓️ Novedad con fecha (vacaciones, permiso, descanso medico, suspension): entre "desde" y "hasta"
     la persona no se programa ni sale en el correo; al terminar vuelve sola. El estado guardado no cambia.
   · 🚫 Falta: sobre la programacion YA enviada de hoy ("estaba programado y no vino"). ↩️ la quita.
   · 📊 Indicadores: solo a quien Joel le marque la casilla "Almuerzos: Indicadores" en Acceso a Modulos.
   Todo se guarda solo en Supabase. Si el servidor no tiene el control activo, nada de esto aparece.
   ════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.almCtl) return;
  var st = { control: false, envioHoy: false, ver: false, hoy: '', ind: null, mes: '' };
  var MOT = ['VACACIONES', 'PERMISO', 'DESCANSO MEDICO', 'SUSPENSION'];
  var COL = { RECIBIO: '#16a34a', FALTA: '#dc2626', VACACIONES: '#0ea5e9', PERMISO: '#f59e0b', 'DESCANSO MEDICO': '#8b5cf6', SUSPENSION: '#64748b', CESE: '#334155', 'NO PROGRAMADO': '#cbd5e1' };
  function col(m) { return COL[m] || '#94a3b8'; }
  function e(s) { return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s); }
  function dm(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) : ''; }
  function dmy(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }
  function hoyIso() { return new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10); }
  function aviso(m, err) { if (typeof toast === 'function') toast(m, err); }
  function post(b) { b.usuario = (typeof USER !== 'undefined' && USER) ? USER.usuario : ''; return apiPost(b); }
  function q(id) { return document.getElementById(id); }

  /* ── tras cargar la lista ── */
  function tras(d) {
    st.control = !!(d && d.control); st.envioHoy = !!(d && d.envioHoy); st.ver = !!(d && d.verIndicadores); st.hoy = (d && d.hoy) || hoyIso();
    pestana();
    var h = q('almCtlHint');
    if (!h) {
      var tb = document.querySelector('#tab-lista .card');
      if (tb) { h = document.createElement('div'); h.id = 'almCtlHint'; h.style.cssText = 'font-size:12px;margin:0 0 10px;padding:8px 12px;border-radius:8px'; tb.parentNode.insertBefore(h, tb); }
    }
    if (h) {
      if (!st.control) { h.style.display = 'none'; return; }
      h.style.display = '';
      h.style.background = st.envioHoy ? '#f0fdf4' : '#fffbeb'; h.style.border = '1px solid ' + (st.envioHoy ? '#bbf7d0' : '#fde68a'); h.style.color = st.envioHoy ? '#166534' : '#92400e';
      h.innerHTML = st.envioHoy
        ? '✅ La programación de hoy ya está registrada. Si alguien programado no vino, márcalo con <b>🚫</b> (falta).'
        : '🕗 Hoy aún no se envía la programación. Al enviar el correo se registra el día completo: quién recibe y por qué no (vacaciones, permiso…).';
    }
  }
  function marcas(c) {
    if (!st.control) return '';
    var s = '';
    if (c.novedad) s += '<span class="badge" style="background:#e0f2fe;color:#075985;font-size:11px;margin-right:4px" title="Del ' + dmy(c.novedad.desde) + ' al ' + dmy(c.novedad.hasta) + '">🗓️ ' + e(c.novedad.motivo) + ' hasta ' + dm(c.novedad.hasta) + '</span>';
    if (c.proxima) s += '<span class="badge" style="background:#f1f5f9;color:#475569;font-size:11px;margin-right:4px" title="Del ' + dmy(c.proxima.desde) + ' al ' + dmy(c.proxima.hasta) + '">🔜 ' + e(c.proxima.motivo) + ' desde ' + dm(c.proxima.desde) + '</span>';
    if (c.hoy && c.hoy.falta) s += '<span class="badge" style="background:#fee2e2;color:#b91c1c;font-size:11px">🚫 Faltó hoy</span>';
    return s;
  }
  var B = 'border-radius:8px;padding:4px 8px;cursor:pointer;margin-right:4px;';
  function botones(c) {
    if (!st.control) return '';
    var dni = e(c.dni), s = '<button type="button" title="Vacaciones, permiso, descanso médico o suspensión con fechas" onclick="almCtl.novedad(\'' + dni + '\')" style="' + B + 'border:1px solid #bae6fd;background:#f0f9ff;color:#075985">🗓️</button>';
    if (c.hoy && c.hoy.falta) s += '<button type="button" title="Quitar la falta de hoy" onclick="almCtl.falta(\'' + dni + '\',true)" style="' + B + 'border:1px solid #cbd5e1;background:#fff;color:#334155">↩️</button>';
    else if (c.hoy && c.hoy.recibio) s += '<button type="button" title="Estaba programado hoy y no vino: marcar falta" onclick="almCtl.falta(\'' + dni + '\')" style="' + B + 'border:1px solid #fecaca;background:#fff;color:#b91c1c">🚫</button>';
    return s;
  }

  /* ── falta del dia ── */
  async function falta(dni, quitar) {
    var c = (colaboradores || []).find(function (x) { return String(x.dni) === String(dni); }); if (!c) return;
    if (!quitar && !await rlConfirmar('¿Marcar FALTA de hoy a ' + c.nombre + '?\nEstaba programado y no vino.')) return;
    try {
      var d = await post({ action: 'almFalta', dni: String(dni), quitar: !!quitar });
      if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo guardar');
      c.hoy = c.hoy || {}; c.hoy.falta = !!d.falta; c.hoy.recibio = !d.falta;
      try { _almCacheSet(colaboradores); } catch (x) {}
      render(); aviso(d.falta ? '🚫 Falta de hoy registrada' : '↩️ Falta quitada');
    } catch (x) { aviso('✗ ' + x.message, true); }
  }

  /* ── novedades con fecha ── */
  function ov() {
    var o = q('ovAlmNov');
    if (!o) { o = document.createElement('div'); o.id = 'ovAlmNov'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:3000;padding:16px'; document.body.appendChild(o); }
    o.style.display = 'flex'; return o;
  }
  var IN = 'width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;margin-top:4px';
  async function novedad(dni) {
    var c = (colaboradores || []).find(function (x) { return String(x.dni) === String(dni); }); if (!c) return;
    var o = ov(), h = hoyIso();
    o.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:480px;width:100%;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,.3);max-height:90vh;overflow:auto">' +
      '<h3 style="margin:0 0 4px;color:#075985">🗓️ Novedad con fecha</h3>' +
      '<div style="font-size:14px;margin-bottom:10px"><b>' + e(c.nombre) + '</b><br><span style="color:#64748b">DNI ' + e(c.dni) + (c.empresa ? ' · ' + e(c.empresa) : '') + '</span></div>' +
      '<div id="almNovLista" style="font-size:13px;margin-bottom:10px;color:#64748b">Cargando novedades…</div>' +
      '<label style="font-size:13px;font-weight:600">Motivo</label><select id="almNovMot" style="' + IN + '"><option value="">— Elige —</option>' + MOT.map(function (m) { return '<option>' + m + '</option>'; }).join('') + '</select>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><div style="flex:1"><label style="font-size:13px;font-weight:600">Desde</label><input type="date" id="almNovDesde" value="' + h + '" style="' + IN + '"></div>' +
      '<div style="flex:1"><label style="font-size:13px;font-weight:600">Hasta</label><input type="date" id="almNovHasta" value="' + h + '" min="' + h + '" style="' + IN + '"></div></div>' +
      '<label style="font-size:13px;font-weight:600;display:block;margin-top:8px">Observación (opcional)</label><input id="almNovObs" maxlength="300" style="' + IN + '">' +
      '<p style="font-size:12px;color:#64748b;margin:10px 0">En esas fechas no se programa ni sale en el correo; al terminar vuelve sola a la programación. Cuenta en los indicadores del mes.</p>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" id="almNovNo" style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer">Cerrar</button>' +
      '<button type="button" id="almNovSi" style="padding:8px 14px;border-radius:8px;border:0;background:#0369a1;color:#fff;font-weight:700;cursor:pointer">Guardar novedad</button></div></div>';
    q('almNovNo').onclick = function () { o.style.display = 'none'; };
    q('almNovSi').onclick = function () { guardarNovedad(c); };
    listarNovedades(c);
  }
  async function listarNovedades(c) {
    var box = q('almNovLista'); if (!box) return;
    try {
      var d = await post({ action: 'almNovedades', dni: String(c.dni) });
      if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo cargar');
      var ns = (d.novedades || []).filter(function (n) { return n.hasta >= (d.hoy || hoyIso()); });
      box.innerHTML = ns.length ? '<div style="font-weight:600;color:#334155;margin-bottom:4px">Registradas</div>' + ns.map(function (n) {
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:4px">' +
          '<span><b style="color:' + col(n.motivo) + '">' + e(n.motivo) + '</b> · ' + dmy(n.desde) + ' al ' + dmy(n.hasta) + (n.vigente ? ' <span style="color:#16a34a">(vigente)</span>' : '') + (n.obs ? '<br><span style="color:#94a3b8">' + e(n.obs) + '</span>' : '') + '</span>' +
          '<button type="button" onclick="almCtl.anular(' + (+n.id) + ',\'' + e(c.dni) + '\')" style="border:1px solid #fecaca;background:#fff1f2;color:#b91c1c;border-radius:8px;padding:3px 8px;cursor:pointer">Anular</button></div>';
      }).join('') : 'Sin novedades vigentes ni próximas.';
    } catch (x) { box.textContent = '✗ ' + x.message; }
  }
  async function guardarNovedad(c) {
    var b = { action: 'almNovedadGuardar', dni: String(c.dni), motivo: q('almNovMot').value, desde: q('almNovDesde').value, hasta: q('almNovHasta').value, obs: q('almNovObs').value };
    if (!b.motivo) { aviso('Elige el motivo', true); return; }
    if (!b.desde || !b.hasta) { aviso('Indica las fechas', true); return; }
    if (b.hasta < b.desde) { aviso('La fecha hasta no puede ser anterior a desde', true); return; }
    var btn = q('almNovSi'); btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      var d = await post(b);
      if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo guardar');
      aviso('🗓️ Novedad guardada: ' + b.motivo.toLowerCase() + ' del ' + dmy(b.desde) + ' al ' + dmy(b.hasta));
      q('ovAlmNov').style.display = 'none';
      cargarLista();
    } catch (x) { aviso('✗ ' + x.message, true); btn.disabled = false; btn.textContent = 'Guardar novedad'; }
  }
  async function anular(id, dni) {
    if (!await rlConfirmar('¿Anular esta novedad? La persona vuelve a programarse en esas fechas.')) return;
    try {
      var d = await post({ action: 'almNovedadQuitar', id: id });
      if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo anular');
      aviso('Novedad anulada');
      var c = (colaboradores || []).find(function (x) { return String(x.dni) === String(dni); });
      if (c) listarNovedades(c);
      cargarLista();
    } catch (x) { aviso('✗ ' + x.message, true); }
  }

  /* ── pestaña Indicadores (solo con la casilla) ── */
  function pestana() {
    var btn = q('tabBtnInd');
    if (!st.ver || !st.control) { if (btn) btn.style.display = 'none'; return; }
    if (!btn) {
      var tabs = document.querySelector('.tabs'); if (!tabs) return;
      btn = document.createElement('button'); btn.className = 'tab-btn'; btn.id = 'tabBtnInd'; btn.textContent = '📊 Indicadores';
      btn.onclick = function () { showTab('ind', btn); cargarInd(); };
      tabs.appendChild(btn);
      var p = document.createElement('div'); p.className = 'tab-content'; p.id = 'tab-ind';
      p.innerHTML = '<div class="card" style="margin-bottom:14px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between">' +
        '<div><h2 style="margin:0">📊 Indicadores de almuerzos</h2><div style="font-size:12px;color:#64748b">Quién recibió cada día y por qué no: vacaciones, permisos, descansos médicos, faltas, altas y bajas.</div></div>' +
        '<div style="display:flex;gap:8px;align-items:center"><input type="month" id="almIndMes" style="padding:7px;border:1px solid #cbd5e1;border-radius:8px">' +
        '<button type="button" class="btn btn-ghost" id="almIndXls">⬇️ Excel</button></div></div></div><div id="almIndCuerpo"></div>';
      var ult = document.querySelectorAll('.tab-content'); ult = ult[ult.length - 1]; ult.parentNode.insertBefore(p, ult.nextSibling);
      q('almIndMes').value = hoyIso().slice(0, 7); q('almIndMes').max = hoyIso().slice(0, 7);
      q('almIndMes').onchange = cargarInd; q('almIndXls').onclick = excel;
    }
    btn.style.display = '';
  }
  async function cargarInd() {
    var cu = q('almIndCuerpo'); if (!cu) return;
    var mes = q('almIndMes').value || hoyIso().slice(0, 7);
    cu.innerHTML = '<div class="card" style="color:#64748b">Cargando indicadores…</div>';
    try {
      var d = await post({ action: 'almIndicadores', mes: mes });
      if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo cargar');
      st.ind = d; cu.innerHTML = pintar(d);
    } catch (x) { cu.innerHTML = '<div class="card" style="color:#b91c1c">✗ ' + e(x.message) + '</div>'; }
  }
  function kpi(n, l, c, sub) { return '<div class="kpi"><div class="n" style="color:' + c + '">' + n + '</div><div class="l">' + l + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; }
  function tabla(tit, filas, cab) {
    return '<div class="card" style="margin-bottom:14px"><h3 style="margin:0 0 8px;font-size:15px">' + tit + '</h3>' + (filas.length ? '<div style="overflow-x:auto"><table><thead><tr>' + cab.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + filas.join('') + '</tbody></table></div>' : '<div style="color:#94a3b8;font-size:13px">Sin datos en el mes.</div>') + '</div>';
  }
  function barrasDia(pd) {
    if (!pd.length) return '<div style="color:#94a3b8;font-size:13px">Sin días registrados en el mes.</div>';
    var max = Math.max.apply(null, pd.map(function (d) { return d.lista; })) || 1, W = 30, H = 160, w = pd.length * W + 40, y0 = H + 10, s = '';
    pd.forEach(function (d, i) {
      var x = 30 + i * W, y = y0, partes = [['RECIBIO', d.recibieron], ['FALTA', d.faltas]];
      Object.keys(d.motivos).forEach(function (m) { partes.push([m, d.motivos[m]]); });
      var tip = dmy(d.fecha) + ' · recibieron ' + d.recibieron + (d.faltas ? ' · faltas ' + d.faltas : '') + Object.keys(d.motivos).map(function (m) { return ' · ' + m.toLowerCase() + ' ' + d.motivos[m]; }).join('') + (d.sinDetalle ? ' · (sin detalle de motivos: día anterior al control)' : '');
      partes.forEach(function (p) { if (!p[1]) return; var h = p[1] / max * H; y -= h; s += '<rect x="' + x + '" y="' + y.toFixed(1) + '" width="' + (W - 8) + '" height="' + h.toFixed(1) + '" fill="' + col(p[0]) + '"' + (d.sinDetalle ? ' opacity=".55"' : '') + '><title>' + e(tip) + '</title></rect>'; });
      s += '<text x="' + (x + (W - 8) / 2) + '" y="' + (y0 + 14) + '" font-size="10" text-anchor="middle" fill="#64748b">' + d.fecha.slice(8, 10) + '</text>';
      s += '<text x="' + (x + (W - 8) / 2) + '" y="' + (y - 3).toFixed(1) + '" font-size="10" text-anchor="middle" fill="#334155">' + d.recibieron + '</text>';
    });
    s += '<line x1="26" y1="' + y0 + '" x2="' + (w - 6) + '" y2="' + y0 + '" stroke="#cbd5e1"/>';
    return '<div style="overflow-x:auto"><svg viewBox="0 0 ' + w + ' ' + (H + 30) + '" style="min-width:' + Math.min(w, 900) + 'px;width:100%;height:' + (H + 30) + 'px">' + s + '</svg></div>';
  }
  function leyenda(ms) { return '<div style="display:flex;flex-wrap:wrap;gap:10px;font-size:11px;color:#475569;margin-top:6px">' + ms.map(function (m) { return '<span><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:' + col(m) + ';margin-right:4px"></span>' + (m === 'RECIBIO' ? 'Recibió' : m === 'FALTA' ? 'Falta' : m.charAt(0) + m.slice(1).toLowerCase()) + '</span>'; }).join('') + '</div>'; }
  function pintar(d) {
    var t = d.totales, mot = t.motivos || {}, mk = Object.keys(mot).sort(function (a, b) { return mot[b] - mot[a]; });
    var usados = ['RECIBIO', 'FALTA']; d.porDia.forEach(function (x) { Object.keys(x.motivos).forEach(function (m) { if (usados.indexOf(m) < 0) usados.push(m); }); });
    var h = '<div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">' +
      kpi(t.promedio, 'Almuerzos promedio por día', '#16a34a', t.dias + ' día(s) registrados') +
      kpi(t.cobertura == null ? '—' : t.cobertura + '%', 'Recibieron (de la lista)', '#0a2463', t.diasConDetalle + ' día(s) con detalle') +
      kpi(t.faltas, 'Faltas (programado y no vino)', '#dc2626') +
      kpi(t.ausencias, 'Días-persona sin almuerzo', '#f59e0b', mk.map(function (m) { return e(m.toLowerCase()) + ' <b>' + mot[m] + '</b>'; }).join(' · ') || 'vacaciones, permisos…') +
      kpi(d.altas.length + ' / ' + d.bajas.length, 'Altas / bajas del mes', '#334155') + '</div>';
    if (d.sinEnvio.length) h += '<div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:10px;padding:10px 14px;margin:12px 0;font-size:13px">⚠️ <b>' + d.sinEnvio.length + ' día(s) de lunes a sábado sin programación registrada:</b> ' + d.sinEnvio.map(dm).join(', ') + '</div>';
    if (t.dias > t.diasConDetalle) h += '<div style="background:#f8fafc;border:1px solid #e2e8f0;color:#475569;border-radius:10px;padding:10px 14px;margin:12px 0;font-size:12px">ℹ️ ' + (t.dias - t.diasConDetalle) + ' día(s) son anteriores al control (17/12/2026): de esos días solo se sabe cuántos recibieron, no los motivos de quienes no recibieron.</div>';
    h += '<div class="card" style="margin:14px 0"><h3 style="margin:0 0 8px;font-size:15px">Por día</h3>' + barrasDia(d.porDia) + leyenda(usados) + '</div>';
    var tr = d.tendencia, mx = Math.max.apply(null, tr.map(function (x) { return x.promedio; })) || 1;
    h += '<div class="card" style="margin-bottom:14px"><h3 style="margin:0 0 8px;font-size:15px">Tendencia (6 meses)</h3><div style="overflow-x:auto"><table><thead><tr><th>Mes</th><th>Promedio diario</th><th></th><th>Días</th><th>Faltas</th><th>Días sin almuerzo</th><th>Altas</th><th>Bajas</th></tr></thead><tbody>' +
      tr.map(function (x) { return '<tr' + (x.mes === d.mes ? ' style="background:#f0f9ff"' : '') + '><td>' + e(x.etiqueta) + '</td><td><b>' + x.promedio + '</b></td><td style="width:40%"><div style="height:10px;border-radius:5px;background:#16a34a;width:' + Math.round(x.promedio / mx * 100) + '%"></div></td><td>' + x.dias + '</td><td>' + (x.conDetalle ? x.faltas : '—') + '</td><td>' + (x.conDetalle ? x.ausencias : '—') + '</td><td>' + x.altas + '</td><td>' + x.bajas + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px">' +
      tabla('🍽️ Almuerzos por comedor (mes)', d.porComedor.map(function (x) { return '<tr><td>' + e(x.n) + '</td><td><b>' + x.v + '</b></td></tr>'; }), ['Comedor', 'Almuerzos']) +
      tabla('🏢 Almuerzos por empresa (mes)', d.porEmpresa.map(function (x) { return '<tr><td>' + e(x.n) + '</td><td><b>' + x.v + '</b></td></tr>'; }), ['Empresa', 'Almuerzos']) + '</div>';
    h += tabla('👤 Personas con más días sin almuerzo (mes)', d.personas.map(function (p) { return '<tr><td>' + e(p.nombre) + '</td><td>' + e(p.empresa) + '</td><td><b>' + p.dias + '</b></td><td>' + Object.keys(p.motivos).map(function (m) { return '<span style="color:' + col(m) + ';font-weight:700">' + e(m.toLowerCase()) + '</span> ' + p.motivos[m]; }).join(' · ') + '</td></tr>'; }), ['Nombre', 'Empresa', 'Días', 'Motivos']);
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px">' +
      tabla('➕ Altas del mes', d.altas.map(function (x) { return '<tr><td>' + dmy(x.fecha) + '</td><td>' + e(x.nombre) + '</td><td>' + e(x.empresa) + '</td></tr>'; }), ['Fecha', 'Nombre', 'Empresa']) +
      tabla('➖ Bajas del mes', d.bajas.map(function (x) { return '<tr><td>' + dmy(x.fecha) + '</td><td>' + e(x.nombre) + '</td><td>' + e(x.motivo) + '</td></tr>'; }), ['Fecha', 'Nombre', 'Motivo']) + '</div>';
    return h;
  }
  function excel() {
    var d = st.ind; if (!d) { aviso('Primero carga los indicadores', true); return; }
    var ms = []; d.porDia.forEach(function (x) { Object.keys(x.motivos).forEach(function (m) { if (ms.indexOf(m) < 0) ms.push(m); }); });
    var c = function (v) { return '<td>' + e(v) + '</td>'; };
    var h = '<html><head><meta charset="utf-8"></head><body><table border="1">' +
      '<tr><td colspan="' + (4 + ms.length) + '" style="font-weight:bold;background:#0a2463;color:#fff">Indicadores de almuerzos · ' + e(d.mes) + (d.sede !== 'TODO' ? ' · ' + e(d.sede) : '') + '</td></tr>' +
      '<tr style="font-weight:bold;background:#e2e8f0"><td>Fecha</td><td>En lista</td><td>Recibieron</td><td>Faltas</td>' + ms.map(function (m) { return '<td>' + e(m) + '</td>'; }).join('') + '</tr>' +
      d.porDia.map(function (x) { return '<tr>' + c(dmy(x.fecha)) + c(x.lista) + c(x.recibieron) + c(x.faltas) + ms.map(function (m) { return c(x.motivos[m] || 0); }).join('') + '</tr>'; }).join('') +
      '<tr><td></td></tr><tr style="font-weight:bold;background:#e2e8f0"><td>Persona</td><td>Empresa</td><td>Días sin almuerzo</td><td>Motivos</td></tr>' +
      d.personas.map(function (p) { return '<tr>' + c(p.nombre) + c(p.empresa) + c(p.dias) + c(Object.keys(p.motivos).map(function (m) { return m + ' ' + p.motivos[m]; }).join(' · ')) + '</tr>'; }).join('') +
      '<tr><td></td></tr><tr style="font-weight:bold;background:#e2e8f0"><td>Movimiento</td><td>Fecha</td><td>Nombre</td><td>Motivo</td></tr>' +
      d.altas.concat(d.bajas).map(function (x) { return '<tr>' + c(x.tipo) + c(dmy(x.fecha)) + c(x.nombre) + c(x.motivo) + '</tr>'; }).join('') + '</table></body></html>';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([h], { type: 'application/vnd.ms-excel' })); a.download = 'Indicadores_almuerzos_' + d.mes + '.xls';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  window.almCtl = { tras: tras, marcas: marcas, botones: botones, falta: falta, novedad: novedad, anular: anular, cargarInd: cargarInd, _pintar: pintar, _st: st };
})();
