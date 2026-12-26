/* ═════════════════════════════════════════════════════════════════════════════
   _INV_GERENCIA_V1 (24-dic-2026, pedido de Joel) — Reporte del inventario para gerencia
   Pestaña "📑 Reporte gerencia" del Inventario de canastas: se elige el año y el evento y se ve el
   reporte actual (evento en curso, parcial) o los reportes anteriores (eventos cerrados), con
   indicadores, gráficos, responsables, productos, resumen y saldo/cierre. Botones: PDF para gerencia
   (ventana de impresión → "Guardar como PDF", con los gráficos) y Excel.
   Solo lectura (acción inve/gerencia del servidor). Casilla propia inv_gerencia: solo a quien Joel la
   marque. Respeta la sede con la que se trabaja (nadie de Olmos ve lo de Piura).
   Confidencial: el reporte lleva la nota de uso exclusivo de gerencia.
   ═════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._invGerencia) return;
  var G = { sede: null, anio: null, id: null, vista: 'actual', datos: null, cargando: false, error: '', pedido: 0 };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var N = function (v) { return Number(v) || 0; };
  var f = function (n) { return N(n).toLocaleString('en-US', { maximumFractionDigits: 0 }); };
  var pc = function (a, b, d) { return b > 0 ? (a / b * 100).toFixed(d == null ? 1 : d) + '%' : '—'; };
  var dma = function (s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : s; };
  var dm = function (s) { s = String(s || ''); return s.slice(8, 10) + '/' + s.slice(5, 7); };
  var UNI = { CANASTA: ['canasta', 'canastas'], BOLSA: ['bolsa de víveres', 'bolsas de víveres'], OTRO: ['unidad', 'unidades'] };
  var uni = function (e, n) { var u = UNI[(e && e.tipo) || 'CANASTA'] || UNI.CANASTA; return n === 1 ? u[0] : u[1]; };
  var C = { azul: '#0F2748', celeste: '#5FA8D3', ambar: '#E8A33D', naranja: '#B45309', rojo: '#B42318', rosa: '#F2A097', linea: '#E6EBF2', gris: '#5B6B82', verde: '#1F6B3A' };
  var fechaHora = function (iso) { try { return new Date(iso).toLocaleString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) { return String(iso || ''); } };

  function css() {
    if ($('invGerCss')) return;
    var s = document.createElement('style'); s.id = 'invGerCss';
    s.textContent = '.ig{font-family:Inter,"Segoe UI",Arial,sans-serif;color:#1F2A3C}.ig .ig-card{background:#fff;border:1px solid #D6DEE9;border-radius:10px;padding:16px 18px;margin-bottom:14px}' +
      '.ig h3{margin:0 0 4px;font-size:16px;color:#0F2748}.ig .ig-sub{font-size:12px;color:#5B6B82;margin-bottom:12px}.ig .ig-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:14px}' +
      '.ig .ig-kpi{background:#fff;border:1px solid #D6DEE9;border-radius:10px;padding:14px 16px}.ig .ig-kl{font-size:11px;font-weight:600;color:#5B6B82;text-transform:uppercase;letter-spacing:.5px}.ig .ig-kv{font-size:28px;font-weight:700;color:#0F2748;margin-top:6px}' +
      '.ig .ig-ks{font-size:12px;color:#5B6B82}.ig .ig-fila{display:flex;flex-wrap:wrap;gap:14px}.ig .ig-fila>.ig-card{flex:1 1 440px;min-width:0}.ig .ig-bar{height:10px;background:#E6EBF2;border-radius:5px;margin-top:4px;overflow:hidden;display:flex}' +
      '.ig table.ig-t{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #D6DEE9;border-radius:8px;overflow:hidden;font-size:13px}.ig .ig-t th{background:#E6EBF2;color:#3D4C63;font-size:11px;font-weight:600;letter-spacing:.4px;text-transform:uppercase;text-align:left;padding:9px 10px;border-bottom:1px solid #D6DEE9}' +
      '.ig .ig-t td{padding:9px 10px;border-bottom:1px solid #E6EBF2;background:#fff;vertical-align:top}.ig .ig-t tbody tr:last-child td{border-bottom:none}.ig .ig-t tfoot td{background:#F3F5F8;font-weight:700;border-top:1px solid #D6DEE9}.ig .ig-n{text-align:right;white-space:nowrap}' +
      '.ig .ig-chip{display:inline-block;padding:2px 8px;border-radius:4px;font-weight:600;font-size:12px}.ig .ig-ley{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:#3D4C63;margin-top:8px}.ig .ig-ley span{display:inline-flex;align-items:center;gap:6px}' +
      '.ig .ig-sq{width:12px;height:12px;border-radius:2px;display:inline-block}.ig .ig-tw{overflow-x:auto}.ig .ig-btn-tab{height:44px;padding:0 16px;border-radius:8px;border:1px solid #D6DEE9;background:#fff;color:#0F2748;font-weight:600;font-size:14px;cursor:pointer}' +
      '.ig .ig-btn-tab.on{background:#0F2748;color:#fff;border-color:#0F2748}.ig .ig-ev{background:#fff;border:1px solid #D6DEE9;border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:6px}';
    document.head.appendChild(s);
  }

  /* ───────── gráficos (SVG, sin librerías) ───────── */
  function svgEntregas(dias) {
    var D = (dias || []).filter(function (d) { return N(d.entregadas) > 0; });
    if (!D.length) return '<div class="ig-sub">Todavía no hay entregas registradas.</div>';
    var W = 640, H = 240, x0 = 46, y0 = 196, alto = 180, ancho = W - x0 - 10, paso = ancho / D.length, bw = Math.max(6, Math.min(44, paso * 0.62));
    var max = Math.max.apply(null, D.map(function (d) { return N(d.entregadas); })), tot = D.reduce(function (s, d) { return s + N(d.entregadas); }, 0);
    var esc1 = max > 0 ? alto / max : 0, s = '<div class="ig-tw"><svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;min-width:560px;height:auto;display:block" role="img" aria-label="Entregas por día">';
    s += '<g stroke="' + C.linea + '"><line x1="' + x0 + '" y1="' + (y0 - alto) + '" x2="' + W + '" y2="' + (y0 - alto) + '"/><line x1="' + x0 + '" y1="' + (y0 - alto / 2) + '" x2="' + W + '" y2="' + (y0 - alto / 2) + '"/><line x1="' + x0 + '" y1="' + y0 + '" x2="' + W + '" y2="' + y0 + '"/></g>';
    s += '<g fill="' + C.gris + '" font-size="11" font-family="Inter,sans-serif" text-anchor="end"><text x="' + (x0 - 6) + '" y="' + (y0 - alto + 4) + '">' + f(max) + '</text><text x="' + (x0 - 6) + '" y="' + (y0 - alto / 2 + 4) + '">' + f(max / 2) + '</text><text x="' + (x0 - 6) + '" y="' + (y0 + 4) + '">0</text></g>';
    var acu = 0, pts = [];
    D.forEach(function (d, i) {
      var cx = x0 + paso * i + paso / 2, x = cx - bw / 2, y = y0, partes = [[N(d.lista), C.azul], [N(d.tickets), C.celeste], [N(d.donaciones), C.ambar]];
      partes.forEach(function (p) { var h = p[0] * esc1; if (h > 0) { y -= h; s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + p[1] + '"><title>' + esc(dma(d.fecha)) + ': ' + f(p[0]) + '</title></rect>'; } });
      acu += N(d.entregadas); pts.push(cx.toFixed(1) + ',' + (y0 - (tot > 0 ? acu / tot * alto : 0)).toFixed(1));
      if (D.length <= 16 || i % Math.ceil(D.length / 16) === 0) s += '<text x="' + cx.toFixed(1) + '" y="' + (y0 + 16) + '" fill="' + C.gris + '" font-size="11" font-family="Inter,sans-serif" text-anchor="middle">' + esc(dm(d.fecha)) + '</text>';
    });
    s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + C.naranja + '" stroke-width="2.5"/></svg></div>';
    return s + '<div class="ig-ley"><span><i class="ig-sq" style="background:' + C.azul + '"></i>Por lista</span><span><i class="ig-sq" style="background:' + C.celeste + '"></i>Por tickets</span><span><i class="ig-sq" style="background:' + C.ambar + '"></i>Donaciones</span><span><i style="width:16px;height:3px;background:' + C.naranja + ';display:inline-block"></i>Acumulado (de 0 al 100% entregado)</span></div>';
  }
  function svgDona(e) {
    var t = N(e.entregadas), parts = [[N(e.lista), C.azul, 'Por lista'], [N(e.tickets), C.celeste, 'Por tickets'], [N(e.donaciones), C.ambar, 'Donaciones']], L = 2 * Math.PI * 70, off = 0;
    var s = '<svg viewBox="0 0 200 200" style="width:170px;height:170px;display:block;margin:0 auto" role="img" aria-label="Cómo se entregó">';
    if (!t) s += '<circle cx="100" cy="100" r="70" fill="none" stroke="' + C.linea + '" stroke-width="34"/>';
    parts.forEach(function (p) { if (!t || !p[0]) return; var l = p[0] / t * L; s += '<circle cx="100" cy="100" r="70" fill="none" stroke="' + p[1] + '" stroke-width="34" stroke-dasharray="' + l.toFixed(2) + ' ' + L.toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 100 100)"/>'; off += l; });
    s += '<text x="100" y="98" text-anchor="middle" font-size="22" font-weight="700" fill="' + C.azul + '" font-family="Inter,sans-serif">' + f(t) + '</text><text x="100" y="117" text-anchor="middle" font-size="11" fill="' + C.gris + '" font-family="Inter,sans-serif">entregadas</text></svg>';
    s += '<div style="display:flex;flex-direction:column;gap:7px;font-size:13px;margin-top:10px">' + parts.map(function (p) { return '<div style="display:flex;justify-content:space-between;gap:8px"><span><i class="ig-sq" style="background:' + p[1] + '"></i> ' + p[2] + '</span><b>' + f(p[0]) + ' · ' + pc(p[0], t) + '</b></div>'; }).join('') + '</div>';
    return s;
  }
  function barrasRecepcion(P) {
    var L = (P || []).filter(function (p) { return p.pedido != null && N(p.pedido) > 0; });
    if (!L.length) return '<div class="ig-sub">El evento no tiene cantidades pedidas en su lista de productos.</div>';
    return L.map(function (p) {
      var util = Math.max(0, N(p.recibido) - N(p.danado)), v = Math.min(100, util / N(p.pedido) * 100), col = v >= 100 ? '#1F6FB2' : C.naranja;
      return '<div style="margin-bottom:9px;font-size:12px"><div style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(p.producto) + '</span><b>' + v.toFixed(v >= 100 ? 0 : 1) + '%</b></div><div class="ig-bar"><div style="width:' + v.toFixed(1) + '%;background:' + col + '"></div></div></div>';
    }).join('') + '<div class="ig-sub" style="margin:6px 0 0">Recibido en buen estado contra lo pedido. En naranja: productos con faltante.</div>';
  }
  function barrasPerdida(P) {
    var L = (P || []).filter(function (p) { return N(p.danado) + N(p.merma) > 0; }).sort(function (a, b) { return (N(b.danado) + N(b.merma)) - (N(a.danado) + N(a.merma)); }).slice(0, 10);
    if (!L.length) return '<div class="ig-sub">No se registró producto dañado ni merma.</div>';
    var max = N(L[0].danado) + N(L[0].merma);
    return L.map(function (p) {
      var d = N(p.danado), m = N(p.merma);
      return '<div style="margin-bottom:9px;font-size:12px"><div style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(p.producto) + '</span><b>' + f(d + m) + '</b></div><div class="ig-bar"><div style="width:' + (d / max * 100).toFixed(1) + '%;background:' + C.rojo + '" title="Dañado al recibir: ' + f(d) + '"></div><div style="width:' + (m / max * 100).toFixed(1) + '%;background:' + C.rosa + '" title="Merma: ' + f(m) + '"></div></div></div>';
    }).join('') + '<div class="ig-ley"><span><i class="ig-sq" style="background:' + C.rojo + '"></i>Dañado al recibir</span><span><i class="ig-sq" style="background:' + C.rosa + '"></i>Merma al sacar de cajas o paquetes</span></div>';
  }
  var chip = function (txt, tono) { var t = { ok: ['#E7F5EC', '#1F6B3A'], warn: ['#FFF1DD', '#7A4A06'], info: ['#E3F1FB', '#0B4F7C'], mal: ['#FDE8E6', '#8A1C12'] }[tono] || ['#EEF1F5', '#3D4C63']; return '<span class="ig-chip" style="background:' + t[0] + ';color:' + t[1] + '">' + esc(txt) + '</span>'; };

  /* ───────── cálculos del reporte ───────── */
  function calc(e) {
    var D = (e.dias || []).filter(function (d) { return N(d.entregadas) > 0; });
    var mayor = D.slice().sort(function (a, b) { return N(b.entregadas) - N(a.entregadas); })[0];
    var conFalta = (e.productos || []).filter(function (p) { return p.pedido != null && N(p.pedido) > 0 && N(p.recibido) - N(p.danado) < N(p.pedido); });
    var perdida = N(e.danado) + N(e.merma), mProd = (e.productos || []).slice().sort(function (a, b) { return (N(b.danado) + N(b.merma)) - (N(a.danado) + N(a.merma)); })[0];
    return { D: D, mayor: mayor, conFalta: conFalta, perdida: perdida, mProd: perdida > 0 ? mProd : null, prom: D.length ? N(e.entregadas) / D.length : 0, abierto: e.estado === 'ABIERTO' };
  }
  function resumenTexto(e, K) {
    var L = [];
    L.push((K.abierto ? 'A la fecha se ' : 'Se ') + 'entregó el ' + pc(e.entregadas, e.armadas) + ' de lo armado (' + f(e.entregadas) + ' de ' + f(e.armadas) + ' ' + uni(e, 2) + ') en ' + f(K.D.length) + ' día(s) de entrega' + (N(e.saldo) > 0 ? '; quedan ' + f(e.saldo) + ' por entregar o justificar.' : '.'));
    if (N(e.previstas) > 0) L.push('Se armó el ' + pc(e.armadas, e.previstas) + ' de lo previsto (' + f(e.previstas) + ').');
    if (N(e.pedido) > 0) L.push(K.conFalta.length ? K.conFalta.length + ' producto(s) con faltante: ' + K.conFalta.slice(0, 4).map(function (p) { return p.producto + ' ' + pc(Math.max(0, N(p.recibido) - N(p.danado)), N(p.pedido)); }).join(', ') + (K.conFalta.length > 4 ? '…' : '') + '.' : 'Llegó todo lo pedido en buen estado.');
    L.push(K.perdida > 0 ? 'La pérdida por producto dañado y merma fue ' + pc(K.perdida, e.recibido) + ' de lo recibido (' + f(K.perdida) + ' unidades)' + (K.mProd ? '; la mayor, en ' + K.mProd.producto + '.' : '.') : 'No se registró producto dañado ni merma.');
    if (N(e.donaciones) > 0) L.push(f(e.donaciones) + ' entregadas como donación; ' + f(e.donaciones_autorizadas) + ' con quién las autorizó.');
    return L;
  }

  /* ───────── armado del reporte (HTML; sirve para la pantalla y el PDF) ───────── */
  function reporteHtml(R, e) {
    var K = calc(e), h = '';
    h += K.abierto ? '<div style="background:#FFF7E6;border:1px solid #F2D49B;border-radius:8px;padding:10px 14px;font-size:13px;color:#6B4A0B;margin-bottom:14px"><b>Reporte parcial al ' + esc(fechaHora(R.generado)) + '.</b> Evento en curso' + (e.desde ? ' (del ' + esc(dma(e.desde)) + (e.hasta ? ' al ' + esc(dma(e.hasta)) : '') + ')' : '') + ': las cifras cambian mientras se registra.</div>'
      : '<div style="background:#E7F5EC;border:1px solid #B7DFC4;border-radius:8px;padding:10px 14px;font-size:13px;color:#1F6B3A;margin-bottom:14px"><b>Reporte final.</b> Evento cerrado' + (e.desde ? ' (del ' + esc(dma(e.desde)) + (e.hasta ? ' al ' + esc(dma(e.hasta)) : '') + ')' : '') + '.</div>';
    h += '<div class="ig-kpis">' +
      '<div class="ig-kpi"><div class="ig-kl">' + esc(uni(e, 2)) + ' armadas</div><div class="ig-kv">' + f(e.armadas) + '</div><div class="ig-ks">' + (N(e.previstas) > 0 ? pc(e.armadas, e.previstas) + ' de ' + f(e.previstas) + ' previstas' : 'sin cantidad prevista') + '</div></div>' +
      '<div class="ig-kpi"><div class="ig-kl">Entregadas</div><div class="ig-kv">' + f(e.entregadas) + '</div><div class="ig-ks">lista ' + f(e.lista) + ' · tickets ' + f(e.tickets) + ' · donaciones ' + f(e.donaciones) + '</div></div>' +
      '<div class="ig-kpi"><div class="ig-kl">Saldo</div><div class="ig-kv" style="color:' + (N(e.saldo) > 0 ? C.naranja : C.azul) + '">' + f(e.saldo) + '</div><div class="ig-ks">' + (N(e.cierres) > 0 ? f(e.cierres) + ' justificadas · ' : '') + (K.abierto ? 'pasa al día siguiente' : 'al cierre') + '</div></div>' +
      '<div class="ig-kpi"><div class="ig-kl">Avance de entrega</div><div class="ig-kv">' + pc(e.entregadas, e.armadas) + '</div><div class="ig-bar" style="height:8px;margin-top:8px"><div style="width:' + Math.min(100, N(e.armadas) ? N(e.entregadas) / N(e.armadas) * 100 : 0).toFixed(1) + '%;background:#1F6FB2"></div></div></div>' +
      '<div class="ig-kpi"><div class="ig-kl">Recepción vs pedido</div><div class="ig-kv">' + pc(e.recibido_pedido, e.pedido) + '</div><div class="ig-ks">' + ((e.productos || []).length) + ' productos · ' + K.conFalta.length + ' con faltante</div></div>' +
      '<div class="ig-kpi"><div class="ig-kl">Dañado + merma</div><div class="ig-kv" style="color:' + C.rojo + '">' + pc(K.perdida, e.recibido) + '</div><div class="ig-ks">' + f(K.perdida) + ' de ' + f(e.recibido) + ' unidades</div></div></div>';
    h += '<div class="ig-fila"><div class="ig-card" style="flex:2 1 520px"><h3>Entregas por día</h3><div class="ig-sub">Barras por tipo de entrega · línea: avance acumulado</div>' + svgEntregas(e.dias) + '</div>' +
      '<div class="ig-card" style="flex:1 1 280px"><h3>Cómo se entregó</h3><div class="ig-sub">Distribución de lo entregado</div>' + svgDona(e) + '</div></div>';
    h += '<div class="ig-fila"><div class="ig-card"><h3>Recepción por producto vs lo pedido</h3><div class="ig-sub">Porcentaje recibido en buen estado</div>' + barrasRecepcion(e.productos) + '</div>' +
      '<div class="ig-card"><h3>Producto dañado y merma</h3><div class="ig-sub">Unidades perdidas por producto</div>' + barrasPerdida(e.productos) + '</div></div>';
    var don = N(e.donaciones), donA = N(e.donaciones_autorizadas);
    var ind = [
      ['Avance de entrega', pc(e.entregadas, e.armadas), K.abierto ? '100% al cierre' : 'Lo armado', N(e.saldo) <= 0 ? chip('Completo', 'ok') : K.abierto ? chip('En curso', 'info') : chip('Saldo ' + f(e.saldo), 'warn')],
      ['Armado contra lo previsto', N(e.previstas) > 0 ? pc(e.armadas, e.previstas) : '—', N(e.previstas) > 0 ? f(e.previstas) + ' previstas' : 'Sin cantidad prevista', N(e.previstas) > 0 ? (N(e.armadas) >= N(e.previstas) ? chip('Cumplido', 'ok') : chip('Faltan ' + f(N(e.previstas) - N(e.armadas)), K.abierto ? 'info' : 'warn')) : ''],
      ['Cumplimiento de recepción', pc(e.recibido_pedido, e.pedido), N(e.pedido) > 0 ? '100% de lo pedido' : 'Sin pedido', N(e.pedido) > 0 ? (K.conFalta.length ? chip(K.conFalta.length + ' con faltante', 'warn') : chip('Completo', 'ok')) : ''],
      ['Pérdida (dañado + merma)', pc(K.perdida, e.recibido), 'Sobre lo recibido', K.perdida > 0 ? chip(f(K.perdida) + ' unidades', 'info') : chip('Sin pérdidas', 'ok')],
      ['Entregas por donación', pc(don, e.entregadas), 'Con autorización', don > 0 ? (donA >= don ? chip(f(donA) + ' de ' + f(don) + ' autorizadas', 'ok') : chip(f(don - donA) + ' sin autorización', 'mal')) : chip('Sin donaciones', 'ok')],
      ['Promedio entregado por día', f(K.prom), f(K.D.length) + ' día(s) de entrega', K.mayor ? 'Mayor día: ' + esc(dma(K.mayor.fecha)) + ' (' + f(K.mayor.entregadas) + ')' : '']
    ];
    if (K.abierto && N(e.jornadas_sin_cerrar) > 0) ind.push(['Días de entrega sin cerrar', f(e.jornadas_sin_cerrar), 'Cerrar cada día', chip('Pendiente', 'warn')]);
    h += '<div class="ig-card"><h3>Indicadores del evento</h3><div class="ig-tw"><table class="ig-t" style="min-width:640px"><thead><tr><th style="width:32%">Indicador</th><th style="width:16%">Resultado</th><th style="width:22%">Referencia</th><th style="width:30%">Lectura</th></tr></thead><tbody>' +
      ind.map(function (r) { return '<tr><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + r[3] + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    var RS = e.responsables || [];
    h += '<div class="ig-card"><h3>Responsables de la entrega</h3>' + (!RS.length ? '<div class="ig-sub">Todavía no hay días de entrega con responsable.</div>' :
      '<div class="ig-tw"><table class="ig-t" style="min-width:720px"><thead><tr><th style="width:24%">Responsable</th><th style="width:20%">Subresponsable</th><th style="width:8%" class="ig-n">Días</th><th style="width:12%" class="ig-n">Entregadas</th><th style="width:12%" class="ig-n">Donaciones</th><th style="width:24%">Autorizó</th></tr></thead><tbody>' +
      RS.map(function (r) { return '<tr><td><b>' + esc(r.responsable) + '</b></td><td>' + esc((r.subresponsables || []).join(', ') || '—') + '</td><td class="ig-n">' + f(r.dias) + '</td><td class="ig-n">' + f(r.entregadas) + '</td><td class="ig-n">' + f(r.donaciones) + '</td><td>' + esc((r.autorizan || []).join(', ') || '—') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td>Total</td><td><br></td><td class="ig-n">' + f(RS.reduce(function (s, r) { return s + N(r.dias); }, 0)) + '</td><td class="ig-n">' + f(RS.reduce(function (s, r) { return s + N(r.entregadas); }, 0)) + '</td><td class="ig-n">' + f(RS.reduce(function (s, r) { return s + N(r.donaciones); }, 0)) + '</td><td><br></td></tr></tfoot></table></div>' +
      '<div class="ig-sub" style="margin:8px 0 0">Sale de lo registrado en Entrega del día (responsable, subresponsable y quién autoriza) y de las donaciones.</div>') + '</div>';
    var PR = e.productos || [];
    h += '<div class="ig-card"><h3>Productos del evento</h3>' + (!PR.length ? '<div class="ig-sub">El evento aún no tiene productos.</div>' :
      '<div class="ig-tw"><table class="ig-t" style="min-width:860px"><thead><tr><th style="width:24%">Producto</th><th class="ig-n" style="width:10%">Pedido</th><th class="ig-n" style="width:10%">Recibido</th><th class="ig-n" style="width:9%">Dañado</th><th class="ig-n" style="width:9%">Merma</th><th class="ig-n" style="width:11%">Usado en armado</th><th class="ig-n" style="width:9%">Salidas</th><th class="ig-n" style="width:9%">Stock</th><th class="ig-n" style="width:9%">Faltante</th></tr></thead><tbody>' +
      PR.map(function (p) { return '<tr><td>' + esc(p.producto) + '</td><td class="ig-n">' + (p.pedido == null ? '—' : f(p.pedido)) + '</td><td class="ig-n">' + f(p.recibido) + '</td><td class="ig-n">' + f(p.danado) + '</td><td class="ig-n">' + f(p.merma) + '</td><td class="ig-n">' + f(p.usado) + '</td><td class="ig-n">' + f(p.salidas) + '</td><td class="ig-n"><b>' + f(p.stock) + '</b></td><td class="ig-n">' + (p.falta == null ? '—' : f(p.falta)) + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="ig-sub" style="margin:8px 0 0">Stock = recibido − dañado − merma − usado en armado − salidas justificadas.</div>') + '</div>';
    var CL = e.cierres_lista || [], DL = e.donaciones_lista || [];
    h += '<div class="ig-fila"><div class="ig-card"><h3>Resumen para gerencia</h3><ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.6">' + resumenTexto(e, K).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="ig-card"><h3>Saldo y cierre</h3><div style="font-size:13px;line-height:1.6">' + (K.abierto ? 'Mientras el evento está abierto, el saldo pasa al armado del día siguiente. Al cerrar, si queda saldo, se detalla en qué se repartió hasta dejarlo en cero.' : 'Evento cerrado: el saldo quedó justificado.') + '</div>' +
      '<div style="margin-top:10px;padding:10px 12px;background:#F3F5F8;border-radius:6px;font-size:13px"><b>Estado:</b> ' + (K.abierto ? 'abierto' : 'cerrado') + ' · saldo ' + f(e.saldo) + ' · ' + (CL.length ? CL.length + ' justificación(es)' : 'sin justificaciones') + '</div>' +
      (CL.length ? '<div class="ig-tw" style="margin-top:10px"><table class="ig-t"><thead><tr><th style="width:18%">Fecha</th><th style="width:30%">Qué</th><th class="ig-n" style="width:14%">Cantidad</th><th style="width:38%">En qué se usó / autoriza</th></tr></thead><tbody>' + CL.map(function (c) { return '<tr><td>' + esc(dma(c.fecha)) + '</td><td>' + esc(c.tipo === 'PRODUCTO' ? (c.producto || 'Producto') : uni(e, 2)) + '</td><td class="ig-n">' + f(c.cantidad) + '</td><td>' + esc([c.destino, c.detalle].filter(Boolean).join(': ')) + (c.autoriza ? '<br><span style="color:#5B6B82">Autoriza: ' + esc(c.autoriza) + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      (DL.length ? '<div style="margin-top:12px;font-weight:600;font-size:13px;color:#0F2748">Donaciones</div><div class="ig-tw" style="margin-top:6px"><table class="ig-t"><thead><tr><th style="width:18%">Fecha</th><th class="ig-n" style="width:14%">Cantidad</th><th style="width:34%">Recibe</th><th style="width:34%">Autoriza</th></tr></thead><tbody>' + DL.map(function (d) { return '<tr><td>' + esc(dma(d.fecha)) + '</td><td class="ig-n">' + f(d.cantidad) + '</td><td>' + esc(d.recibe) + '</td><td>' + esc(d.autoriza || '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + '</div></div>';
    h += '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:12px;color:#5B6B82;border-top:1px solid #D6DEE9;padding-top:10px;margin-top:4px"><span>Generado por ' + esc(R.usuario_nombre || R.usuario) + ' el ' + esc(fechaHora(R.generado)) + ' · Sistema RR.LL. · Sede ' + esc(R.sede_nombre || '') + '</span><span><b>Confidencial:</b> uso exclusivo de gerencia y personas autorizadas</span></div>';
    return h;
  }
  function anterioresHtml(R) {
    var E = R.eventos || [];
    if (!E.length) return '<div class="ig-card"><div class="ig-sub" style="margin:0">No hay eventos en ' + esc(R.anio) + ' para la sede ' + esc(R.sede_nombre) + '.</div></div>';
    var h = '<div class="ig-sub">Eventos de ' + esc(R.anio) + ' en la sede ' + esc(R.sede_nombre) + '. Cada uno abre su reporte con la misma estructura: indicadores, gráficos, responsables, productos y cierre.</div>';
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin-bottom:14px">' + E.map(function (e) {
      var ab = e.estado === 'ABIERTO', pend = !ab && N(e.saldo) > 0;
      var et = ab ? '<span style="color:#0B4F7C">En curso</span>' : pend ? '<span style="color:#7A4A06">Cerrado con saldo</span>' : '<span style="color:#1F6B3A">Cerrado</span>';
      return '<div class="ig-ev" style="' + (pend ? 'border-color:#F2D49B' : '') + '"><div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.5px">' + et + ' · ' + esc(e.anio) + '</div><div style="font-size:16px;font-weight:700;color:#0F2748">' + esc(e.titulo) + '</div>' +
        '<div style="font-size:13px;color:#5B6B82">Entregadas ' + f(e.entregadas) + ' de ' + f(e.armadas) + ' · pérdida ' + pc(N(e.danado) + N(e.merma), e.recibido) + ' · saldo ' + f(e.saldo) + '</div>' +
        '<button type="button" class="btn btn-gray btn-sm ig-ver" data-id="' + e.id + '" style="align-self:flex-start;margin-top:4px">' + (ab ? 'Ver reporte actual' : 'Ver reporte final') + '</button></div>';
    }).join('') + '</div>';
    h += '<div class="ig-card"><h3>Comparativo entre eventos de ' + esc(R.anio) + '</h3><div class="ig-tw"><table class="ig-t" style="min-width:760px"><thead><tr><th style="width:28%">Evento</th><th style="width:12%">Estado</th><th class="ig-n" style="width:12%">Armadas</th><th class="ig-n" style="width:12%">Entregadas</th><th class="ig-n" style="width:12%">Pérdida</th><th class="ig-n" style="width:12%">Donaciones</th><th class="ig-n" style="width:12%">Días de entrega</th></tr></thead><tbody>' +
      E.map(function (e) { return '<tr><td><b>' + esc(e.titulo) + '</b></td><td>' + esc(e.estado === 'ABIERTO' ? 'En curso' : 'Cerrado') + '</td><td class="ig-n">' + f(e.armadas) + '</td><td class="ig-n">' + f(e.entregadas) + '</td><td class="ig-n">' + pc(N(e.danado) + N(e.merma), e.recibido) + '</td><td class="ig-n">' + f(e.donaciones) + '</td><td class="ig-n">' + f(e.dias_entrega) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    return h;
  }

  /* ───────── pantalla ───────── */
  async function cargar(anio, id) {
    var I = window._invEv; if (!I) return;
    var n = ++G.pedido; G.cargando = true; G.error = ''; pintar();
    var j = await I.api('gerencia', { anio: anio == null ? '' : anio, evento_id: id == null ? '' : id });
    if (n !== G.pedido) return;   /* llegó otra consulta después */
    G.cargando = false;
    if (!j || !j.success) { G.error = (j && j.error) || 'No se pudo cargar el reporte.'; G.restringido = !!(j && j.restringido); }
    else { G.datos = j; G.anio = j.anio; G.id = j.evento ? j.evento.id : null; G.sede = j.sede; G.restringido = false; }
    pintar();
  }
  function pintar() {
    var c = $('tab-ev-gerencia'), I = window._invEv; if (!c || !I) return;
    css();
    var S = I.S;
    if (!S.est || S.est.elegirSede) { c.innerHTML = '<div class="card"><div class="empty">⏳ Cargando...</div></div>'; return; }
    if (!I.puede('gerencia') || G.restringido) {
      c.innerHTML = '<div class="card" style="text-align:center;padding:36px 20px"><div style="font-size:40px">🔒</div><div style="font-size:17px;font-weight:800;color:#0a2463;margin-top:8px">Reporte para gerencia restringido</div><div style="color:#475569;margin-top:8px;font-size:14px;line-height:1.5">Esta parte es solo para las personas autorizadas.<br>Si necesitas acceso, llama a <b>Joel Timoteo</b> para que te lo habilite.</div></div>';
      return;
    }
    if (G.sede !== S.sede) { G.sede = S.sede; G.datos = null; G.anio = null; G.id = null; G.vista = 'actual'; }   /* nada de otra sede queda en pantalla */
    if (!G.datos && !G.cargando && !G.error) { cargar(null, null); return; }
    var R = G.datos, h = '<div class="ig">';
    h += '<div class="ig-card" style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;justify-content:space-between"><div><div style="font-size:11px;font-weight:600;letter-spacing:.6px;text-transform:uppercase;color:#5B6B82">Inventario de canastas · Reporte para gerencia</div>' +
      '<div style="font-size:22px;font-weight:700;color:#0F2748;margin-top:2px">' + esc(R && R.evento ? R.evento.titulo + ' ' + R.evento.anio : 'Reporte para gerencia') + '</div><div style="font-size:13px;color:#5B6B82">Sede ' + esc((R && R.sede_nombre) || '') + '</div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end">' +
      '<label class="lbl" style="display:flex;flex-direction:column;gap:4px;margin:0">Año<select id="igAnio" style="min-width:100px">' + ((R && R.anios) || []).map(function (a) { return '<option value="' + a + '"' + (R && a === R.anio ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></label>' +
      '<label class="lbl" style="display:flex;flex-direction:column;gap:4px;margin:0">Evento<select id="igEv" style="min-width:240px;max-width:100%">' + ((R && R.eventos) || []).map(function (e) { return '<option value="' + e.id + '"' + (e.id === G.id ? ' selected' : '') + '>' + esc(e.titulo + ' ' + e.anio) + (e.estado === 'ABIERTO' ? ' · en curso' : ' · cerrado') + '</option>'; }).join('') + '</select></label>' +
      '<button type="button" class="btn btn-primary btn-sm" id="igPdf"' + (R && R.evento ? '' : ' disabled') + '>📄 PDF para gerencia</button><button type="button" class="btn btn-gray btn-sm" id="igXls"' + (R && R.evento ? '' : ' disabled') + '>📥 Excel</button></div></div>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><button type="button" class="ig-btn-tab' + (G.vista === 'actual' ? ' on' : '') + '" id="igVA">Reporte del evento' + (R && R.evento ? (R.evento.estado === 'ABIERTO' ? ' (actual)' : ' (final)') : '') + '</button><button type="button" class="ig-btn-tab' + (G.vista === 'anteriores' ? ' on' : '') + '" id="igVB">Reportes anteriores y comparativo</button></div>';
    if (G.error) h += '<div class="alert alert-err">' + esc(G.error) + ' <button type="button" class="btn btn-gray btn-sm" id="igRe">Reintentar</button></div>';
    if (G.cargando) h += '<div class="ig-card"><div class="empty">⏳ Preparando el reporte...</div></div>';
    else if (R && G.vista === 'anteriores') h += anterioresHtml(R);
    else if (R && R.evento) h += '<div id="igRep">' + reporteHtml(R, R.evento) + '</div>';
    else if (R) h += '<div class="ig-card"><div class="ig-sub" style="margin:0">No hay eventos en la sede ' + esc(R.sede_nombre) + ' para mostrar.</div></div>';
    c.innerHTML = h + '</div>';
    var on = function (id, ev, fn) { var el = $(id); if (el) el.addEventListener(ev, fn); };
    on('igAnio', 'change', function () { G.vista = G.vista; cargar(parseInt(this.value, 10), null); });
    on('igEv', 'change', function () { G.vista = 'actual'; cargar(G.anio, parseInt(this.value, 10)); });
    on('igVA', 'click', function () { G.vista = 'actual'; pintar(); });
    on('igVB', 'click', function () { G.vista = 'anteriores'; pintar(); });
    on('igRe', 'click', function () { G.error = ''; cargar(G.anio, G.id); });
    on('igPdf', 'click', pdf);
    on('igXls', 'click', function () { excel(this); });
    Array.prototype.forEach.call(c.querySelectorAll('.ig-ver'), function (b) { b.addEventListener('click', function () { G.vista = 'actual'; cargar(G.anio, parseInt(b.dataset.id, 10)); }); });
  }

  /* PDF: ventana de impresión con el mismo reporte (gráficos incluidos) → "Guardar como PDF" */
  function pdf() {
    var R = G.datos; if (!R || !R.evento) return;
    var w = window.open('', '_blank');
    if (!w) { rlAvisar('El navegador bloqueó la ventana del PDF. Permite las ventanas emergentes para este sitio e intenta de nuevo.'); return; }
    var e = R.evento, titulo = 'Reporte ' + e.titulo + ' ' + e.anio + ' - Sede ' + (R.sede_nombre || '');
    var estilo = ($('invGerCss') || {}).textContent || '';
    w.document.open();
    w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>' + esc(titulo) + '</title><style>' + estilo +
      'body{margin:0;background:#fff;font-family:Inter,"Segoe UI",Arial,sans-serif}.ig{padding:18px 22px}.ig .ig-card,.ig .ig-kpi{break-inside:avoid}.ig .ig-tw{overflow:visible}.ig table.ig-t{min-width:0!important}.ig-enc{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #0F2748;padding-bottom:8px;margin-bottom:14px}' +
      '@page{size:A4;margin:12mm}@media print{.ig{padding:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><div class="ig"><div class="ig-enc"><div><div style="font-size:11px;font-weight:600;letter-spacing:.6px;text-transform:uppercase;color:#5B6B82">Unifrutti · Relaciones Laborales · Inventario de canastas</div>' +
      '<div style="font-size:22px;font-weight:700;color:#0F2748">' + esc(e.titulo + ' ' + e.anio) + '</div><div style="font-size:13px;color:#5B6B82">Sede ' + esc(R.sede_nombre || '') + ' · Reporte para gerencia</div></div><div style="font-size:12px;color:#5B6B82;text-align:right">' + esc(fechaHora(R.generado)) + '<br><b>Confidencial</b></div></div>' +
      reporteHtml(R, e) + '</div><script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script></body></html>');
    w.document.close();
  }
  /* Excel: una hoja por parte del reporte */
  function cargarXlsx() {
    return new Promise(function (ok, mal) {
      if (window.XLSX) return ok(window.XLSX);
      var s = document.createElement('script'); s.src = '/sistema-rl-verfrut/frontend/lib/xlsx.full.min.js';
      s.onload = function () { window.XLSX ? ok(window.XLSX) : mal(new Error('sin XLSX')); }; s.onerror = function () { mal(new Error('no cargó')); };
      document.head.appendChild(s);
    });
  }
  async function excel(btn) {
    var R = G.datos; if (!R || !R.evento) return;
    var e = R.evento, K = calc(e), t0 = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Preparando...'; }
    try {
      var X = await cargarXlsx(), wb = X.utils.book_new();
      var hojas = [
        ['Resumen', [['Reporte para gerencia', e.titulo + ' ' + e.anio], ['Sede', R.sede_nombre || ''], ['Estado', e.estado === 'ABIERTO' ? 'En curso (parcial)' : 'Cerrado (final)'], ['Generado', fechaHora(R.generado) + ' por ' + (R.usuario_nombre || R.usuario)], [],
          ['Indicador', 'Valor'], ['Armadas', N(e.armadas)], ['Previstas', N(e.previstas)], ['Entregadas', N(e.entregadas)], ['Por lista', N(e.lista)], ['Por tickets', N(e.tickets)], ['Donaciones', N(e.donaciones)], ['Donaciones con autorización', N(e.donaciones_autorizadas)],
          ['Justificadas', N(e.cierres)], ['Saldo', N(e.saldo)], ['Avance de entrega', pc(e.entregadas, e.armadas)], ['Recepción vs pedido', pc(e.recibido_pedido, e.pedido)], ['Recibido (unidades)', N(e.recibido)], ['Dañado', N(e.danado)], ['Merma', N(e.merma)], ['Pérdida', pc(K.perdida, e.recibido)], ['Días de entrega', K.D.length], ['Promedio por día', Math.round(K.prom)], [],
          ['Resumen']].concat(resumenTexto(e, K).map(function (t) { return [t]; })).concat([[], ['Confidencial: uso exclusivo de gerencia y personas autorizadas']])],
        ['Por día', [['Fecha', 'Saldo anterior', 'Armadas', 'Por lista', 'Por tickets', 'Donaciones', 'Entregadas', 'Justificadas', 'Saldo']].concat((e.dias || []).map(function (d) { return [dma(d.fecha), N(d.saldo_anterior), N(d.armadas), N(d.lista), N(d.tickets), N(d.donaciones), N(d.entregadas), N(d.cierres), N(d.saldo)]; }))],
        ['Productos', [['Producto', 'Pedido', 'Recibido', 'Dañado', 'Merma', 'Usado en armado', 'Salidas', 'Stock', 'Faltante']].concat((e.productos || []).map(function (p) { return [p.producto, p.pedido == null ? '' : N(p.pedido), N(p.recibido), N(p.danado), N(p.merma), N(p.usado), N(p.salidas), N(p.stock), p.falta == null ? '' : N(p.falta)]; }))],
        ['Responsables', [['Responsable', 'Subresponsable', 'Días', 'Por lista', 'Por tickets', 'Donaciones', 'Entregadas', 'Autorizó']].concat((e.responsables || []).map(function (r) { return [r.responsable, (r.subresponsables || []).join(', '), N(r.dias), N(r.lista), N(r.tickets), N(r.donaciones), N(r.entregadas), (r.autorizan || []).join(', ')]; }))],
        ['Donaciones', [['Fecha', 'Cantidad', 'Recibe', 'Autoriza', 'Sustento']].concat((e.donaciones_lista || []).map(function (d) { return [dma(d.fecha), N(d.cantidad), d.recibe, d.autoriza, d.sustento]; }))],
        ['Justificaciones', [['Fecha', 'Tipo', 'Producto', 'Cantidad', 'En qué se usó', 'Detalle', 'Autoriza']].concat((e.cierres_lista || []).map(function (c) { return [dma(c.fecha), c.tipo, c.producto || '', N(c.cantidad), c.destino || '', c.detalle || '', c.autoriza || '']; }))]
      ];
      hojas.forEach(function (hj) {
        var ws = X.utils.aoa_to_sheet(hj[1]);
        ws['!cols'] = (hj[1][0] || []).map(function (_, i) { var m = 10; hj[1].forEach(function (r) { m = Math.max(m, String(r && r[i] != null ? r[i] : '').length + 2); }); return { wch: Math.min(70, m) }; });
        X.utils.book_append_sheet(wb, ws, hj[0]);
      });
      var nom = ('Reporte gerencia ' + e.titulo + ' ' + e.anio + ' ' + (R.sede_nombre || '')).replace(/[^\p{L}\p{N}\s.-]/gu, '').replace(/\s+/g, ' ').trim();
      X.writeFile(wb, nom + '.xlsx');
    } catch (er) { rlAvisar('No se pudo preparar el Excel. Intenta de nuevo.'); }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = t0; } }
  }
  window._invGerencia = { pintar: pintar, cargar: cargar, G: G, _reporteHtml: reporteHtml };
})();
