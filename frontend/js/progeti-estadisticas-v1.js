/* ═══════════════════════════════════════════════════════════════════════════
   progeti-estadisticas-v1.js — _ETI_ESTADISTICAS_V1 (16-dic-2026) · Programación ETI → 📊 Estadísticas
   Capacitaciones ETI · Comunicados · Check List · Reforzamiento, en un solo cuadro y ordenado:
     1) Tarjetas: programadas, ejecutadas, % de cumplimiento, con retraso y vencidas (clic = filtra ese tipo)
     2) Barras por mes: programadas vs ejecutadas
     3) Tendencia: ejecutadas por mes, año elegido vs año anterior
     4) Motivos de reprogramación / "No se realizó"
     5) Cumplimiento por supervisor
   Clic en una barra o motivo = lista de esas programaciones abajo. Datos: eti/porSupervisor (solo LEE), igual que
   "Informes por supervisor": admins todo, cada supervisor lo suyo, Olmos / Piura respetado. Gráficos en SVG propio.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.etiEstadisticas) return;
  var PS = window.etiPorSupervisor; if (!PS) return;
  var TIPOS = PS.TIPOS;
  var PLURAL = { cap: 'Capacitaciones ETI', com: 'Comunicados', chk: 'Check List', ref: 'Reforzamientos' };
  var MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var nn = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); };
  var dmy = function (f) { return f ? String(f).slice(0, 10).split('-').reverse().join('/') : '—'; };
  var hechas = function (p) { return p.est === 'ejec' || p.est === 'tarde'; };
  var pct = function (a, b) { return b ? Math.round(a * 100 / b) : 0; };
  var S = { anio: '', tipo: '', sede: '', emp: '', sup: '', sel: null }, A = null, B = null, OV = null;

  var CSS = '#eestOv{position:fixed;inset:0;z-index:3500;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto;font-family:Inter,Barlow,"Segoe UI",sans-serif}' +
    '#eestOv .box{background:#f8fafc;border-radius:14px;width:min(1180px,100%);box-shadow:0 20px 50px rgba(15,23,42,.3);overflow:hidden}' +
    '#eestOv .hd{background:#0a2463;color:#fff;padding:14px 18px;display:flex;align-items:center;gap:10px}#eestOv .hd h3{margin:0;font-size:17px;flex:1}' +
    '#eestOv .hd button{background:rgba(255,255,255,.15);border:0;color:#fff;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:14px}' +
    '#eestOv .fil{display:flex;gap:8px;flex-wrap:wrap;padding:12px 18px;border-bottom:1px solid #e2e8f0;background:#fff;align-items:center}' +
    '#eestOv select{border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font-size:13px;background:#fff}' +
    '#eestOv .kp{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:14px 18px 4px}' +
    '#eestOv .kc{border-radius:12px;padding:10px 12px;border:2px solid transparent;cursor:pointer;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05)}#eestOv .kc.on{border-color:#0a2463}' +
    '#eestOv .kc b{font-size:13.5px}#eestOv .kc .big{font-size:26px;font-weight:800;color:#0f172a;line-height:1.1;margin-top:4px}#eestOv .kc .sm{font-size:12px;color:#475569}' +
    '#eestOv .bar2{height:6px;background:#e2e8f0;border-radius:6px;overflow:hidden;margin:6px 0 4px}#eestOv .bar2 i{display:block;height:100%}' +
    '#eestOv .gr{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:10px 18px}#eestOv .card{background:#fff;border-radius:12px;padding:12px 14px;box-shadow:0 1px 2px rgba(0,0,0,.05)}' +
    '#eestOv .card h4{margin:0 0 2px;font-size:14px;color:#0f172a}#eestOv .card p.s{margin:0 0 8px;font-size:12px;color:#64748b}#eestOv svg{width:100%;height:auto;display:block}' +
    '#eestOv svg .hit{cursor:pointer}#eestOv svg .hit:hover{opacity:.75}#eestOv .ley{display:flex;gap:12px;font-size:12px;color:#475569;margin-top:4px;flex-wrap:wrap}#eestOv .ley i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}' +
    '#eestOv .det{padding:0 18px 18px}#eestOv table{width:100%;border-collapse:collapse;font-size:12.5px;background:#fff}#eestOv th{background:#e2e8f0;padding:6px;text-align:left}#eestOv td{padding:6px;border-bottom:1px solid #eef2f7}' +
    '#eestOv .pill{display:inline-block;padding:2px 8px;border-radius:20px;font-size:11.5px;font-weight:700;white-space:nowrap}#eestOv .vac{padding:24px;text-align:center;color:#64748b}' +
    '@media(max-width:900px){#eestOv .kp{grid-template-columns:1fr 1fr}#eestOv .gr{grid-template-columns:1fr}}';

  function filtra(L) {
    return L.filter(function (p) {
      if (S.tipo && p.k !== S.tipo) return false;
      if (S.sede && p.sede !== S.sede) return false;
      if (S.emp && nn(p.empresa).indexOf(S.emp) < 0) return false;
      if (S.sup && nn(p.sup) !== S.sup) return false;
      return true;
    });
  }
  function tipoDe(k) { return TIPOS.filter(function (t) { return t.k === k; })[0]; }
  function hasta() { return new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10); }

  /* ── gráficos SVG ── */
  function barras(meses, series, alto) {   /* series: [{n, col, v:[12]}] */
    var W = 560, H = alto || 210, pl = 30, pb = 22, pt = 10, max = 1;
    series.forEach(function (s) { s.v.forEach(function (x) { if (x > max) max = x; }); });
    var paso = Math.max(1, Math.ceil(max / 4)), top = paso * Math.ceil(max / paso), gw = (W - pl - 6) / 12, bw = Math.min(16, (gw - 6) / series.length);
    var y = function (v) { return pt + (H - pt - pb) * (1 - v / top); }, out = '';
    for (var g = 0; g <= top; g += paso) out += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="#eef2f7"/><text x="' + (pl - 5) + '" y="' + (y(g) + 4) + '" font-size="10" text-anchor="end" fill="#94a3b8">' + g + '</text>';
    for (var m = 0; m < 12; m++) {
      var x0 = pl + gw * m + (gw - bw * series.length) / 2;
      series.forEach(function (s, i) {
        var v = s.v[m], h = (H - pt - pb) * v / top;
        out += '<rect class="hit" data-mes="' + m + '" data-ser="' + i + '" x="' + (x0 + i * bw) + '" y="' + (y(v)) + '" width="' + (bw - 2) + '" height="' + Math.max(h, v ? 1 : 0) + '" rx="2" fill="' + s.col + '"><title>' + MESES[m] + ' · ' + s.n + ': ' + v + '</title></rect>';
      });
      out += '<text x="' + (pl + gw * m + gw / 2) + '" y="' + (H - 6) + '" font-size="10.5" text-anchor="middle" fill="#475569">' + MESES[m] + '</text>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + out + '</svg><div class="ley">' + series.map(function (s) { return '<span><i style="background:' + s.col + '"></i>' + s.n + '</span>'; }).join('') + '</div>';
  }
  function lineas(series) {   /* series: [{n, col, v:[12], dash}] */
    var W = 560, H = 210, pl = 30, pb = 22, pt = 12, max = 1;
    series.forEach(function (s) { s.v.forEach(function (x) { if (x != null && x > max) max = x; }); });
    var paso = Math.max(1, Math.ceil(max / 4)), top = paso * Math.ceil(max / paso), gw = (W - pl - 26) / 11;
    var y = function (v) { return pt + (H - pt - pb) * (1 - v / top); }, x = function (m) { return pl + 5 + gw * m; }, out = '';
    for (var g = 0; g <= top; g += paso) out += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="#eef2f7"/><text x="' + (pl - 5) + '" y="' + (y(g) + 4) + '" font-size="10" text-anchor="end" fill="#94a3b8">' + g + '</text>';
    for (var m = 0; m < 12; m++) out += '<text x="' + x(m) + '" y="' + (H - 6) + '" font-size="10.5" text-anchor="middle" fill="#475569">' + MESES[m] + '</text>';
    series.forEach(function (s, i) {
      var pts = []; s.v.forEach(function (v, m) { if (v != null) pts.push(x(m) + ',' + y(v)); });
      out += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + s.col + '" stroke-width="2.5"' + (s.dash ? ' stroke-dasharray="5 4"' : '') + '/>';
      s.v.forEach(function (v, m) { if (v != null) out += '<circle class="hit" data-mes="' + m + '" data-ser="' + i + '" cx="' + x(m) + '" cy="' + y(v) + '" r="4" fill="#fff" stroke="' + s.col + '" stroke-width="2"><title>' + MESES[m] + ' ' + s.n + ': ' + v + '</title></circle>'; });
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + out + '</svg><div class="ley">' + series.map(function (s) { return '<span><i style="background:' + s.col + '"></i>' + s.n + '</span>'; }).join('') + '</div>';
  }
  function horizontales(filas, col, sufijo) {   /* filas: [{n, v, t}] */
    if (!filas.length) return '<div class="vac">Sin datos con estos filtros.</div>';
    var max = Math.max.apply(null, filas.map(function (f) { return f.v; }).concat([1]));
    return filas.map(function (f, i) {
      return '<div class="hit" data-fila="' + i + '" style="display:flex;align-items:center;gap:8px;margin:5px 0;font-size:12.5px;cursor:pointer" title="Clic para ver el detalle">' +
        '<span style="width:42%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(f.n) + '</span>' +
        '<span style="flex:1;background:#eef2f7;border-radius:6px;height:14px;overflow:hidden"><i style="display:block;height:100%;width:' + Math.max(2, f.v * 100 / max) + '%;background:' + (f.col || col) + '"></i></span>' +
        '<b style="width:62px;text-align:right">' + f.v + (sufijo || '') + '</b></div>' + (f.t ? '' : '');
    }).join('');
  }

  /* ── armado ── */
  function pintar() {
    var P = filtra(A.progs), Pb = B ? filtra(B.progs) : [], H = hasta();
    /* tarjetas por tipo (sin el filtro de tipo, para que siempre se vean los 4) */
    var base = A.progs.filter(function (p) { return (!S.sede || p.sede === S.sede) && (!S.emp || nn(p.empresa).indexOf(S.emp) >= 0) && (!S.sup || nn(p.sup) === S.sup); });
    OV.querySelector('.kp').innerHTML = TIPOS.map(function (t) {
      var L = base.filter(function (p) { return p.k === t.k; }), venc = L.filter(function (p) { return p.est === 'venc'; }).length,
        tar = L.filter(function (p) { return p.est === 'tarde'; }).length, he = L.filter(hechas).length, cerr = L.filter(function (p) { return p.fin < H; }).length, c = pct(he, cerr);
      return '<div class="kc' + (S.tipo === t.k ? ' on' : '') + '" data-tipo="' + t.k + '" style="background:' + t.bg + '"><b style="color:' + t.col + '">' + t.ic + ' ' + (PLURAL[t.k] || t.t) + '</b>' +
        '<div class="big">' + he + ' <span class="sm">de ' + L.length + ' programadas</span></div>' +
        '<div class="bar2"><i style="width:' + c + '%;background:' + t.col + '"></i></div>' +
        '<div class="sm">' + c + '% cumplido de lo ya vencido · ' + tar + ' con retraso · <b style="color:' + (venc ? '#b91c1c' : '#475569') + '">' + venc + ' vencidas</b></div></div>';
    }).join('');
    Array.prototype.forEach.call(OV.querySelectorAll('.kc'), function (k) { k.onclick = function () { S.tipo = S.tipo === k.dataset.tipo ? '' : k.dataset.tipo; S.sel = null; pintar(); }; });
    var T = S.tipo ? tipoDe(S.tipo) : null, colP = '#cbd5e1', colE = T ? T.col : '#0a2463';
    /* barras por mes */
    var prog = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ejec = prog.slice(), venc = prog.slice();
    P.forEach(function (p) { var m = +p.ini.slice(5, 7) - 1; prog[m]++; if (hechas(p)) ejec[m]++; if (p.est === 'venc') venc[m]++; });
    var G = OV.querySelector('.gr');
    var tt = T ? (PLURAL[T.k] || T.t) : 'Todo (capacitaciones, comunicados, check list y reforzamiento)';
    /* tendencia (año vs anterior) */
    var ya = prog.map(function () { return 0; }), yb = ya.slice(), mesHoy = +H.slice(5, 7) - 1, anioHoy = H.slice(0, 4);
    P.forEach(function (p) { if (hechas(p)) ya[+p.ini.slice(5, 7) - 1]++; });
    Pb.forEach(function (p) { if (hechas(p)) yb[+p.ini.slice(5, 7) - 1]++; });
    var yaV = ya.map(function (v, m) { return (S.anio === anioHoy && m > mesHoy) ? null : v; });
    /* motivos */
    var M = {}; P.forEach(function (p) { (p.motivos || []).forEach(function (x) { var k = String(x.m || 'Sin motivo').trim() || 'Sin motivo'; (M[k] = M[k] || { n: k, v: 0, L: [] }).v++; M[k].L.push(p); }); });
    var vSin = P.filter(function (p) { return p.est === 'venc' && !(p.motivos || []).length; });
    var filasM = Object.keys(M).map(function (k) { return M[k]; }).sort(function (a, b) { return b.v - a.v; });
    if (vSin.length) filasM.push({ n: 'Vencida sin motivo registrado', v: vSin.length, L: vSin, col: '#dc2626' });
    /* supervisores */
    var SP = {}; P.forEach(function (p) { if (p.fin >= H) return; var k = nn(p.sup); var o = SP[k] || (SP[k] = { n: p.sup, he: 0, t: 0, L: [] }); if (/[a-z]/.test(p.sup) && !/[a-z]/.test(o.n)) o.n = p.sup; o.t++; if (hechas(p)) o.he++; o.L.push(p); });
    var filasS = Object.keys(SP).map(function (k) { var o = SP[k]; return { n: o.n + ' (' + o.he + '/' + o.t + ')', v: pct(o.he, o.t), L: o.L, col: pct(o.he, o.t) >= 90 ? '#16a34a' : pct(o.he, o.t) >= 70 ? '#d97706' : '#dc2626' }; }).sort(function (a, b) { return a.v - b.v; });
    G.innerHTML =
      '<div class="card"><h4>📊 Programadas vs ejecutadas por mes · ' + esc(S.anio) + '</h4><p class="s">' + esc(tt) + '. Clic en una barra para ver cuáles son.</p><div data-g="bar">' +
        barras(MESES, [{ n: 'Programadas', col: colP, v: prog }, { n: 'Ejecutadas', col: colE, v: ejec }, { n: 'Vencidas', col: '#ef4444', v: venc }]) + '</div></div>' +
      '<div class="card"><h4>📈 Tendencia: ejecutadas por mes, ' + esc(S.anio) + ' vs ' + (S.anio - 1) + '</h4><p class="s">Muestra en qué meses sube o baja el ritmo respecto al año anterior.</p><div data-g="lin">' +
        lineas([{ n: String(S.anio), col: colE, v: yaV }, { n: String(S.anio - 1), col: '#94a3b8', v: yb, dash: true }]) + '</div></div>' +
      '<div class="card"><h4>📝 Motivos de reprogramación y de "No se realizó"</h4><p class="s">Lo que anotaron al reprogramar o lo que informó el supervisor. Clic para ver las programaciones.</p><div data-g="mot">' + horizontales(filasM, '#7c3aed') + '</div></div>' +
      '<div class="card"><h4>👥 Cumplimiento por supervisor</h4><p class="s">% ejecutado de lo que ya venció (ejecutadas / vencidas en plazo). De menor a mayor.</p><div data-g="sup">' + horizontales(filasS, '#16a34a', '%') + '</div></div>';
    /* clics → detalle */
    Array.prototype.forEach.call(G.querySelectorAll('[data-g=bar] .hit'), function (r) { r.onclick = function () {
      var m = +r.dataset.mes, ser = +r.dataset.ser; S.sel = { t: MESES[m] + ' ' + S.anio + ' · ' + ['Programadas', 'Ejecutadas', 'Vencidas'][ser], L: P.filter(function (p) { return +p.ini.slice(5, 7) - 1 === m && (ser === 0 || (ser === 1 ? hechas(p) : p.est === 'venc')); }) }; detalle(); }; });
    Array.prototype.forEach.call(G.querySelectorAll('[data-g=lin] .hit'), function (r) { r.onclick = function () {
      var m = +r.dataset.mes, L = +r.dataset.ser === 0 ? P : Pb; S.sel = { t: MESES[m] + ' ' + (+r.dataset.ser === 0 ? S.anio : S.anio - 1) + ' · Ejecutadas', L: L.filter(function (p) { return +p.ini.slice(5, 7) - 1 === m && hechas(p); }) }; detalle(); }; });
    Array.prototype.forEach.call(G.querySelectorAll('[data-g=mot] .hit'), function (r) { r.onclick = function () { var f = filasM[+r.dataset.fila]; S.sel = { t: 'Motivo: ' + f.n, L: f.L }; detalle(); }; });
    Array.prototype.forEach.call(G.querySelectorAll('[data-g=sup] .hit'), function (r) { r.onclick = function () { var f = filasS[+r.dataset.fila]; S.sel = { t: 'Supervisor: ' + f.n, L: f.L }; detalle(); }; });
    detalle();
  }
  var EST = { ejec: ['Ejecutada', '#dcfce7', '#166534'], tarde: ['Con retraso', '#fef3c7', '#92400e'], venc: ['Vencida', '#fee2e2', '#991b1b'], curso: ['En curso', '#dbeafe', '#1e40af'], prox: ['Próxima', '#f1f5f9', '#475569'] };
  function detalle() {
    var D = OV.querySelector('.det');
    if (!S.sel) { D.innerHTML = '<p style="font-size:12px;color:#64748b;margin:4px 0 0">💡 Toca una tarjeta para ver un solo tipo; toca una barra, un punto, un motivo o un supervisor para ver aquí el detalle.</p>'; return; }
    var L = S.sel.L.slice().sort(function (a, b) { return a.ini < b.ini ? -1 : 1; });
    D.innerHTML = '<div class="card"><h4>🔎 ' + esc(S.sel.t) + ' (' + L.length + ')</h4>' + (L.length ? '<table><thead><tr><th>Tipo</th><th>Supervisor</th><th>Sector</th><th>Fechas</th><th>Estado</th><th>Motivos</th></tr></thead><tbody>' + L.map(function (p) {
      var t = tipoDe(p.k), e = EST[p.est];
      return '<tr><td><span class="pill" style="background:' + t.bg + ';color:' + t.col + '">' + t.ic + ' ' + t.t + '</span>' + (p.asunto ? '<br><small>' + esc(p.asunto) + '</small>' : '') + '</td><td>' + esc(p.sup) + '</td><td>' + esc(p.sector) + '</td><td>' + p.fechas.map(dmy).join(', ') + '</td>' +
        '<td><span class="pill" style="background:' + e[1] + ';color:' + e[2] + '" title="' + (p.sinEv ? 'Estaba marcada como ejecutada, pero no hay ninguna evaluación de ese supervisor ni en ese sector' : '') + '">' + e[0] + (p.sinEv ? ' · sin evaluación' : '') + '</span></td><td>' + esc((p.motivos || []).map(function (m) { return m.m; }).filter(Boolean).join(' · ') || '—') + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="vac">Nada que mostrar.</div>') + '</div>';
  }

  async function cargar() {
    OV.querySelector('.gr').innerHTML = '<div class="vac" style="grid-column:1/-1">⏳ Cargando ' + esc(S.anio) + ' y ' + (S.anio - 1) + '…</div>'; OV.querySelector('.kp').innerHTML = ''; OV.querySelector('.det').innerHTML = '';
    try {
      var r = await Promise.all([PS._post('eti/porSupervisor', { anio: S.anio }), PS._post('eti/porSupervisor', { anio: String(S.anio - 1) }).catch(function () { return null; })]);
      A = PS._armar(r[0]); B = r[1] ? PS._armar(r[1]) : null;
    } catch (e) { OV.querySelector('.gr').innerHTML = '<div class="vac" style="grid-column:1/-1">⚠️ No se pudo cargar: ' + esc(e.message) + '</div>'; return; }
    var sups = {}; A.progs.forEach(function (p) { var k = nn(p.sup); if (!sups[k] || (/[a-z]/.test(p.sup) && !/[a-z]/.test(sups[k]))) sups[k] = p.sup; });
    var ss = OV.querySelector('[data-f=sup]'); ss.innerHTML = '<option value="">Todos los supervisores</option>' + Object.keys(sups).sort().map(function (k) { return '<option value="' + esc(k) + '">' + esc(sups[k]) + '</option>'; }).join('');
    if (S.sup && !sups[S.sup]) S.sup = ''; ss.value = S.sup; ss.style.display = Object.keys(sups).length > 1 ? '' : 'none';
    var sedes = {}; A.progs.forEach(function (p) { sedes[p.sede] = 1; }); var sd = OV.querySelector('[data-f=sede]'); sd.style.display = Object.keys(sedes).length > 1 ? '' : 'none'; if (sd.style.display === 'none') S.sede = '';
    pintar();
  }
  function abrir() {
    if (OV) OV.remove();
    if (!document.getElementById('eestCss')) { var st = document.createElement('style'); st.id = 'eestCss'; st.textContent = CSS; document.head.appendChild(st); }
    var y = +hasta().slice(0, 4); S.anio = S.anio || String(y); S.sel = null;
    var anios = []; for (var a = y + 1; a >= 2026; a--) anios.push(a);
    OV = document.createElement('div'); OV.id = 'eestOv';
    OV.innerHTML = '<div class="box"><div class="hd"><h3>📊 Estadísticas · Programación ETI</h3><button type="button" data-x>✕ Cerrar</button></div>' +
      '<div class="fil"><select data-f="anio">' + anios.map(function (a) { return '<option' + (String(a) === S.anio ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select>' +
      '<select data-f="sede"><option value="">Piura y Olmos</option><option value="PIURA">Piura</option><option value="OLMOS">Olmos</option></select>' +
      '<select data-f="emp"><option value="">Todas las empresas</option><option value="RAPEL">Rapel</option><option value="VERFRUT">Verfrut</option><option value="OLMOS">Olmos</option></select>' +
      '<select data-f="sup"></select></div><div class="kp"></div><div class="gr"></div><div class="det"></div></div>';
    document.body.appendChild(OV);
    OV.querySelector('[data-x]').onclick = function () { OV.remove(); OV = null; };
    OV.onclick = function (e) { if (e.target === OV) { OV.remove(); OV = null; } };
    ['sede', 'emp', 'sup'].forEach(function (k) { var el = OV.querySelector('[data-f=' + k + ']'); el.value = S[k]; el.onchange = function () { S[k] = el.value; S.sel = null; pintar(); }; });
    OV.querySelector('[data-f=anio]').onchange = function () { S.anio = this.value; S.sel = null; cargar(); };
    cargar();
  }
  window.etiEstadisticas = { abrir: abrir };
})();
