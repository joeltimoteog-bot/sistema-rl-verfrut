/* ════════════════════════════════════════════════════════════════════════════
   _HORAS_CESADOS_V1 (18-dic-2026) — Acumulacion de Horas: 👤 Personal cesado
   Decision de Joel: el padron SUGIERE (no figura o su fecha de termino ya paso) y un administrador de Horas CONFIRMA
   con fecha y motivo, o descarta ("no es cesado"). El confirmado sale del Resumen General y de los listados, no se le
   registran horas nuevas, y se ve aqui con su historial y saldo final. Reactivar lo devuelve a las listas.
   Solo administradores de Horas (el servidor lo valida). Si el servidor no tiene el control activo, el boton no aparece.
   ════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.horasCes) return;
  var BASE = 'https://rl-fn-verfrut.azurewebsites.net/api/';
  var st = { datos: null };
  var FIJOS = ['jtimoteo', 'mportocarrero', 'jfernandez', 'lcovenas'];   /* solo ellos ven Personal cesado (decision de Joel 18-dic) */
  function esFijo() { try { return FIJOS.indexOf(String((typeof USER !== 'undefined' && USER && USER.usuario) || '').toLowerCase().trim()) >= 0; } catch (e) { return false; } }
  function tk() { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dmy(s) { return s ? String(s).slice(8, 10) + '/' + String(s).slice(5, 7) + '/' + String(s).slice(0, 4) : ''; }
  function hoy() { return new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10); }
  function n2(x) { return Number(x || 0).toFixed(2); }
  function aviso(m) { if (typeof appAlert === 'function') return appAlert(m); alert(m); }
  async function llamar(ruta, accion, cuerpo) {
    var b = Object.assign({}, cuerpo || {}, { usuario: (typeof USER !== 'undefined' && USER) ? USER.usuario : '' });
    if (ruta === 'horas/guardar/') b.client_id = 'hc-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    var r = await fetch(BASE + ruta + accion, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk() }, body: JSON.stringify(b) });
    var j = await r.json().catch(function () { return null; });
    if (r.status === 401) return { success: false, error: 'Tu sesión venció. Vuelve a ingresar al sistema.' };
    return j || { success: false, error: 'Sin respuesta del servidor. Intenta de nuevo.' };
  }

  /* ── boton en el Resumen General (no a los usuarios basicos; el servidor igual lo valida) ── */
  function boton() {
    if (q('hcBtn')) return;
    if (typeof ES_BASICO !== 'undefined' && ES_BASICO) return;
    if (!esFijo()) return;
    var cont = document.querySelector('#tab-general .card > div > div[style*="gap:8px"]');
    if (!cont) return;
    var b = document.createElement('button'); b.id = 'hcBtn'; b.className = 'btn btn-sm'; b.style.cssText = 'background:#334155;color:#fff';
    b.textContent = '👤 Personal cesado'; b.onclick = abrir; cont.insertBefore(b, cont.firstChild);
  }
  function q(id) { return document.getElementById(id); }
  /* nota bajo el Resumen General con cuantos cesados se apartaron */
  function nota(d) {
    boton();
    var n = d && d.cesadosApartados, el = q('hcNota');
    if (!el) { var t = document.querySelector('#tab-general .tbl-wrap'); if (!t) return; el = document.createElement('div'); el.id = 'hcNota'; el.style.cssText = 'font-size:12px;color:#475569;margin:8px 0 0'; t.parentNode.insertBefore(el, t.nextSibling); }
    el.innerHTML = n ? '👤 ' + n + ' trabajador(es) cesado(s) apartado(s) de este resumen' + (!esFijo() ? '.' : ': míralos con <b>👤 Personal cesado</b>.') : '';
  }
  /* aviso en el saldo / resumen individual de un cesado */
  function banner(d) {
    if (!d || !d.cesado) return '';
    return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-left:4px solid #334155;border-radius:10px;padding:10px 14px;margin:0 0 10px;font-size:13px;color:#1e293b">👤 <b>Trabajador CESADO</b>' +
      (d.cesado.fecha ? ' desde el ' + dmy(d.cesado.fecha) : '') + (d.cesado.motivo ? ' · ' + esc(d.cesado.motivo.toLowerCase()) : '') +
      '. No se le pueden registrar horas nuevas. Este es su historial y su saldo final.</div>';
  }

  /* ── ventana de Personal cesado ── */
  function ov() {
    var o = q('hcOv');
    if (!o) { o = document.createElement('div'); o.id = 'hcOv'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.5);display:flex;align-items:flex-start;justify-content:center;z-index:3000;padding:20px;overflow:auto'; document.body.appendChild(o); }
    o.style.display = 'flex'; return o;
  }
  async function abrir() {
    var o = ov();
    o.innerHTML = caja('<div style="color:#64748b">⏳ Cargando personal cesado…</div>');
    var d = await llamar('mod/horas/', 'horasCesados', {});
    if (!d || !d.success) { o.innerHTML = caja('<div style="color:#b91c1c">❌ ' + esc((d && d.error) || 'No se pudo cargar') + '</div>'); if (d && d.sinPermiso) { var b = q('hcBtn'); if (b) b.remove(); } return; }
    st.datos = d; pintar();
  }
  function caja(inner) {
    return '<div style="background:#fff;border-radius:14px;max-width:1100px;width:100%;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,.3)">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><div style="font-size:18px;font-weight:800;color:#0a2463">👤 Personal cesado · Acumulación de Horas</div>' +
      '<button type="button" onclick="horasCes.cerrar()" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:6px 12px;cursor:pointer">Cerrar</button></div>' + inner + '</div>';
  }
  var TH = 'padding:7px 8px;text-align:left;background:#f1f5f9;color:#334155;font-size:11.5px;text-transform:uppercase;white-space:nowrap';
  var TD = 'padding:7px 8px;border-top:1px solid #e2e8f0;font-size:13px;vertical-align:top';
  function pintar() {
    var d = st.datos, h = '';
    h += '<div style="font-size:12.5px;color:#475569;margin-bottom:12px">El padrón sugiere a quien <b>no figura</b> o tiene <b>fecha de término pasada</b>' + (d.padronAl ? ' (padrón cargado el ' + dmy(d.padronAl) + ')' : '') +
      '. Revisa y <b>confirma</b> con la fecha y el motivo, o marca <b>No es cesado</b>. Al confirmar, sale del Resumen General y no se le pueden registrar horas nuevas.</div>';
    if (d.sinPadron) h += '<div style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:12.5px">⚠️ No se pudo leer el padrón: hoy no hay sugerencias.</div>';
    h += '<div style="font-weight:800;color:#b45309;margin:6px 0">🔎 Posibles cesados según el padrón (' + d.sugeridos.length + ')</div>';
    h += d.sugeridos.length ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr>' + ['Nombre', 'DNI', 'Empresa', 'Por qué', 'Último registro', 'Saldo', ''].map(function (x) { return '<th style="' + TH + '">' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      d.sugeridos.map(function (p) {
        return '<tr><td style="' + TD + '"><b>' + esc(p.nombre) + '</b></td><td style="' + TD + '">' + esc(p.dni) + '</td><td style="' + TD + '">' + esc(p.empresa) + '</td><td style="' + TD + '">' +
          (p.razon === 'TERMINO' ? 'Fecha de término ' + dmy(p.fechaTermino) : 'No figura en el padrón') + '</td><td style="' + TD + '">' + dmy(p.ultimo) + '</td><td style="' + TD + '"><b>' + n2(p.saldo) + '</b> h</td>' +
          '<td style="' + TD + ';white-space:nowrap"><button type="button" onclick="horasCes.form(\'' + esc(p.dni) + '\')" style="border:0;background:#334155;color:#fff;border-radius:8px;padding:5px 10px;cursor:pointer;margin-right:4px">Confirmar cese</button>' +
          '<button type="button" onclick="horasCes.descartar(\'' + esc(p.dni) + '\')" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 10px;cursor:pointer">No es cesado</button></td></tr>' +
          '<tr id="hcF-' + esc(p.dni) + '" style="display:none"><td colspan="7" style="' + TD + ';background:#f8fafc"></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div style="color:#94a3b8;font-size:13px;margin-bottom:8px">Sin sugerencias pendientes.</div>';
    h += '<div style="font-weight:800;color:#334155;margin:16px 0 6px">✅ Cesados confirmados (' + d.confirmados.length + ')</div>';
    h += d.confirmados.length ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr>' + ['Nombre', 'DNI', 'Empresa', 'Cese', 'Motivo', 'Acum.', 'Permiso', 'Saldo final', 'Confirmó', ''].map(function (x) { return '<th style="' + TH + '">' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      d.confirmados.map(function (p) {
        return '<tr><td style="' + TD + '"><b>' + esc(p.nombre) + '</b></td><td style="' + TD + '">' + esc(p.dni) + '</td><td style="' + TD + '">' + esc(p.empresa) + '</td><td style="' + TD + '">' + dmy(p.fechaCese) + '</td><td style="' + TD + '">' + esc(p.motivo) + '</td>' +
          '<td style="' + TD + '">' + n2(p.acum) + '</td><td style="' + TD + '">' + n2(p.permTotal) + '</td><td style="' + TD + '"><b>' + n2(p.saldo) + '</b> h</td><td style="' + TD + '">' + esc(p.por) + '</td>' +
          '<td style="' + TD + ';white-space:nowrap"><button type="button" onclick="horasCes.verDetalle(\'' + esc(p.dni) + '\')" style="border:1px solid #bfdbfe;background:#eff6ff;color:#1d4ed8;border-radius:8px;padding:5px 10px;cursor:pointer;margin-right:4px">Ver detalle</button>' +
          '<button type="button" onclick="horasCes.reactivar(\'' + esc(p.dni) + '\')" style="border:1px solid #bbf7d0;background:#f0fdf4;color:#166534;border-radius:8px;padding:5px 10px;cursor:pointer">Reactivar</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div style="color:#94a3b8;font-size:13px">Aún no hay cesados confirmados.</div>';
    ov().innerHTML = caja(h);
  }
  function buscar(dni) { var d = st.datos; return d && (d.sugeridos.concat(d.confirmados)).find(function (x) { return x.dni === dni; }); }
  function form(dni) {
    var p = buscar(dni), tr = q('hcF-' + dni); if (!p || !tr) return;
    var f = p.fechaTermino && p.fechaTermino <= hoy() ? p.fechaTermino : hoy();
    tr.style.display = '';
    tr.firstChild.innerHTML = '<div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap">' +
      '<div><label style="font-size:12px;font-weight:700;display:block">Fecha de cese *</label><input type="date" id="hcFe-' + dni + '" value="' + f + '" max="' + hoy() + '" style="padding:6px;border:1px solid #cbd5e1;border-radius:8px"></div>' +
      '<div><label style="font-size:12px;font-weight:700;display:block">Motivo *</label><select id="hcMo-' + dni + '" style="padding:6px;border:1px solid #cbd5e1;border-radius:8px">' + (st.datos.motivos || []).map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('') + '</select></div>' +
      '<button type="button" onclick="horasCes.confirmar(\'' + dni + '\')" id="hcOk-' + dni + '" style="border:0;background:#334155;color:#fff;border-radius:8px;padding:7px 12px;cursor:pointer;font-weight:700">✅ Confirmar cese de ' + esc(p.nombre) + '</button></div>';
  }
  async function guardar(accion, cuerpo, okMsg) {
    var d = await llamar('horas/guardar/', accion, cuerpo);
    if (!d || !d.success) { await aviso('❌ ' + ((d && d.error) || 'No se pudo guardar')); return false; }
    if (okMsg && typeof toast === 'function') try { toast(okMsg); } catch (e) {}
    await abrir();
    try { if (typeof cargarResumenGeneral === 'function') cargarResumenGeneral(); } catch (e) {}
    return true;
  }
  async function confirmar(dni) {
    var p = buscar(dni); if (!p) return;
    var b = q('hcOk-' + dni); if (b) { b.disabled = true; b.textContent = 'Guardando…'; }
    var ok = await guardar('horasCesadoMarcar', { dni: dni, nombre: p.nombre, empresa: p.empresa, fecha: q('hcFe-' + dni).value, motivo: q('hcMo-' + dni).value }, '👤 ' + p.nombre + ' quedó como cesado');
    if (!ok && b) { b.disabled = false; b.textContent = '✅ Confirmar cese'; }
  }
  async function descartar(dni) {
    var p = buscar(dni); if (!p) return;
    var si = typeof appConfirm === 'function' ? await appConfirm('¿' + p.nombre + ' NO es cesado?\nDejará de aparecer como sugerencia y sigue en las listas.') : confirm(p.nombre + ': ¿no es cesado?');
    if (si) await guardar('horasCesadoMarcar', { dni: dni, nombre: p.nombre, empresa: p.empresa, descartar: true, motivo: 'NO ES CESADO' }, 'Listo: ' + p.nombre + ' sigue en las listas');
  }
  async function reactivar(dni) {
    var p = buscar(dni); if (!p) return;
    var si = typeof appConfirm === 'function' ? await appConfirm('¿Reactivar a ' + p.nombre + '?\nVuelve al Resumen General y se le pueden registrar horas de nuevo.') : confirm('¿Reactivar a ' + p.nombre + '?');
    if (si) await guardar('horasCesadoQuitar', { dni: dni, motivo: 'REACTIVADO' }, '✅ ' + p.nombre + ' reactivado');
  }
  function verDetalle(dni) {
    cerrar();
    try {
      var btn = document.querySelector('.tab-btn[data-tab="individual"]'); if (btn) btn.click();
      var i = q('indDni'); if (i) { i.value = dni; if (typeof cargarResumenIndividual === 'function') cargarResumenIndividual(); }
    } catch (e) {}
  }
  function cerrar() { var o = q('hcOv'); if (o) o.style.display = 'none'; }
  document.addEventListener('DOMContentLoaded', function () { setTimeout(boton, 800); });
  window.horasCes = { nota: nota, banner: banner, abrir: abrir, form: form, confirmar: confirmar, descartar: descartar, reactivar: reactivar, verDetalle: verDetalle, cerrar: cerrar, _st: st };
})();
