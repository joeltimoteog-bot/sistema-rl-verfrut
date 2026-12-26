/* _FERIADOS_SECTOR_V1 (09-dic-2026) — panel "Canjes por sede y sector" dentro de 📅 Feriados del Monitor.
   Edita cfg.reglas (el mismo objeto que guarda el boton 💾 del panel) y muestra "¿Quién trabaja?" para un dia.
   El motor de la regla es frontend/js/feriados-sector-v1.js (window.RLFeriados). Solo pantalla: no guarda por su cuenta. */
(function () {
  'use strict';
  if (window.RLFeriadosPanel) return;
  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/actividad/sectoresCalendario?forceFunctionRegion=sa-east-1';
  var F = function () { return window.RLFeriados; };
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(i) { try { return new Date(i + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }); } catch (e) { return i; } }
  function hoyIso() { var d = new Date(); return F().iso(d); }
  var CAT = null, cargando = null, CFG = null, editando = null, verDia = '', formSinCat = false;
  function cargarCatalogo() {
    if (CAT) return Promise.resolve(CAT);
    if (cargando) return cargando;
    var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    cargando = fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        cargando = null;
        if (!j || !j.success) throw new Error('No se pudo leer la lista de sectores');
        var sec = (j.sectores || []).map(function (s) {
          var cl = [s.nombre, s.codigo].concat(String(s.alias || '').split('|')).filter(Boolean);
          return { codigo: s.codigo, nombre: s.nombre, sede: F().norm(s.empresa) === 'OLMOS' || F().OLMOS.some(function (k) { return F().norm(s.nombre).indexOf(k) >= 0; }) ? 'OLMOS' : 'PIURA', tipo: s.tipo, claves: cl };
        });
        CAT = { sectores: sec, usuarios: j.usuarios || [] };
        return CAT;
      }, function (e) { cargando = null; throw e; });
    return cargando;
  }
  function css() {
    if ($('fsCss')) return;
    var s = document.createElement('style'); s.id = 'fsCss';
    s.textContent = '#ferOverlay>.card{width:min(940px,96vw)!important}' +
      '.fs-t{margin-top:16px;font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#86efac}' +
      '.fs-n{color:var(--mut);font-size:12px;margin:4px 0 8px}' +
      '.fs-r{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0;background:rgba(148,163,184,.10)}' +
      '.fs-r.off{opacity:.5}.fs-r h4{margin:0 0 4px;font-size:13.5px}.fs-r .fs-m{font-size:12px;color:var(--mut)}' +
      '.fs-b{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:700;margin:2px 4px 2px 0}' +
      '.fs-tr{background:rgba(34,197,94,.15);color:#4ade80;border:1px solid rgba(34,197,94,.4)}' +
      '.fs-de{background:rgba(125,211,252,.12);color:#7dd3fc;border:1px solid rgba(125,211,252,.35)}' +
      '.fs-se{background:rgba(250,204,21,.12);color:#fde047;border:1px solid rgba(250,204,21,.35)}' +
      '.fs-x{background:rgba(248,113,113,.12);color:#fca5a5;border:1px solid rgba(248,113,113,.35)}' +
      '.fs-acc{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.fs-acc button,.fs-f button{background:transparent;border:1px solid var(--line);color:inherit;border-radius:8px;padding:5px 10px;cursor:pointer;font-size:12px}' +
      '.fs-f{border:1px dashed #86efac;border-radius:12px;padding:12px;margin:8px 0;display:flex;flex-direction:column;gap:8px}' +
      '.fs-f input,.fs-f select{background:rgba(148,163,184,.10);border:1px solid var(--line);color:inherit;border-radius:8px;padding:6px 8px;font-size:13px}' +
      '.fs-f label{font-size:12px;color:var(--mut)}.fs-chk{display:flex;flex-wrap:wrap;gap:6px 14px}.fs-chk label{color:inherit;font-size:12.5px;display:flex;gap:5px;align-items:center}' +
      '.fs-f .fs-ok{background:#22c55e;color:#052e16;border:0;font-weight:800}' +
      '.fs-tab{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}.fs-tab th,.fs-tab td{border-bottom:1px solid var(--line);padding:5px 6px;text-align:left}' +
      '.fs-tab th{color:var(--mut);font-weight:700;font-size:11.5px}.fs-err{color:#f87171;font-size:12px}';
    document.head.appendChild(s);
  }
  function caja() {
    var c = $('fsCaja');
    if (!c) {
      var g = $('ferGuardar'); if (!g) return null;
      c = document.createElement('div'); c.id = 'fsCaja'; g.parentNode.insertBefore(c, g);
      var leg = document.querySelector('#ferLista'); if (leg && !$('fsLeg')) { var n = document.createElement('div'); n.id = 'fsLeg'; n.className = 'fs-n'; n.innerHTML = 'Esta lista y los "días de descanso" de abajo valen para <b>todos (las dos sedes)</b>. Para un canje solo de una sede o de algunos sectores, usa <b>Canjes por sede y sector</b>.'; leg.parentNode.insertBefore(n, leg); }
    }
    return c;
  }
  function textoSect(arr) { return (arr || []).map(function (s) { return s.nombre || s.codigo; }).join(', '); }
  function pintar(cfg) {
    if (!F()) return;
    CFG = cfg; if (!Array.isArray(CFG.reglas)) CFG.reglas = [];
    css(); var c = caja(); if (!c) return;
    if (!verDia) verDia = proximoDia();
    var h = '<div class="fs-t">🔁 Canjes por sede y sector</div>' +
      '<div class="fs-n">Ejemplo: <i>"Piura: se trabaja el 09 y se descansa el 07"</i> o <i>"Olmos · Bomarea: se trabaja el 08 y 09, se descansa el 24 y 31"</i>. ' +
      'Manda la regla del <b>sector</b>; si no hay, la de <b>toda la sede</b>; si no, la de <b>ambas sedes</b>; si ninguna nombra el día, lo de arriba.</div>';
    h += CFG.reglas.length ? CFG.reglas.map(function (r, i) {
      var dias = Object.keys(r.dias || {}).sort().map(function (d) { return '<span class="fs-b ' + (r.dias[d] === 'trabaja' ? 'fs-tr">Trabaja ' : 'fs-de">Descansa ') + esc(fmt(d)) + '</span>'; }).join('');
      var alc = (r.sectores || []).length ? 'Solo: ' + esc(textoSect(r.sectores)) : 'Toda la sede' + ((r.excluir || []).length ? ' · <span class="fs-b fs-x">excepto ' + esc(textoSect(r.excluir)) + '</span>' : '');
      return '<div class="fs-r' + (r.activa === false ? ' off' : '') + '"><h4>' + esc(r.nombre || 'Regla') + ' <span class="fs-b fs-se">' + esc(r.sede === 'TODAS' ? 'Ambas sedes' : r.sede === 'OLMOS' ? 'Olmos' : 'Piura') + '</span>' + (r.activa === false ? ' <span class="fs-b fs-x">desactivada</span>' : '') + '</h4>' +
        '<div class="fs-m">' + alc + '</div><div style="margin-top:4px">' + dias + '</div>' +
        '<div class="fs-acc"><button data-fs-ed="' + i + '">✏️ Editar</button><button data-fs-on="' + i + '">' + (r.activa === false ? '▶ Activar' : '⏸ Desactivar') + '</button><button data-fs-del="' + i + '">🗑 Quitar</button></div></div>';
    }).join('') : '<div class="fs-n">Aún no hay reglas de canje por sede o sector.</div>';
    h += editando ? formHTML() : '<button class="btnGhost" id="fsNueva" style="margin-top:6px">＋ Nueva regla de canje</button>';
    h += '<div class="fs-t" style="color:#7dd3fc">👀 ¿Quién trabaja ese día?</div><div style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="date" id="fsDia" value="' + esc(verDia) + '" style="background:rgba(148,163,184,.10);border:1px solid var(--line);color:inherit;border-radius:8px;padding:6px 8px"><span class="fs-n" id="fsDiaTxt" style="margin:0"></span></div><div id="fsQuien"><div class="fs-n">⏳ Cargando sectores…</div></div>';
    if (soyJoel()) h += '<div class="fs-t" style="color:#fbbf24">🔍 Cumplimiento con estos canjes</div><div class="fs-n">Solo compara (no cambia nada): calcula el cumplimiento de hoy con el calendario actual y con los canjes de esta pantalla, y muestra qué cambiaría. Usa lo ya guardado (💾).</div>' +
      '<button class="btnGhost" id="fsComp" style="margin-top:6px">🔍 Comparar cumplimiento</button><div id="fsCompRes"></div>';
    c.innerHTML = h;
    enlazar();
    quien();
  }
  /* _CUMPL_CANJES_COMPARAR_V1 (10-dic-2026): comparacion de cumplimiento con / sin canjes (solo Joel; el servidor tambien lo exige) */
  function soyJoel() { try { var u = JSON.parse(sessionStorage.getItem('user') || 'null'); return !!u && String(u.usuario || '').toLowerCase() === 'jtimoteo'; } catch (e) { return false; } }
  function comparar() {
    var box = $('fsCompRes'); if (!box) return;
    var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    box.innerHTML = '<div class="fs-n">⏳ Calculando dos veces…</div>';
    fetch('https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/cumpl/cumplCompararCanjes?forceFunctionRegion=sa-east-1', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: '{}' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.success) throw new Error((j && j.error) || ('HTTP ' + r.status)); return j; }); })
      .then(function (j) {
        var dias = function (a) { return (a || []).length ? a.map(fmt).join(', ') : '—'; };
        var h = '<div class="fs-n" style="margin-top:6px">Hoy ' + esc(fmt(j.hoy)) + ' · Se trabaja por canje: <b>' + esc(dias(j.canjes && j.canjes.trabaja)) + '</b> · Se descansa por canje: <b>' + esc(dias(j.canjes && j.canjes.descansa)) + '</b><br>' +
          'Días que dejarían de contar como feriado en los plazos: <b>' + esc(dias(j.feriadosQueSalen)) + '</b> · Días que pasarían a no contar: <b>' + esc(dias(j.feriadosQueEntran)) + '</b></div>';
        if (!j.total) h += '<div class="fs-n" style="color:#4ade80">✅ Hoy el cumplimiento sale igual con o sin canjes: ningún supervisor cambia.</div>';
        else h += '<div class="fs-n" style="color:#fbbf24">⚠️ Cambian ' + j.total + ' dato(s)' + (j.total > (j.diferencias || []).length ? ' (se muestran ' + j.diferencias.length + ')' : '') + ':</div>' +
          '<div style="overflow-x:auto;max-height:320px"><table style="width:100%;font-size:12px;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:4px">Dato</th><th style="text-align:left;padding:4px">Hoy</th><th style="text-align:left;padding:4px">Con canjes</th></tr></thead><tbody>' +
          (j.diferencias || []).map(function (d) { return '<tr style="border-top:1px solid rgba(148,163,184,.25)"><td style="padding:4px">' + esc(d.campo) + '</td><td style="padding:4px">' + esc(JSON.stringify(d.actual)) + '</td><td style="padding:4px">' + esc(JSON.stringify(d.conCanjes)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
        box.innerHTML = h;
      })
      .catch(function (e) { box.innerHTML = '<div class="fs-err" style="display:block">No se pudo comparar: ' + esc(e.message) + '</div>'; });
  }
  function proximoDia() {
    var h = hoyIso(), a = +h.slice(0, 4), L = F().feriadosDelAnio(a).concat(F().feriadosDelAnio(a + 1));
    var x = L.filter(function (f) { return f.iso >= h; })[0];
    return x ? x.iso : h;
  }
  function formHTML() {
    var e = editando, secs = (CAT && CAT.sectores) || []; formSinCat = !CAT;
    var sel = function (arr, s) { return (arr || []).some(function (x) { return x.codigo === s.codigo; }); };
    var deSede = secs.filter(function (s) { return e.sede === 'TODAS' || s.sede === e.sede; });
    var chk = function (pref, arr) { return deSede.length ? '<div class="fs-chk">' + deSede.map(function (s) { return '<label><input type="checkbox" data-' + pref + '="' + esc(s.codigo) + '"' + (sel(arr, s) ? ' checked' : '') + '>' + esc(s.nombre) + (e.sede === 'TODAS' ? ' (' + (s.sede === 'OLMOS' ? 'Olmos' : 'Piura') + ')' : '') + '</label>'; }).join('') + '</div>' : '<div class="fs-n">' + (CAT ? 'No hay sectores registrados para esta sede.' : '⏳ Cargando sectores…') + '</div>'; };
    var dias = Object.keys(e.dias).sort().map(function (d) { return '<span class="fs-b ' + (e.dias[d] === 'trabaja' ? 'fs-tr">Trabaja ' : 'fs-de">Descansa ') + esc(fmt(d)) + ' <a href="#" data-fs-qd="' + d + '" style="color:inherit">✕</a></span>'; }).join('');
    return '<div class="fs-f"><b>' + (e.i >= 0 ? 'Editar regla' : 'Nueva regla de canje') + '</b>' +
      '<label>Nombre (para reconocerla)<br><input id="fsNom" style="width:100%" value="' + esc(e.nombre) + '" placeholder="Ej.: Canje 9 por 7 — Piura"></label>' +
      '<label>Sede<br><select id="fsSede"><option value="PIURA"' + (e.sede === 'PIURA' ? ' selected' : '') + '>Piura</option><option value="OLMOS"' + (e.sede === 'OLMOS' ? ' selected' : '') + '>Olmos</option><option value="TODAS"' + (e.sede === 'TODAS' ? ' selected' : '') + '>Ambas sedes</option></select></label>' +
      '<div><label><input type="radio" name="fsAlc" value="sede"' + (e.alc === 'sede' ? ' checked' : '') + '> Toda la sede</label> &nbsp; <label><input type="radio" name="fsAlc" value="sect"' + (e.alc === 'sect' ? ' checked' : '') + '> Solo estos sectores</label></div>' +
      (e.alc === 'sect' ? '<label>Sectores a los que se aplica</label>' + chk('fs-s', e.sectores) : '<label>Excepto estos sectores (opcional; ellos siguen su propia regla o lo normal)</label>' + chk('fs-x', e.excluir)) +
      '<label>Días de la regla</label><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input type="date" id="fsFecha"><select id="fsTipo"><option value="trabaja">Se trabaja</option><option value="descansa">Se descansa</option></select><button id="fsAddDia">＋ Agregar día</button></div>' +
      '<div>' + (dias || '<span class="fs-n">Sin días todavía.</span>') + '</div><div class="fs-err" id="fsErr"></div>' +
      '<div style="display:flex;gap:8px"><button id="fsCancel">Cancelar</button><button class="fs-ok" id="fsOk">✓ Listo (luego 💾 Guardar configuración)</button></div></div>';
  }
  function leerForm() {
    var e = editando; if (!e) return;
    var n = $('fsNom'); if (n) e.nombre = n.value;
    var marcados = function (pref) { return Array.prototype.map.call(document.querySelectorAll('[data-' + pref + ']:checked'), function (x) { var c = x.getAttribute('data-' + pref); return (CAT.sectores.filter(function (s) { return s.codigo === c; })[0]); }).filter(Boolean).map(function (s) { return { codigo: s.codigo, nombre: s.nombre, claves: s.claves }; }); };
    if (CAT) { if (e.alc === 'sect' && document.querySelector('[data-fs-s]')) e.sectores = marcados('fs-s'); if (e.alc === 'sede' && document.querySelector('[data-fs-x]')) e.excluir = marcados('fs-x'); }
  }
  function enlazar() {
    var on = function (id, ev, fn) { var x = $(id); if (x) x.addEventListener(ev, fn); };
    on('fsComp', 'click', comparar);
    on('fsNueva', 'click', function () { editando = { i: -1, nombre: '', sede: 'PIURA', alc: 'sede', sectores: [], excluir: [], dias: {} }; pintar(CFG); });
    on('fsCancel', 'click', function () { editando = null; pintar(CFG); });
    on('fsSede', 'change', function () { leerForm(); editando.sede = this.value; editando.sectores = []; editando.excluir = []; pintar(CFG); });
    Array.prototype.forEach.call(document.querySelectorAll('input[name=fsAlc]'), function (r) { r.addEventListener('change', function () { leerForm(); editando.alc = this.value; pintar(CFG); }); });
    on('fsAddDia', 'click', async function () {
      leerForm(); var f = $('fsFecha').value, t = $('fsTipo').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) { $('fsErr').textContent = 'Elige la fecha primero.'; return; }
      if (!await rlConfirmar((t === 'trabaja' ? 'SE TRABAJA' : 'SE DESCANSA') + ' el ' + fmt(f) + '\n\n¿Es correcto?')) return;
      editando.dias[f] = t; pintar(CFG);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-fs-qd]'), function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); leerForm(); delete editando.dias[this.getAttribute('data-fs-qd')]; pintar(CFG); }); });
    on('fsOk', 'click', function () {
      leerForm(); var e = editando, err = '';
      if (!String(e.nombre || '').trim()) err = 'Ponle un nombre a la regla.';
      else if (!Object.keys(e.dias).length) err = 'Agrega al menos un día.';
      else if (e.alc === 'sect' && !e.sectores.length) err = 'Marca al menos un sector (o elige "Toda la sede").';
      if (err) { $('fsErr').textContent = err; return; }
      var r = { id: e.id || ('r' + Date.now().toString(36)), nombre: String(e.nombre).trim().slice(0, 80), sede: e.sede, sectores: e.alc === 'sect' ? e.sectores : [], excluir: e.alc === 'sede' ? e.excluir : [], dias: e.dias, activa: e.activa !== false };
      if (e.i >= 0) CFG.reglas[e.i] = r; else CFG.reglas.push(r);
      editando = null; pintar(CFG); aviso();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-fs-ed]'), function (b) { b.addEventListener('click', function () {
      var i = +this.getAttribute('data-fs-ed'), r = CFG.reglas[i];
      editando = { i: i, id: r.id, nombre: r.nombre, sede: r.sede || 'PIURA', alc: (r.sectores || []).length ? 'sect' : 'sede', sectores: (r.sectores || []).slice(), excluir: (r.excluir || []).slice(), dias: Object.assign({}, r.dias), activa: r.activa };
      pintar(CFG);
    }); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-fs-on]'), function (b) { b.addEventListener('click', function () { var r = CFG.reglas[+this.getAttribute('data-fs-on')]; r.activa = r.activa === false; pintar(CFG); aviso(); }); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-fs-del]'), function (b) { b.addEventListener('click', async function () { var i = +this.getAttribute('data-fs-del'); if (!await rlConfirmar('¿Quitar la regla "' + CFG.reglas[i].nombre + '"?')) return; CFG.reglas.splice(i, 1); pintar(CFG); aviso(); }); });
    on('fsDia', 'change', function () { verDia = this.value; quien(); });
  }
  function aviso() { var m = $('ferMsg'); if (m) { m.style.color = '#fde047'; m.textContent = '⚠️ Hay cambios sin guardar: presiona 💾 Guardar configuración.'; } }
  function quien() {
    var box = $('fsQuien'); if (!box) return;
    var t = $('fsDiaTxt'); if (t) { var fe = F().feriado(verDia); t.textContent = fmt(verDia) + (fe ? ' · Feriado: ' + fe : ''); }
    cargarCatalogo().then(function (cat) {
      if (editando && formSinCat) { formSinCat = false; leerForm(); pintar(CFG); return; }
      var filas = [];
      ['PIURA', 'OLMOS'].forEach(function (sede) {
        cat.sectores.filter(function (s) { return s.sede === sede; }).forEach(function (s) {
          var u = { empresa: sede === 'OLMOS' ? 'OLMOS' : '', sector: s.nombre };
          var est = F().estado(verDia, u, CFG);
          var n = cat.usuarios.filter(function (x) { var k = F().norm(x.sector); return s.claves.some(function (c) { return F().norm(c) === k; }); }).reduce(function (a, x) { return a + (+x.n || 0); }, 0);
          filas.push({ sede: sede, nom: s.nombre, est: est, n: n });
        });
        var otros = cat.usuarios.filter(function (x) {
          var k = F().norm(x.sector); var esS = F().sedeDe({ empresa: x.empresa, sector: x.sector }) === sede;
          return esS && !cat.sectores.some(function (s) { return s.claves.some(function (c) { return F().norm(c) === k; }); });
        });
        if (otros.length) {
          var est2 = F().estado(verDia, { empresa: sede === 'OLMOS' ? 'OLMOS' : '', sector: '' }, CFG);
          filas.push({ sede: sede, nom: 'Áreas y usuarios sin sector de campo', est: est2, n: otros.reduce(function (a, x) { return a + (+x.n || 0); }, 0) });
        }
      });
      box.innerHTML = '<table class="fs-tab"><tr><th>Sede</th><th>Sector</th><th>Ese día</th><th>Por qué</th><th>Usuarios</th></tr>' + filas.map(function (f) {
        var por = f.est.origen === 'regla' ? 'Regla: ' + esc(f.est.regla.nombre) : f.est.origen === 'nacional' ? 'Feriado nacional' : f.est.origen === 'todos' ? 'Canje para todos' : 'Día normal';
        return '<tr><td>' + (f.sede === 'OLMOS' ? 'Olmos' : 'Piura') + '</td><td>' + esc(f.nom) + '</td><td>' + (f.est.no ? '<span class="fs-b fs-de">Descansa</span>' : '<span class="fs-b fs-tr">Trabaja</span>') + '</td><td style="color:var(--mut)">' + por + '</td><td>' + (f.n || '—') + '</td></tr>';
      }).join('') + '</table><div class="fs-n">Domingos y el horario de cada usuario se siguen controlando como siempre. Esta vista incluye los cambios aún no guardados.</div>';
    }).catch(function (e) { box.innerHTML = '<div class="fs-err">No se pudo cargar la lista de sectores (' + esc(e.message) + '). Las reglas se pueden editar igual.</div>'; });
  }
  window.RLFeriadosPanel = { pintar: pintar, editando: function () { return !!editando; } };
})();
