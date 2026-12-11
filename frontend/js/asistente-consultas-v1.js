/* ═══════════════════════════════════════════════════════════════════════════
   asistente-consultas-v1.js — _ASISTENTE_CONSULTAS_V1 (10-dic-2026, maqueta aprobada por Joel)
   Asistente de consultas del Dashboard: el usuario escribe una pregunta en palabras simples
   ("evaluaciones ETI de este mes", "capacitaciones de noviembre en Piura", "programaciones vencidas")
   y recibe numeros REALES de Supabase en una plantilla fija. Sin IA, sin costo extra, solo lectura.
   · Solo administracion y usuarios con alcance general: el SERVIDOR lo decide (actividad/asistente);
     a los demas no se les muestra. Entrada: "🔎 Consultas" en el menu lateral del Dashboard.
   · Respeta la sede: si alguien de Piura pregunta por Olmos, responde que no tiene acceso.
   · Evaluaciones ETI, Capacitaciones ETI, Programaciones ETI y (V2, 10-dic) Atenciones, Licencias y Ceses, con 📥 Descargar Excel.
   Apagar en un navegador: localStorage.rl_asistente_consultas = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.RLAsistenteConsultas) return;
  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/actividad/asistente?forceFunctionRegion=sa-east-1';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function apagado() { try { return localStorage.getItem('rl_asistente_consultas') === 'off'; } catch (e) { return false; } }
  function token() { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } }
  function preguntar(q) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify({ q: q }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._st = r.status; return j; }); });
  }
  var SUGERENCIAS = ['Atenciones de hoy', 'Licencias por vencer', 'Ceses de esta semana', 'Evaluaciones ETI de este mes', 'Capacitaciones de este mes', 'Programaciones vencidas'];   /* _ASISTENTE_CONSULTAS_V2 */
  function css() {
    if ($('aqCss')) return;
    var s = document.createElement('style'); s.id = 'aqCss';
    s.textContent =
      '#aqBtn{position:fixed;left:18px;bottom:18px;z-index:9990;background:#0a2463;color:#fff;border:0;border-radius:999px;padding:11px 16px;font:700 14px/1 Barlow,system-ui,sans-serif;box-shadow:0 8px 24px rgba(10,36,99,.3);cursor:pointer;min-height:44px}' +
      '#aqBtn:focus-visible{outline:3px solid #fbbf24;outline-offset:2px}' +
      '#aqPan{position:fixed;top:0;right:0;height:100%;width:min(470px,100vw);z-index:9995;background:#fff;border-left:1px solid #d5dbe6;box-shadow:-18px 0 40px rgba(10,36,99,.14);display:flex;flex-direction:column;font-family:Barlow,system-ui,sans-serif;color:#1e293b}' +
      '#aqPan .hd{padding:16px 20px;background:#0a2463;color:#fff;display:flex;align-items:center;gap:12px}' +
      '#aqPan .hd b{font-size:17px}#aqPan .hd small{display:block;font-size:12.5px;color:#c7d2fe}' +
      '#aqPan .x{margin-left:auto;background:transparent;border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:8px;width:36px;height:36px;font-size:16px;cursor:pointer}' +
      '#aqChat{flex:1;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:12px;background:#f7f8fb}' +
      '#aqChat .yo{align-self:flex-end;max-width:80%;background:#0a2463;color:#fff;border-radius:14px 14px 4px 14px;padding:9px 13px;font-size:14.5px}' +
      '#aqChat .bot{align-self:flex-start;width:92%;background:#fff;border:1px solid #dfe5ef;border-radius:14px 14px 14px 4px;padding:13px;display:flex;flex-direction:column;gap:9px;font-size:13.8px;line-height:1.45}' +
      '#aqChat .tit{font-size:13px;color:#475569;font-weight:600}' +
      '#aqChat .cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}' +
      '#aqChat .card{border-radius:10px;padding:8px 10px}#aqChat .card b{display:block;font-size:21px}#aqChat .card span{font-size:12px;color:#475569}' +
      '#aqChat .azul{background:#eef2ff}#aqChat .azul b{color:#0a2463}#aqChat .verde{background:#ecfdf5}#aqChat .verde b{color:#047857}#aqChat .ambar{background:#fff7ed}#aqChat .ambar b{color:#b45309}' +
      '#aqChat .enl{display:flex;gap:8px;flex-wrap:wrap}#aqChat .enl a{text-decoration:none;border:1px solid #0a2463;color:#0a2463;border-radius:8px;padding:7px 12px;font-size:13px;font-weight:600}' +
      '#aqChat .err{color:#b91c1c}#aqChat .ej{border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:6px 12px;font-size:12.5px;color:#0a2463;cursor:pointer;font-family:inherit}' +
      '#aqPan .pie{padding:12px 16px 14px;border-top:1px solid #e2e8f0;display:flex;flex-direction:column;gap:9px;background:#fff}' +
      '#aqPan .sug{display:flex;gap:6px;flex-wrap:wrap}#aqPan .sug button{border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:6px 11px;font-size:12.5px;color:#0a2463;cursor:pointer;font-family:inherit;min-height:32px}' +
      '#aqPan form{display:flex;gap:8px}#aqQ{flex:1;height:44px;border:1px solid #cbd5e1;border-radius:10px;padding:0 12px;font-size:14px;font-family:inherit;color:#1e293b;background:#fff}' +
      '#aqPan form button{height:44px;padding:0 16px;border:0;border-radius:10px;background:#0a2463;color:#fff;font-weight:700;font-family:inherit;cursor:pointer}' +
      '#aqPan .nota{font-size:11.5px;color:#64748b}' +
      '@media (max-width:640px){#aqBtn{left:12px;bottom:12px}}';
    document.head.appendChild(s);
  }
  function burbuja(cls, html) { var c = $('aqChat'); var d = document.createElement('div'); d.className = cls; d.innerHTML = html; c.appendChild(d); c.scrollTop = c.scrollHeight; return d; }
  function pintarRespuesta(j) {
    if (!j || j.success !== true) return burbuja('bot', '<div class="err">' + esc((j && j.error) || 'No se pudo consultar. Intenta de nuevo.') + '</div>');
    var h = '<div class="tit">' + esc(j.titulo || '') + '</div>';
    if (j.tarjetas && j.tarjetas.length) h += '<div class="cards">' + j.tarjetas.map(function (t) { return '<div class="card ' + esc(t.c || 'azul') + '"><b>' + esc(t.n) + '</b><span>' + esc(t.t) + '</span></div>'; }).join('') + '</div>';
    if (j.texto) h += '<div>' + esc(j.texto) + '</div>';
    (j.lineas || []).forEach(function (l) { h += '<div>' + esc(l) + '</div>'; });
    if (j.ejemplos && j.ejemplos.length) h += '<div class="enl">' + j.ejemplos.map(function (e) { return '<button type="button" class="ej" data-q="' + esc(e) + '">' + esc(e) + '</button>'; }).join('') + '</div>';
    var conExcel = !!(j.tarjetas && j.tarjetas.length);
    if ((j.enlaces && j.enlaces.length) || conExcel) h += '<div class="enl">' + (j.enlaces || []).map(function (e) { return '<a href="' + esc(e.u) + '" target="_blank" rel="noopener">' + esc(e.t) + '</a>'; }).join('') +
      (conExcel ? '<button type="button" class="ej aq-xls" style="border-radius:8px;font-weight:600">📥 Descargar Excel</button>' : '') + '</div>';
    var b = burbuja('bot', h);
    var bx = b.querySelector('.aq-xls'); if (bx) bx.onclick = function () { excel(j); };
    Array.prototype.forEach.call(b.querySelectorAll('[data-q]'), function (x) { x.onclick = function () { enviar(x.getAttribute('data-q')); }; });
    return b;
  }
  /* _ASISTENTE_CONSULTAS_V2: Excel (CSV que abre Excel) con el resumen y el desglose. Solo conteos: sin DNI ni nombres de trabajadores. */
  function excel(j) {
    var c = function (x) { var t = String(x == null ? '' : x); return /[";\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    var L = [[j.titulo || 'Consulta'], ['Generado', new Date().toLocaleString('es-PE')], []];
    (j.tarjetas || []).forEach(function (t) { L.push([t.t, t.n]); });
    (j.lineas || []).forEach(function (l) { L.push([l]); });
    if (j.detalle && j.detalle.filas) { L.push([]); L.push([j.detalle.titulo || 'Detalle']); L.push(j.detalle.columnas || []); j.detalle.filas.forEach(function (f) { L.push(f); }); }
    var txt = '\ufeff' + L.map(function (r) { return r.map(c).join(';'); }).join('\r\n');
    var nom = String(j.titulo || 'consulta').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 80) + '.csv';
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
    a.href = u; a.download = nom; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 800);
  }
  var ocupado = false;
  function enviar(q) {
    q = String(q || '').trim(); if (!q || ocupado) return;
    ocupado = true; burbuja('yo', esc(q)); var w = burbuja('bot', '<div class="tit">⏳ Consultando…</div>');
    preguntar(q).then(function (j) { w.remove(); pintarRespuesta(j); }, function () { w.remove(); pintarRespuesta({ success: false, error: 'Sin conexión con el servidor. Intenta de nuevo.' }); })
      .then(function () { ocupado = false; });
  }
  function abrir() {
    css();
    var p = $('aqPan');
    if (p) { p.style.display = 'flex'; $('aqQ').focus(); return; }
    p = document.createElement('aside'); p.id = 'aqPan'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Asistente de consultas');
    p.innerHTML = '<div class="hd"><span style="font-size:26px" aria-hidden="true">🔎</span><div><b>Asistente de consultas</b><small>Solo administración y alcance general · datos de Supabase</small></div><button class="x" id="aqX" type="button" aria-label="Cerrar">✕</button></div>' +
      '<div id="aqChat" aria-live="polite"></div>' +
      '<div class="pie"><div class="sug">' + SUGERENCIAS.map(function (s) { return '<button type="button" data-s="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>' +
      '<form id="aqF"><label for="aqQ" style="position:absolute;left:-9999px">Tu consulta</label><input id="aqQ" autocomplete="off" maxlength="300" placeholder="Escribe tu consulta… (ej.: evaluaciones de noviembre en Olmos)"><button type="submit">Consultar</button></form>' +
      '<div class="nota">Responde con datos reales y plantillas fijas: no inventa ni opina. Sin costo extra.</div></div>';
    document.body.appendChild(p);
    $('aqX').onclick = function () { p.style.display = 'none'; var bt = $('aqBtn') || $('navConsultas'); if (bt) bt.focus(); };
    $('aqF').onsubmit = function (e) { e.preventDefault(); var v = $('aqQ').value; $('aqQ').value = ''; enviar(v); };
    Array.prototype.forEach.call(p.querySelectorAll('[data-s]'), function (b) { b.onclick = function () { enviar(b.getAttribute('data-s')); }; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && p.style.display !== 'none') { p.style.display = 'none'; } });
    pintarRespuesta(ayudaInicial || { success: true, titulo: 'Hola 👋', texto: 'Pregúntame por Atenciones, Licencias, Ceses, Evaluaciones ETI, Capacitaciones ETI o Programaciones ETI.' });
    $('aqQ').focus();
  }
  var ayudaInicial = null;
  function boton() {
    css();
    if ($('aqBtn') || $('navConsultas')) return;
    /* en el menu lateral del Dashboard (junto a Actividad de Usuarios); si no hay menu, boton flotante */
    var ref = $('navActividad') || $('navKpis');
    if (ref && ref.parentNode) {
      var n = document.createElement('button'); n.className = 'ni'; n.id = 'navConsultas'; n.type = 'button'; n.title = 'Asistente de consultas (datos reales)';
      n.innerHTML = '<span class="ic">🔎</span>Consultas'; n.onclick = abrir; ref.parentNode.insertBefore(n, ref.nextSibling); return;
    }
    var b = document.createElement('button'); b.id = 'aqBtn'; b.type = 'button'; b.textContent = '🔎 Consultas'; b.title = 'Asistente de consultas (datos reales)';
    b.onclick = abrir; document.body.appendChild(b);
  }
  function iniciar() {
    if (apagado() || !token()) return;
    /* el servidor decide si este usuario puede usarlo: con 403 no se muestra nada */
    var memo = null; try { memo = sessionStorage.getItem('rl_aq_ok'); } catch (e) {}
    if (memo === 'no') return;
    preguntar('').then(function (j) {
      if (j && j.success === true) { ayudaInicial = j; try { sessionStorage.setItem('rl_aq_ok', 'si'); } catch (e) {} boton(); }
      else if (j && j._st === 403) { try { sessionStorage.setItem('rl_aq_ok', 'no'); } catch (e) {} }
    }, function () {});
  }
  window.RLAsistenteConsultas = { abrir: abrir, enviar: enviar, iniciar: iniciar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(iniciar, 1500); });
  else setTimeout(iniciar, 1500);
})();
