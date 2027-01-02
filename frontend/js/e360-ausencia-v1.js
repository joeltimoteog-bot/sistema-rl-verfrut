/* ═══════════════════════════════════════════════════════════════════════════
   e360-ausencia-v1.js — _E360_AUSENCIA_V1 (02-ene-2027) · Evaluación 360° y ausencias
   ---------------------------------------------------------------------------
   Regla (Joel, desde diciembre 2026): quien trabajó menos de la mitad de los días hábiles del mes queda
   "No evaluable por ausencia". La decide el servidor (shared/e360-ausencia.js) con las ausencias ya
   registradas en Usuarios → Ausencia; aquí solo se muestra y jtimoteo decide las excepciones.
   · En el ranking: recuadro del mes elegido con los no evaluables y los que tuvieron ausencias.
   · En el formulario: aviso al elegir a la persona.
   Solo lo ven los evaluadores autorizados. Si la consulta falla, no muestra nada.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._E360_AUSENCIA_V1) return; window._E360_AUSENCIA_V1 = true;
  var EDGE = (window.RL_EDGE_URL || 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api') + '/e360/guardar/';
  var memo = {}, turno = 0;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function titulo(n) { return String(n || '').toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function misma(a, b) { var A = norm(a).split(' ').filter(function (w) { return w.length > 2; }), B = ' ' + norm(b) + ' ', n = 0; A.forEach(function (w) { if (B.indexOf(' ' + w + ' ') >= 0) n++; }); return n >= 2; }
  async function pedir(accion, cuerpo) {
    var t = ''; try { t = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    if (!t) return null;
    try { var r = await fetch(EDGE + accion, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(cuerpo) }); return r.ok ? await r.json() : null; }
    catch (e) { return null; }
  }
  function leer(per) {
    if (!/^\d{4}-\d{2}$/.test(per)) return Promise.resolve(null);
    var m = memo[per];
    if (m && Date.now() - m.t < 60000) return m.p;
    var p = pedir('e360Ausencias', { periodo: per }).then(function (d) { if (!d || !d.success || !Array.isArray(d.personas)) { delete memo[per]; return null; } return d; });
    memo[per] = { t: Date.now(), p: p };
    return p;
  }
  function boton(op, x, per, txt) { return '<button type="button" class="btn-blue" style="font-size:12px;padding:5px 10px" data-e360aus="' + op + '" data-u="' + esc(x.usuario) + '" data-n="' + esc(x.nombre) + '" data-p="' + esc(per) + '">' + txt + '</button>'; }
  function estado(x) {
    if (x.manual) return '<b style="color:#475569">No evaluable</b> · ' + esc(x.nota) + (x.detalle ? ' · ' + esc(x.texto) : '');
    if (x.no_evaluable) return '<b style="color:#475569">No evaluable por ausencia</b> · ' + esc(x.texto);
    if (x.autorizado) return '<b style="color:#1d4ed8">Se evalúa por excepción</b> · ' + esc(x.nota) + ' · ' + esc(x.texto);
    return '<b style="color:#15803d">Se evalúa</b> · ' + esc(x.texto) + ' La nota debe considerar solo los días trabajados.';
  }
  function acciones(x, per, editable) {
    if (!editable) return '';
    if (x.manual || x.autorizado) return boton('QUITAR', x, per, 'Quitar la decisión');
    return x.no_evaluable ? boton('EVALUAR', x, per, 'Evaluar de todos modos') : boton('NO_EVALUABLE', x, per, 'Marcar no evaluable');
  }

  async function recuadro() {
    var per = ($('filtMesRank') || {}).value || '', yo = ++turno, d = await leer(per);
    if (yo !== turno) return;
    var c = $('e360AusCaja'), res = $('resumenGerencial');
    if (!d || !d.personas.length || !res) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('div'); c.id = 'e360AusCaja'; c.className = 'card'; c.style.cssText = 'margin-bottom:16px;padding:14px 16px'; res.parentNode.insertBefore(c, res.nextSibling); }
    var L = d.personas.slice().sort(function (a, b) { return (b.no_evaluable ? 1 : 0) - (a.no_evaluable ? 1 : 0); }), n = L.filter(function (x) { return x.no_evaluable; }).length;
    c.innerHTML = '<div style="font-weight:800;color:#0b1e45;margin-bottom:6px">🏖️ Ausencias del mes · ' + n + ' no evaluable(s)</div>'
      + L.map(function (x) { return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-top:1px solid #e2e8f0;padding:8px 0;font-size:13px"><div style="flex:1;min-width:220px"><b>' + esc(titulo(x.nombre)) + '</b><br>' + estado(x) + '</div>' + acciones(x, per, d.editable) + '</div>'; }).join('');
  }

  async function aviso() {
    var s = $('eval_supervisor'), f = $('eval_fecha'); if (!s || !f) return;
    var per = String(f.value || '').slice(0, 7), quien = s.value, d = quien ? await leer(per) : null;
    if (s.value !== quien || String(f.value || '').slice(0, 7) !== per) return;
    var x = d && d.personas.filter(function (p) { return misma(quien, p.nombre); })[0], a = $('e360AusAviso');
    if (!x) { if (a) a.remove(); return; }
    if (!a) { a = document.createElement('div'); a.id = 'e360AusAviso'; var g = document.querySelector('#panelFormulario .form-grid'); g.parentNode.insertBefore(a, g.nextSibling); }
    a.style.cssText = 'margin:12px 0;padding:12px 14px;border-radius:12px;font-size:13.5px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;' + (x.no_evaluable ? 'background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d' : 'background:#fffbeb;border:1px solid #fde68a;color:#713f12');
    a.innerHTML = '<div style="flex:1;min-width:220px">🏖️ ' + estado(x) + (x.no_evaluable ? '<br><b>Esta evaluación no se guardará.</b>' : '') + '</div>' + acciones(x, per, d.editable);
  }

  async function decidir(b) {
    var op = b.getAttribute('data-e360aus'), nom = titulo(b.getAttribute('data-n')), per = b.getAttribute('data-p'), motivo = '';
    if (op === 'QUITAR') { if (!await window.appConfirm('¿Quitar la decisión registrada para ' + nom + '? Volverá a aplicarse la regla automática.')) return; }
    else {
      motivo = await pedirMotivo(op === 'EVALUAR' ? 'Evaluar de todos modos a ' + nom : 'Marcar no evaluable a ' + nom, op === 'EVALUAR' ? 'Podrás guardar su evaluación del mes y contará en el ranking.' : 'Si ya tiene evaluación, se conserva pero deja de contar en el ranking, los promedios y el KPI.');
      if (motivo === null) return;
    }
    b.disabled = true;
    var r = await pedir('e360AusenciaMarcar', { op: op, usuario: b.getAttribute('data-u'), periodo: per, motivo: motivo });
    b.disabled = false;
    if (!r || !r.success) { window.mostrarToast('❌ ' + ((r && r.error) || 'No se pudo guardar la decisión'), 'error'); return; }
    window.mostrarToast('✅ Decisión guardada');
    memo = {};
    aviso();
    if (typeof window.cargarEvaluacionesAPI === 'function') await window.cargarEvaluacionesAPI(); else recuadro();
  }
  function pedirMotivo(tit, sub) {
    return new Promise(function (ok) {
      var v = document.createElement('div'); v.id = 'e360AusMotivo'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
      v.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px';
      v.innerHTML = '<div style="background:#fff;color:#0f172a;border-radius:16px;max-width:460px;width:100%;padding:20px"><div style="font-weight:800;font-size:17px">' + esc(tit) + '</div><div style="font-size:13px;color:#475569;margin:6px 0 12px">' + esc(sub) + '</div>'
        + '<label for="e360AusTxt" style="font-weight:700;font-size:13px">Motivo (obligatorio)</label><textarea id="e360AusTxt" rows="3" maxlength="250" style="width:100%;box-sizing:border-box;margin-top:4px;border:1px solid #cbd5e1;border-radius:10px;padding:8px;font:inherit"></textarea><div id="e360AusErr" style="color:#b91c1c;font-size:12.5px;min-height:18px"></div>'
        + '<div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn-cancel" id="e360AusNo">Cancelar</button><button type="button" class="btn-green" id="e360AusSi">Guardar</button></div></div>';
      document.body.appendChild(v); $('e360AusTxt').focus();
      function fin(x) { v.remove(); ok(x); }
      $('e360AusNo').onclick = function () { fin(null); };
      $('e360AusSi').onclick = function () { var m = $('e360AusTxt').value.trim(); if (m.length < 5) { $('e360AusErr').textContent = 'Escribe el motivo (mínimo 5 caracteres).'; return; } fin(m); };
    });
  }

  function iniciar() {
    document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-e360aus]'); if (b) decidir(b); });
    document.addEventListener('change', function (e) { if (e.target && (e.target.id === 'eval_supervisor' || e.target.id === 'eval_fecha')) aviso(); });
    var rr = window.renderRanking; if (typeof rr === 'function') window.renderRanking = function () { var r = rr.apply(this, arguments); recuadro(); return r; };
    var mf = window.mostrarFormulario; if (typeof mf === 'function') window.mostrarFormulario = function () { var r = mf.apply(this, arguments); aviso(); return r; };
    recuadro();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(iniciar, 300); }); else setTimeout(iniciar, 300);
})();
