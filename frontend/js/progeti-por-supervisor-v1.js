/* ═══════════════════════════════════════════════════════════════════════════
   progeti-por-supervisor-v1.js — _ETI_POR_SUP_V1 (16-dic-2026) · Programación ETI → 📑 Informes ETI → 👥 Informes por supervisor
   Cada supervisor y cada sector: Capacitación · Check List · Reforzamiento → programadas, ejecutadas, con informe,
   informe pendiente y vencidas; con clic se ve cada programación y se abre su informe (Word).
   Datos: servidor eti/porSupervisor (solo LEE). Administradores, Joel y Lucía ven todo; cada supervisor solo lo suyo.
   Apagar: quitar la etiqueta <script> de programacion-eti.html (o ETI_POR_SUP=off en el servidor).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.etiPorSupervisor) return;
  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/', REG = '?forceFunctionRegion=sa-east-1';
  var TIPOS = [
    { k: 'cap', tema: 'CAPACITACIONES ETI', t: 'Capacitación', ic: '📘', col: '#ca8a04', bg: '#fefce8' },
    { k: 'chk', tema: 'EVALUACIONES DE CHECKLIST', t: 'Check List', ic: '📗', col: '#15803d', bg: '#ecfccb' },
    { k: 'ref', tema: 'REFORZAMIENTO', t: 'Reforzamiento', ic: '📙', col: '#c2410c', bg: '#ffedd5' },
    { k: 'com', tema: 'COMUNICADOS', t: 'Comunicado', ic: '📢', col: '#7c3aed', bg: '#f3e8ff', sinInf: true }   /* _ETI_COMUNICADOS_V1: sin informe; se cumple con el escaneo */
  ];
  var MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
  var RE_OLMOS = /OLMOS|BOMAREA|PIRONA|MOSQUETA|HEFEI|LEFKADA/;
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var nn = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); };
  var dmy = function (f) { return f ? String(f).slice(0, 10).split('-').reverse().join('/') : '—'; };
  var hoy = function () { var d = new Date(Date.now() - 5 * 36e5); return d.toISOString().slice(0, 10); };
  var masDias = function (f, n) { var d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  function post(ruta, cuerpo) {
    var h = { 'Content-Type': 'application/json' }, t = ''; try { t = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    if (t) h.Authorization = 'Bearer ' + t;
    return fetch(API + ruta + REG, { method: 'POST', headers: h, body: JSON.stringify(cuerpo) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.success) throw new Error((j && j.error) || ('HTTP ' + r.status)); return j; });
    });
  }

  /* ── preparar datos ── */
  function fechasDe(p) {
    var fs = Array.isArray(p.fechas) && p.fechas.length ? p.fechas : [p.fp, p.ff || p.fp];
    return fs.map(function (f) { return String(f || '').slice(0, 10); }).filter(function (f) { return /^\d{4}-\d{2}-\d{2}$/.test(f); }).sort();
  }
  function tipoInforme(i) {
    if (i.origen === 'eval') return 'chk';
    var t = nn(i.tema + ' ' + (i.tipo || ''));
    if (/REFORZ/.test(t)) return 'ref';
    if (/^BUENAS PRACTICAS SOCIALES/.test(nn(i.tema)) || (/^LEGISLACION LABORAL/.test(nn(i.tema)) && /ETICA/.test(nn(i.tema)))) return 'cap';
    return 'otro';
  }
  function sedeDe(x) { return RE_OLMOS.test(nn((x.sede || '') + ' ' + (x.empresa || '') + ' ' + (x.sector || ''))) ? 'OLMOS' : 'PIURA'; }

  function armar(J) {
    var H = hoy(), nombres = J.nombres || {};
    var inf = (J.informes || []).map(function (i) {
      var fs = (Array.isArray(i.fechas) ? i.fechas : []).map(function (f) { return String(f || '').slice(0, 10); }).filter(Boolean).sort();
      return { id: i.id, origen: i.origen, k: tipoInforme(i), sup: nombres[String(i.usuario || '').trim().toLowerCase()] || i.nombre || i.usuario || '—',
        sector: i.sector || '—', empresa: i.empresa || '', tema: i.tema || '', docx: i.docx || '', fechas: fs, finf: String(i.finf || i.creado || '').slice(0, 10), usado: false };
    });
    var porId = {}; inf.forEach(function (i) { porId[i.id] = i; });
    var progs = (J.progs || []).map(function (p) {
      var T = TIPOS.filter(function (t) { return t.tema === p.tema; })[0]; if (!T) return null;
      var fs = fechasDe(p); if (!fs.length) return null;
      var ini = fs[0], fin = fs[fs.length - 1], ej = p.estado === 'ejecutada', tarde = ej && p.cierre === 'tardio';
      var est = tarde ? 'tarde' : ej ? 'ejec' : fin < H ? 'venc' : ini <= H ? 'curso' : 'prox';
      var informe = null;
      if (T.k === 'chk') {
        informe = inf.filter(function (i) { return i.origen === 'eval' && nn(i.sector) === nn(p.sector) && i.fechas.some(function (f) { return f >= ini && f <= masDias(fin, 7); }); })[0] || null;
      } else if (p.informe_id) informe = porId[p.informe_id] || { id: p.informe_id, docx: '', k: T.k };
      if (informe && informe.usado !== undefined) informe.usado = true;
      var exigible = p.exigible !== 'false' && !tarde && !T.sinInf;
      return { id: p.id, k: T.k, obs: T.k === 'chk' && p.estado === 'ejecutada' && Array.isArray(p.obs) ? p.obs : null, sinEv: p.cierre === 'sin_evidencia', asunto: p.asunto || '', motivos: Array.isArray(p.motivos) ? p.motivos : [], sup: p.supervisor || '—', sector: p.sector || '—', empresa: p.empresa || '', sede: sedeDe(p), ini: ini, fin: fin, fechas: fs,
        est: est, registros: p.registros || 0, reprog: Number(p.reprog) || 0, informe: informe, pendInf: (est === 'ejec') && !informe && exigible };
    }).filter(Boolean);
    inf.forEach(function (i) { i.sede = sedeDe(i); });
    return { progs: progs, inf: inf, todo: !!J.todo, anio: J.anio };
  }

  /* ── interfaz ── */
  var S = { anio: '', sede: '', emp: '', mes: '', q: '', abiertos: {} }, D = null, OV = null;
  var CSS = '#esupOv{position:fixed;inset:0;z-index:3500;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto;font-family:Inter,Barlow,"Segoe UI",sans-serif}' +
    '#esupOv .box{background:#fff;border-radius:14px;width:min(1180px,100%);box-shadow:0 20px 50px rgba(15,23,42,.3);overflow:hidden}' +
    '#esupOv .hd{background:#0a2463;color:#fff;padding:14px 18px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}' +
    '#esupOv .hd h3{margin:0;font-size:17px;flex:1}#esupOv .hd button{background:rgba(255,255,255,.15);border:0;color:#fff;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:14px}' +
    '#esupOv .fil{display:flex;gap:8px;flex-wrap:wrap;padding:12px 18px;border-bottom:1px solid #e2e8f0;background:#f8fafc;align-items:center}' +
    '#esupOv select,#esupOv input{border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font-size:13px;background:#fff}' +
    '#esupOv .ley{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;font-size:12px}#esupOv .ley span{padding:3px 8px;border-radius:20px;font-weight:600}' +
    '#esupOv .kp{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:14px 18px}' +
    '#esupOv .kc{border-radius:12px;padding:10px 12px;border:1px solid #e2e8f0}#esupOv .kc b{font-size:14px}#esupOv .kc .n{display:flex;gap:12px;flex-wrap:wrap;margin-top:6px;font-size:12px;color:#475569}#esupOv .kc .n i{font-style:normal;font-weight:800;font-size:18px;color:#0f172a;display:block}' +
    '#esupOv .tw{padding:0 18px 18px;overflow:auto}#esupOv table{width:100%;border-collapse:collapse;font-size:13px}' +
    '#esupOv th{position:sticky;top:0;background:#0a2463;color:#fff;padding:7px 6px;font-weight:600;font-size:12px}#esupOv td{padding:7px 6px;border-bottom:1px solid #eef2f7;text-align:center}' +
    '#esupOv td.l{text-align:left}#esupOv tr.sup td{background:#eef2ff;font-weight:700}#esupOv tr.sec{cursor:pointer}#esupOv tr.sec:hover td{background:#f8fafc}' +
    '#esupOv .pill{display:inline-block;padding:2px 8px;border-radius:20px;font-size:11.5px;font-weight:700;white-space:nowrap}' +
    '#esupOv .ok{background:#dcfce7;color:#166534}#esupOv .am{background:#fef3c7;color:#92400e}#esupOv .rj{background:#fee2e2;color:#991b1b}#esupOv .az{background:#dbeafe;color:#1e40af}#esupOv .gr{background:#f1f5f9;color:#475569}' +
    '#esupOv .det td{background:#fcfcfd;text-align:left}#esupOv .det table{font-size:12.5px;margin:4px 0 8px}#esupOv .det th{background:#e2e8f0;color:#0f172a;position:static}' +
    '#esupOv a.w{color:#1d4ed8;font-weight:700;text-decoration:none}#esupOv .vac{padding:30px;text-align:center;color:#64748b}' +
    '@media(max-width:1000px){#esupOv .kp{grid-template-columns:1fr 1fr}}@media(max-width:600px){#esupOv .kp{grid-template-columns:1fr}}';

  var ESTADOS = { ejec: ['Ejecutada', 'ok'], tarde: ['Con retraso', 'am'], venc: ['Vencida', 'rj'], curso: ['En curso', 'az'], prox: ['Próxima', 'gr'] };
  function filtrar(lista, esInf) {
    return lista.filter(function (x) {
      if (S.sede && x.sede !== S.sede) return false;
      if (S.emp && nn(x.empresa).indexOf(S.emp) < 0) return false;
      if (S.mes) { var f = esInf ? (x.fechas[0] || x.finf) : x.ini; if (!f || f.slice(5, 7) !== S.mes) return false; }
      if (S.q && nn(x.sup + ' ' + x.sector).indexOf(nn(S.q)) < 0) return false;
      return true;
    });
  }
  function vacio() { var o = {}; TIPOS.forEach(function (t) { o[t.k] = { prog: 0, ejec: 0, tarde: 0, venc: 0, inf: 0, pend: 0 }; }); o.otro = { inf: 0 }; return o; }
  function sumar(o, p) { var e = o[p.k]; e.prog++; if (p.est === 'ejec') e.ejec++; else if (p.est === 'tarde') e.tarde++; else if (p.est === 'venc') e.venc++; if (p.pendInf) e.pend++; }

  function pintar() {
    var P = filtrar(D.progs), I = filtrar(D.inf, true), tot = vacio(), G = {};
    var g = function (sup, sec) { var ks = nn(sup), kc = nn(sec); var s = G[ks] || (G[ks] = { sup: sup, sec: {}, t: vacio() }); if (/[a-z]/.test(sup) && !/[a-z]/.test(s.sup)) s.sup = sup;   /* se muestra el nombre escrito normal, no en mayusculas */ return { s: s, c: s.sec[kc] || (s.sec[kc] = { sector: sec, t: vacio(), progs: [], inf: [] }) }; };
    P.forEach(function (p) { sumar(tot, p); var r = g(p.sup, p.sector); sumar(r.s.t, p); sumar(r.c.t, p); r.c.progs.push(p); });
    I.forEach(function (i) { var o = i.k === 'otro' ? 'otro' : i.k; tot[o].inf++; var r = g(i.sup, i.sector); r.s.t[o].inf++; r.c.t[o].inf++; r.c.inf.push(i); });
    var kp = TIPOS.map(function (t) { var e = tot[t.k], hechas = e.ejec + e.tarde;
      return '<div class="kc" style="background:' + t.bg + ';border-color:' + t.col + '55"><b style="color:' + t.col + '">' + t.ic + ' ' + t.t + '</b><div class="n">' +
        '<span><i>' + e.prog + '</i>Programadas</span><span><i>' + hechas + '</i>Ejecutadas' + (e.tarde ? ' (' + e.tarde + ' con retraso)' : '') + '</span>' +
        (t.sinInf ? '<span style="align-self:end">Sin informe: se cumple con el escaneo</span>' : '<span><i>' + e.inf + '</i>Informes emitidos</span><span><i style="color:' + (e.pend ? '#b45309' : '#0f172a') + '">' + e.pend + '</i>Informe pendiente</span>') +
        '<span><i style="color:' + (e.venc ? '#b91c1c' : '#0f172a') + '">' + e.venc + '</i>Vencidas</span></div></div>'; }).join('');
    var celdas = function (t) { return TIPOS.map(function (x) { var e = t[x.k], h = e.ejec + e.tarde;
      return '<td title="Ejecutadas / programadas">' + (e.prog ? h + '/' + e.prog : '—') + (e.venc ? ' <span class="pill rj">' + e.venc + ' venc.</span>' : '') + '</td>' +
        (x.sinInf ? '' : '<td>' + (e.inf ? '📄 ' + e.inf : '—') + (e.pend ? ' <span class="pill am">' + e.pend + ' pend.</span>' : '') + '</td>'); }).join('') +
      '<td>' + (t.otro.inf ? '📄 ' + t.otro.inf : '—') + '</td>'; };
    var filas = Object.keys(G).sort().map(function (ks) {
      var s = G[ks], out = '<tr class="sup"><td class="l">👤 ' + esc(s.sup) + '</td>' + celdas(s.t) + '</tr>';
      Object.keys(s.sec).sort().forEach(function (kc) {
        var c = s.sec[kc], id = ks + '|' + kc, ab = !!S.abiertos[id];
        out += '<tr class="sec" data-ab="' + esc(id) + '"><td class="l">' + (ab ? '▾' : '▸') + ' 📍 ' + esc(c.sector) + '</td>' + celdas(c.t) + '</tr>';
        if (ab) out += '<tr class="det"><td colspan="' + (2 + TIPOS.length * 2 - TIPOS.filter(function (t) { return t.sinInf; }).length) + '">' + detalle(c) + '</td></tr>';
      });
      return out;
    }).join('');
    var cab = '<tr><th class="l" style="text-align:left">Supervisor / sector</th>' + TIPOS.map(function (t) { return '<th>' + t.ic + ' ' + t.t + '<br><small>ejec./prog.</small></th>' + (t.sinInf ? '' : '<th>' + t.ic + ' Informes</th>'); }).join('') + '<th>📄 Otros temas<br><small>informes</small></th></tr>';
    OV.querySelector('.kp').innerHTML = kp;
    OV.querySelector('.tw').innerHTML = filas ? '<table><thead>' + cab + '</thead><tbody>' + filas + '</tbody></table>' +
      '<p style="font-size:12px;color:#64748b;margin:10px 0 0">Clic en un sector para ver cada programación y abrir sus informes. "Informe pendiente": se ejecutó y aún no tiene informe. "Otros temas": informes de capacitaciones que no son ETI (por ejemplo cambio de horario).</p>'
      : '<div class="vac">No hay programaciones ni informes con estos filtros.</div>';
    Array.prototype.forEach.call(OV.querySelectorAll('tr.sec'), function (tr) { tr.onclick = function () { var k = tr.getAttribute('data-ab'); S.abiertos[k] = !S.abiertos[k]; pintar(); }; });
  }
  function wordDe(i) { return i && i.docx ? '<a class="w" href="' + esc(i.docx) + '" target="_blank" rel="noopener">📄 Word</a>' : ''; }
  function detalle(c) {
    var ps = c.progs.slice().sort(function (a, b) { return a.ini < b.ini ? -1 : 1; });
    var h = '';
    if (ps.length) h += '<table><thead><tr><th>Tipo</th><th>Fechas programadas</th><th>Estado</th><th>Días con registro</th><th>Reprog.</th><th>Informe</th></tr></thead><tbody>' + ps.map(function (p) {
      var T = TIPOS.filter(function (t) { return t.k === p.k; })[0], E = ESTADOS[p.est];
      var obsTxt = p.obs ? (p.obs.length ? '<br><span class="pill am" title="' + esc(p.obs.map(function (o) { return 'Ruta ' + o.ruta + (o.cod ? ' (' + o.cod + ')' : '') + ' · ' + o.tema + ' ' + Math.round((+o.pct || 0) * 100) + '% → ' + (o.area || 'Gestión Humana'); }).join(' | ')) + '">⚠️ ' + p.obs.length + ' a reforzar</span>' : '<br><span class="pill ok">✅ sin observación</span>') : '';   /* _ETI_CHK_OBS_V1 */
      var infTxt = T.sinInf ? '<span class="pill gr">No aplica</span>' : p.informe ? '<span class="pill ok">Emitido</span> ' + wordDe(p.informe) : p.pendInf ? '<span class="pill am">Pendiente</span>' : '<span class="pill gr">—</span>';
      return '<tr><td><span class="pill" style="background:' + T.bg + ';color:' + T.col + '">' + T.ic + ' ' + T.t + '</span>' + (p.asunto ? '<br><small>' + esc(p.asunto) + '</small>' : '') + '</td><td>' + p.fechas.map(dmy).join(', ') + '</td>' +
        '<td><span class="pill ' + E[1] + '">' + E[0] + (p.sinEv ? ' · sin evaluación' : '') + '</span>' + obsTxt + '</td><td>' + (p.k === 'chk' ? '—' : p.registros) + '</td><td>' + (p.reprog || '—') + '</td><td>' + infTxt + '</td></tr>';
    }).join('') + '</tbody></table>';
    if (c.inf.length) h += '<b style="font-size:12.5px">Informes emitidos en este sector (' + c.inf.length + ')</b><table><thead><tr><th>Tipo</th><th>Tema</th><th>Fechas</th><th>Emitido</th><th>Archivo</th></tr></thead><tbody>' +
      c.inf.slice().sort(function (a, b) { return a.finf < b.finf ? 1 : -1; }).map(function (i) {
        var T = TIPOS.filter(function (t) { return t.k === i.k; })[0] || { ic: '📄', t: 'Otro tema', col: '#475569', bg: '#f1f5f9' };
        return '<tr><td><span class="pill" style="background:' + T.bg + ';color:' + T.col + '">' + T.ic + ' ' + T.t + '</span></td><td>' + esc(i.origen === 'eval' ? 'Evaluación de checklist' : i.tema || '—') + '</td><td>' + i.fechas.map(dmy).join(', ') + '</td><td>' + dmy(i.finf) + '</td><td>' + (wordDe(i) || '—') + '</td></tr>';
      }).join('') + '</tbody></table>';
    return h || '<span style="color:#64748b">Sin detalle.</span>';
  }

  async function cargarDatos() {
    OV.querySelector('.tw').innerHTML = '<div class="vac">⏳ Cargando programaciones e informes…</div>';
    try { D = armar(await post('eti/porSupervisor', { anio: S.anio })); }
    catch (e) { OV.querySelector('.tw').innerHTML = '<div class="vac">⚠️ No se pudo cargar: ' + esc(e.message) + '</div>'; OV.querySelector('.kp').innerHTML = ''; return; }
    var sedes = {}; D.progs.concat(D.inf).forEach(function (x) { sedes[x.sede] = 1; });
    var ss = OV.querySelector('[data-f=sede]'); ss.style.display = Object.keys(sedes).length > 1 ? '' : 'none'; if (ss.style.display === 'none') S.sede = '';
    pintar();
  }
  function abrir() {
    if (OV) OV.remove();
    if (!document.getElementById('esupCss')) { var st = document.createElement('style'); st.id = 'esupCss'; st.textContent = CSS; document.head.appendChild(st); }
    var y = Number(hoy().slice(0, 4)); S.anio = S.anio || String(y);
    var anios = []; for (var a = y + 1; a >= 2025; a--) anios.push(a);
    OV = document.createElement('div'); OV.id = 'esupOv';
    OV.innerHTML = '<div class="box"><div class="hd"><h3>👥 Informes por supervisor</h3><button type="button" data-x>✕ Cerrar</button></div>' +
      '<div class="fil">' +
      '<select data-f="anio">' + anios.map(function (a) { return '<option' + (String(a) === S.anio ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select>' +
      '<select data-f="sede"><option value="">Piura y Olmos</option><option value="PIURA">Piura</option><option value="OLMOS">Olmos</option></select>' +
      '<select data-f="emp"><option value="">Todas las empresas</option><option value="RAPEL">Rapel</option><option value="VERFRUT">Verfrut</option><option value="OLMOS">Olmos</option></select>' +
      '<select data-f="mes"><option value="">Todo el año</option>' + MESES.map(function (m, i) { return '<option value="' + String(i + 1).padStart(2, '0') + '">' + m + '</option>'; }).join('') + '</select>' +
      '<input data-f="q" placeholder="🔎 Supervisor o sector" style="min-width:180px">' +
      '<div class="ley">' + TIPOS.map(function (t) { return '<span style="background:' + t.bg + ';color:' + t.col + '">' + t.ic + ' ' + t.t + '</span>'; }).join('') + '</div></div>' +
      '<div class="kp"></div><div class="tw"></div></div>';
    document.body.appendChild(OV);
    OV.querySelector('[data-x]').onclick = function () { OV.remove(); OV = null; };
    OV.onclick = function (e) { if (e.target === OV) { OV.remove(); OV = null; } };
    ['sede', 'emp', 'mes'].forEach(function (k) { var el = OV.querySelector('[data-f=' + k + ']'); el.value = S[k]; el.onchange = function () { S[k] = el.value; pintar(); }; });
    OV.querySelector('[data-f=anio]').onchange = function () { S.anio = this.value; cargarDatos(); };
    var q = OV.querySelector('[data-f=q]'); q.value = S.q; q.oninput = function () { S.q = q.value; clearTimeout(q._t); q._t = setTimeout(pintar, 200); };
    cargarDatos();
  }
  window.etiPorSupervisor = { abrir: abrir, _armar: armar, _post: post, TIPOS: TIPOS };   /* _post/TIPOS: los usa progeti-estadisticas-v1.js */
})();
