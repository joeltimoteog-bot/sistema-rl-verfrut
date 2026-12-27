/* _NUCLEO_PARTES_V1 (24-dic-2026): parte 4 de 5 de 04-nucleo-dashboard.js (lineas 6435-7713 del original, sin cambios). Se cargan en el mismo lugar y orden; interruptor localStorage.rl_nucleo_partes='off' vuelve al archivo unico. */
function _setRespMode(mode) {
  const sel = document.getElementById('at_resp');
  if (!sel) return;
  if (mode === 'auto') {
    sel.style.pointerEvents = 'none';
    sel.style.background    = '#f0f4f8';
    sel.style.color         = '#475569';
    sel.title = 'Responsable asignado automáticamente según el documento';
  } else {
    sel.style.pointerEvents = '';
    sel.style.background    = '';
    sel.style.color         = '';
    sel.title               = '';
  }
}

// ── Navegación Enter secuencial ─────────────────────────────────
function _atDniKeydown(e) {
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById('at_cel').focus(); }
}
function _atNavKeydown(e, nextId) {
  if (e.key === 'Enter') {
    e.preventDefault();
    const el = document.getElementById(nextId);
    if (el) el.focus();
  }
}
function _atObsKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    guardarAt();   // guarda y llama abrirAt() internamente → foco vuelve a DNI
  }
}

// ── Autocompletar Tipo de Documento ─────────────────────────────
let _atDocList      = [];   // lista maestra de documentos
let _atDocHighlight = -1;   // índice resaltado en dropdown

function _getDocList() {
  const staticDocs = Object.keys(DOC_RESP);
  const cacheDocs  = [...new Set(
    (CACHE.atenciones || []).map(a => a.detalle_documento || '').filter(Boolean)
  )];
  return [...new Set([...staticDocs, ...cacheDocs])]; // estáticos primero (numerados 01…34)
}

function _initAtDoc() {
  _atDocList = _getDocList();
}

function _atDocInput(val) {
  _atDocHighlight = -1;
  const dd        = document.getElementById('at_doc_dd');
  const btnManual = document.getElementById('at_doc_manual_btn');

  if (!val.trim()) {
    _closeAtDocDd();
    sv('at_doc', '');
    if (btnManual) btnManual.style.display = 'none';
    _setRespMode('manual');
    return;
  }

  const q       = val.toLowerCase();
  const matches = _atDocList.filter(d => d.toLowerCase().includes(q));

  if (!matches.length) {
    _closeAtDocDd();
    // No mostrar botón manual mientras escribe — solo al presionar Enter sin coincidencia
    if (btnManual) btnManual.style.display = 'none';
    sv('at_doc', '');
    return;
  }

  if (btnManual) btnManual.style.display = 'none';

  // Construir dropdown — data-val evita el problema de comillas en onclick inline
  dd.innerHTML = matches.map((d, i) =>
    `<div data-val="${d.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}" data-idx="${i}"
          style="padding:7px 12px;cursor:pointer;font-size:12px;border-bottom:1px solid #f1f5f9;line-height:1.4${i===0?';background:#dbeafe':''}"
          onmouseover="this.style.background='#dbeafe';_atDocHighlight=${i}"
          onmouseout="this.style.background=_atDocHighlight===${i}?'#dbeafe':''"
     >${d.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>`
  ).join('');
  // Adjuntar handlers de clic vía JS (evita cualquier problema de escaping HTML)
  dd.querySelectorAll('[data-val]').forEach(el => {
    el.addEventListener('click', () => _selectAtDoc(el.dataset.val));
  });
  dd.style.display = 'block';
  // Auto-resaltar el primer ítem para que Enter lo seleccione inmediatamente
  _atDocHighlight = 0;
}

function _atDocKeydown(e) {
  const dd    = document.getElementById('at_doc_dd');
  const items = dd ? dd.querySelectorAll('div') : [];
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    _atDocHighlight = Math.min(_atDocHighlight + 1, items.length - 1);
    _highlightAtDocItem(items);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    _atDocHighlight = Math.max(_atDocHighlight - 1, 0);
    _highlightAtDocItem(items);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (dd && dd.style.display !== 'none' && items.length > 0) {
      // Dropdown abierto con coincidencias
      if (_atDocHighlight >= 0 && items[_atDocHighlight]) {
        items[_atDocHighlight].click();               // seleccionar ítem resaltado
      } else if (items.length === 1) {
        items[0].click();                             // un único resultado → selección automática
      } else {
        _closeAtDocDd();                              // varios resultados, usar ↑↓ para elegir
      }
    } else {
      // Dropdown cerrado o vacío
      _closeAtDocDd();
      if (v('at_doc')) {
        // Ya hay un doc seleccionado → avanzar al siguiente campo
        const el = document.getElementById('at_fid'); if(el) el.focus();
      } else {
        // Texto escrito pero sin coincidencia → mostrar botón "Agregar manualmente"
        const txt = (document.getElementById('at_doc_txt') || {}).value?.trim() || '';
        if (txt) {
          const mb = document.getElementById('at_doc_manual_btn');
          if (mb) mb.style.display = 'block';
        }
      }
    }
  } else if (e.key === 'Escape') {
    _closeAtDocDd();
  }
}

function _highlightAtDocItem(items) {
  items.forEach((it, i) => {
    it.style.background = i === _atDocHighlight ? '#dbeafe' : '';
  });
  if (items[_atDocHighlight]) items[_atDocHighlight].scrollIntoView({ block: 'nearest' });
}

function _selectAtDoc(val) {
  const txt = document.getElementById('at_doc_txt'); if(txt) txt.value = val;
  _closeAtDocDd();
  const mb = document.getElementById('at_doc_manual_btn'); if(mb) mb.style.display = 'none';
  const mf = document.getElementById('at_doc_manual_form'); if(mf) mf.style.display = 'none';
  const cp = document.getElementById('at_cg_panel');
  document.querySelectorAll('input[name="at_cg_tipo"]').forEach(r=>r.checked=false);
  if (val === 'CONSULTAS GENERALES') {
    sv('at_doc', '');  // vacío hasta elegir tipo
    if (cp) cp.style.display = 'block';
    autoResponsable();
    return;
  }
  if (cp) cp.style.display = 'none';
  sv('at_doc', val);
  try { _alertaSubsidio(); } catch (e) {}   /* _SUBSIDIO_ALERTA_V1 */
  autoResponsable();   // REGLA CLAVE: llena responsable automáticamente
  setTimeout(() => { const el = document.getElementById('at_fid'); if(el) el.focus(); }, 40);
}

function _selCGTipo(tipo) {
  sv('at_doc', 'CONSULTAS GENERALES - ' + tipo);
  setTimeout(() => { const el = document.getElementById('at_fid'); if(el) el.focus(); }, 40);
}

function _closeAtDocDd() {
  const dd = document.getElementById('at_doc_dd');
  if (dd) { dd.style.display = 'none'; dd.innerHTML = ''; }
  _atDocHighlight = -1;
}

// ── Documento manual ─────────────────────────────────────────────
function _mostrarFormDocManual() {
  const mf = document.getElementById('at_doc_manual_form');
  if (!mf) return;
  mf.style.display = 'block';
  // Pre-llenar nombre con lo que el usuario escribió
  const nm  = document.getElementById('at_doc_m_nombre');
  const cod = document.getElementById('at_doc_m_cod');
  if (nm) nm.value = (document.getElementById('at_doc_txt') || {}).value || '';
  if (cod) cod.value = '';
  // Poblar dropdown de responsables desde caché + estáticos
  const cacheResps  = [...new Set((CACHE.atenciones||[]).map(a=>a.responsable_recepcion||'').filter(Boolean))].sort();
  const staticResps = [...new Set(Object.values(DOC_RESP))].sort();
  const allResps    = [...new Set([...cacheResps, ...staticResps])];
  const sel = document.getElementById('at_doc_m_resp');
  if (sel) sel.innerHTML = '<option value="">-- Seleccionar --</option>' + allResps.map(r=>`<option>${r}</option>`).join('');
  // Responsable principal → editable en modo manual
  _setRespMode('manual');
  // Focus al primer campo (Código)
  setTimeout(() => { if(cod) cod.focus(); else if(nm) nm.focus(); }, 40);
}

function _cancelarDocManual() {
  const mf = document.getElementById('at_doc_manual_form');
  if (mf) mf.style.display = 'none';
}

function _confirmarDocManual() {
  const nombre = (document.getElementById('at_doc_m_nombre') || {}).value?.trim() || '';
  const resp   = (document.getElementById('at_doc_m_resp')   || {}).value || '';
  if (!nombre) { mostrarToast('❌ Ingresa el nombre del documento', 'error'); return; }
  // Añadir a la lista local para futuras búsquedas en esta sesión
  if (!_atDocList.includes(nombre)) _atDocList.unshift(nombre);
  // Seleccionar el documento
  sv('at_doc', nombre);
  const txt = document.getElementById('at_doc_txt'); if(txt) txt.value = nombre;
  // Asignar responsable seleccionado manualmente
  if (resp) { sv('at_resp', resp); }
  _setRespMode('manual');
  const mb = document.getElementById('at_doc_manual_btn'); if(mb) mb.style.display = 'none';
  const mf = document.getElementById('at_doc_manual_form'); if(mf) mf.style.display = 'none';
  setTimeout(() => { const el = document.getElementById('at_fid'); if(el) el.focus(); }, 40);
}

// ── Cerrar dropdown al hacer clic fuera ─────────────────────────
document.addEventListener('click', function(e) {
  const wrap = document.getElementById('at_doc_wrap');
  if (wrap && !wrap.contains(e.target)) _closeAtDocDd();
});

function autoResponsable() {
  const doc  = v('at_doc');
  const resp = DOC_RESP[doc];
  if (resp) { sv('at_resp', resp); _setRespMode('auto'); }
  else { _setRespMode('manual'); }
}

function calcDias() {
  const fi = v('at_fid'), ff = v('at_ftd');
  if (fi && ff) {
    const d = Math.floor((new Date(ff) - new Date(fi)) / (1000*60*60*24)) + 1;
    if (d >= 1) sv('at_dias', d);
  }
  try { _alertaSubsidio(); } catch (e) { console.warn('[subsidio] ' + e.message); }   /* _SUBSIDIO_ALERTA_V1 */
}

/* _SUBSIDIO_ALERTA_V1 (20-nov-2026, decision de Joel): aviso en Nueva atencion cuando el trabajador pasa de 20 dias de
   incapacidad en el ano calendario (los primeros 20 los paga el empleador; desde el dia 21 corresponde subsidio EsSalud).
   Cuenta DIAS UNICOS (un CITT y su regularizacion o canje por el mismo periodo cuentan una vez) de CITT y DESCANSO MEDICO,
   mas el descanso que se esta registrando. Maternidad: subsidio desde el primer dia. Enfermedad profesional: va por SCTR y
   no suma a los 20. Es solo un AVISO (no bloquea el guardado) y usa lo registrado en el sistema. Apagar: localStorage.rl_subsidio='off' */
/* _SUBSIDIO_REGISTRO_V1 (20-nov-2026, opcion B de Joel): el texto de la alerta que se vio al registrar se guarda con la
   atencion (columna alerta_subsidio) y sale en el Excel como "Alerta Subsidio". Solo si coincide con el DNI, documento y
   fechas actuales del formulario; si no hay alerta va vacio (al editar, vacio no borra lo guardado). */
function _textoSubsidioRegistro() {
  try {
    const s = window._subsidioRegistro; if (!s || !s.texto) return '';
    if (s.dni !== String(v('at_dni') || '').trim() || s.doc !== v('at_doc') || s.fi !== v('at_fid') || s.ff !== v('at_ftd')) return '';
    const h = new Date(), f = ('0' + h.getDate()).slice(-2) + '/' + ('0' + (h.getMonth() + 1)).slice(-2) + '/' + h.getFullYear();
    return (s.texto + ' (al registrar el ' + f + ')').slice(0, 600);
  } catch (e) { return ''; }
}
/* _SUBSIDIO_LISTA_V1 (23-dic-2026, pedido de Joel): en la lista de Mis Atenciones, la alerta guardada (alerta_subsidio) como una
   etiqueta corta y de color; el texto completo al pasar el mouse. Rojo = corresponde subsidio; ambar = 15 a 20 dias; azul = conteo,
   maternidad o SCTR. Sin alerta: guion. Solo muestra lo guardado: no calcula ni cambia nada. */
function _chipSubsidio(t) {
  try {
    const txt = String(t || '').trim(); if (!txt) return '<span style="color:#94a3b8">—</span>';
    const x = txt.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    let m, lbl, c;
    if (/CORRESPONDE SUBSIDIO ESSALUD|YA ESTA EN SUBSIDIO/.test(x)) {
      m = x.match(/DESDE EL (\d{2}\/\d{2})/) || x.match(/PASO LOS 20 DIAS EL (\d{2}\/\d{2})/);
      lbl = '🏥 Subsidio' + (m ? ' desde ' + m[1] : ''); c = ['#fee2e2', '#b91c1c'];
    } else if ((m = x.match(/LLEVA (\d+) DE LOS 20/))) { lbl = '⚠️ ' + m[1] + ' de 20 días'; c = ['#fef3c7', '#b45309']; }
    else if (/MATERNIDAD/.test(x)) { lbl = '🤱 Maternidad'; c = ['#eff6ff', '#1d4ed8']; }
    else if (/SCTR|ENFERMEDAD PROFESIONAL/.test(x)) { lbl = '🦺 SCTR'; c = ['#eff6ff', '#1d4ed8']; }
    else if ((m = x.match(/SUMA (\d+) DE 20/))) { lbl = 'ℹ️ ' + m[1] + ' de 20 días'; c = ['#eff6ff', '#1d4ed8']; }
    else { lbl = 'ℹ️ Ver alerta'; c = ['#f1f5f9', '#334155']; }
    return '<span title="' + escH(txt) + '" style="display:inline-block;white-space:nowrap;background:' + c[0] + ';color:' + c[1] + ';font-weight:700;font-size:11px;border-radius:7px;padding:2px 7px">' + lbl + '</span>';
  } catch (e) { return ''; }
}
function _clasificarDocIncap(t) {
  const x = String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  /* _SUBSIDIO_ALERTA_V2: el CITT que entrega un companero o familiar es del propio trabajador: cuenta igual */
  if (/MATERNIDAD/.test(x)) return 'maternidad';
  if (/ENFERMEDAD PROFESIONAL/.test(x)) return 'profesional';
  if (/CITT|DESCANSO MEDICO|\bCMP\b/.test(x)) return 'incap';   /* _SUBSIDIO_ALERTA_V3 (20-nov): tambien el certificado medico particular (CMP) y sus regularizaciones / validados por SIS */
  return null;
}
function _diasIncapAnio(rangos, anio) {   /* dias unicos de incapacidad del ano, ordenados */
  const ini = anio + '-01-01', fin = anio + '-12-31', set = {};
  (rangos || []).forEach(r => {
    if (!r || r.tipo !== 'incap' || !r.ini || !r.fin || r.fin < r.ini) return;
    let a = r.ini < ini ? ini : r.ini; const b = r.fin > fin ? fin : r.fin;
    if (a > b) return;
    let d = new Date(a + 'T00:00:00Z'), n = 0;
    while (n++ < 400) { const k = d.toISOString().slice(0, 10); if (k > b) break; set[k] = 1; d.setUTCDate(d.getUTCDate() + 1); }
  });
  return Object.keys(set).sort();
}
function _alertaSubsidio() {
  const fiEl = document.getElementById('at_fid'); if (!fiEl) return;
  let box = document.getElementById('subsidioAlerta');
  if (!box) {
    const fila = fiEl.closest('.fg3') || fiEl.parentNode;
    box = document.createElement('div'); box.id = 'subsidioAlerta';
    box.style.cssText = 'display:none;margin:8px 0 4px;padding:10px 12px;border-radius:8px;font-size:12.5px;line-height:1.45';
    fila.parentNode.insertBefore(box, fila.nextSibling);
  }
  const ocultar = () => { box.style.display = 'none'; box.textContent = ''; window._subsidioRegistro = null; };
  try { if (localStorage.getItem('rl_subsidio') === 'off') return ocultar(); } catch (e) {}
  const tipo = _clasificarDocIncap(v('at_doc'));
  if (!tipo) return ocultar();
  const pinta = (txt, color) => { window._subsidioRegistro = { dni: String(v('at_dni') || '').trim(), doc: v('at_doc'), fi: v('at_fid'), ff: v('at_ftd'), texto: String(txt).replace(/^\S+\s/, '') };   /* _SUBSIDIO_REGISTRO_V1: foto de lo que se mostro */ box.style.display = 'block'; box.style.background = color === 'rojo' ? '#fef2f2' : color === 'ambar' ? '#fffbeb' : '#eff6ff'; box.style.border = '1.5px solid ' + (color === 'rojo' ? '#fecaca' : color === 'ambar' ? '#fde68a' : '#bfdbfe'); box.style.color = '#0f172a'; box.textContent = txt; };
  if (tipo === 'maternidad') { const tM = '🤱 Licencia por maternidad: corresponde subsidio por maternidad de EsSalud desde el primer día.'; pinta(tM, 'azul'); return _flotarSubsidio('Licencia por maternidad', tM.slice(3), 'azul'); }
  if (tipo === 'profesional') { const tP = '🦺 Enfermedad profesional: no suma a los 20 días que paga la empresa; corresponde atención y subsidio por el SCTR.'; pinta(tP, 'azul'); return _flotarSubsidio('Enfermedad profesional (SCTR)', tP.slice(3), 'azul'); }
  const dni = String(v('at_dni') || '').trim(), fi = v('at_fid'), ff = v('at_ftd') || v('at_fid');
  const D = window._incapDNI;
  if (!fi || !/^\d{4}-\d{2}-\d{2}$/.test(fi) || !/^\d{4}-\d{2}-\d{2}$/.test(ff) || ff < fi) return ocultar();
  if (!D || D.dni !== dni) return ocultar();   /* aun no llega el historial de este DNI */
  const fm = k => k.slice(8, 10) + '/' + k.slice(5, 7);
  const nroEd = String(v('at_nro_edit') || '').trim();   /* al editar, el propio registro no se cuenta dos veces como "antes" */
  const prev = (D.rangos || []).filter(r => !nroEd || String(r.nro) !== nroEd);
  const msgs = []; let rojo = false, ambar = false;
  for (let anio = +fi.slice(0, 4); anio <= +ff.slice(0, 4); anio++) {
    const antes = _diasIncapAnio(prev, anio);
    const con = _diasIncapAnio(prev.concat([{ tipo: 'incap', ini: fi, fin: ff }]), anio);
    if (antes.length > 20) { msgs.push('Ya está en subsidio en ' + anio + ': pasó los 20 días el ' + fm(antes[20]) + ' (lleva ' + antes.length + ' días; con este descanso suma ' + con.length + ').'); rojo = true; }
    else if (con.length > 20) { msgs.push('Con este descanso suma ' + con.length + ' días de incapacidad en ' + anio + '. Desde el ' + fm(con[20]) + ' (día 21) corresponde subsidio EsSalud.'); rojo = true; }
    else if (con.length >= 15) { msgs.push('Lleva ' + con.length + ' de los 20 días de incapacidad que paga la empresa en ' + anio + '.'); ambar = true; }
    else if (con.length > 0) msgs.push('Incapacidad ' + anio + ': con este descanso suma ' + con.length + ' de 20 días.');   /* _SUBSIDIO_ALERTA_V3: el conteo se ve siempre */
  }
  const color = rojo ? 'rojo' : ambar ? 'ambar' : 'azul';
  if (!msgs.length) return ocultar();
  pinta('🏥 ' + msgs.join(' ') + ' Según lo registrado en el sistema.', color);
  /* _SUBSIDIO_FLOTANTE_V2 (20-nov, Joel): el flotante sale tambien con el conteo azul (menos de 15 dias) */
  _flotarSubsidio(rojo ? 'Corresponde subsidio EsSalud' : ambar ? 'Cerca del límite de 20 días' : 'Días de incapacidad en el año', msgs.join(' ') + ' Según lo registrado en el sistema.', color);
}

/* _SUBSIDIO_FLOTANTE_V1 (20-nov-2026, pedido de Joel): ademas del recuadro, un aviso flotante que saluda al usuario por su
   nombre y explica el motivo (subsidio, cerca del limite, maternidad o SCTR). El conteo azul (< 15 dias) queda solo en el
   recuadro para no interrumpir. No se repite para el mismo DNI y mismo aviso; se cierra con la X o solo a los 25 s. */
function _flotarSubsidio(titulo, texto, color) {
  try {
    const dni = String(v('at_dni') || '').trim();
    const clave = dni + '|' + titulo + '|' + texto;
    if (window._subsidioFlotUlt === clave) return;
    window._subsidioFlotUlt = clave;
    const viejo = document.getElementById('subsidioFlotante'); if (viejo) viejo.remove();
    const tc = t => String(t || '').toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
    const quien = tc((typeof USER !== 'undefined' && USER && (USER.nombre || USER.usuario)) || '');
    const trab = tc(v('at_nom') || '');
    const col = color === 'rojo' ? ['#fef2f2', '#dc2626'] : color === 'ambar' ? ['#fffbeb', '#d97706'] : ['#eff6ff', '#2563eb'];
    const d = document.createElement('div'); d.id = 'subsidioFlotante'; d.setAttribute('role', 'alert');
    d.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:99990;max-width:380px;background:' + col[0] + ';border:2px solid ' + col[1] + ';border-left-width:6px;border-radius:12px;padding:14px 38px 14px 16px;box-shadow:0 12px 32px rgba(15,23,42,.25);font-family:Barlow,Inter,Segoe UI,sans-serif;color:#0f172a;font-size:13.5px;line-height:1.45';
    const h = document.createElement('div'); h.style.cssText = 'font-weight:700;font-size:14.5px;margin-bottom:4px'; h.textContent = '👋 Hola' + (quien ? ', ' + quien : '');
    const t = document.createElement('div'); t.style.cssText = 'font-weight:700;color:' + col[1] + ';margin-bottom:4px'; t.textContent = (color === 'rojo' ? '🏥 ' : color === 'ambar' ? '⚠️ ' : 'ℹ️ ') + titulo + (trab ? ' — ' + trab : '');
    const m = document.createElement('div'); m.textContent = texto;
    const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.textContent = '✕';
    x.style.cssText = 'position:absolute;top:8px;right:10px;border:0;background:transparent;font-size:16px;cursor:pointer;color:#475569';
    x.onclick = () => d.remove();
    d.appendChild(h); d.appendChild(t); d.appendChild(m); d.appendChild(x);
    document.body.appendChild(d);
    setTimeout(() => { try { d.remove(); } catch (e) {} }, color === 'azul' && titulo === 'Días de incapacidad en el año' ? 12000 : 25000);   /* el conteo informativo se va antes */
  } catch (e) { console.warn('[subsidio flotante] ' + e.message); }
}

let relojTO;
function iniciarReloj() {
  clearInterval(relojTO);
  relojTO = setInterval(() => {
    const el = document.getElementById('at_ht');
    if (el && document.getElementById('mAt').classList.contains('on')) {
      el.value = new Date().toTimeString().substring(0,5);
    } else {
      clearInterval(relojTO);
    }
  }, 30000); // actualiza cada 30 seg
}

function agregarDoc() {
  const c = document.getElementById('docsExtra');
  const d = document.createElement('input');
  d.type='text'; d.placeholder='Nuevo documento...';
  d.style.cssText='width:100%;margin-top:5px;padding:7px 12px;border:1.5px dashed #cbd5e1;border-radius:7px;font-size:12px;font-family:Barlow,sans-serif';
  d.onchange = () => { if(d.value) sv('at_doc', d.value); };
  c.appendChild(d); d.focus();
}

function agregarResp() {
  const c = document.getElementById('respExtra');
  const d = document.createElement('input');
  d.type='text'; d.placeholder='Nuevo responsable...';
  d.style.cssText='width:100%;margin-top:5px;padding:7px 12px;border:1.5px dashed #cbd5e1;border-radius:7px;font-size:12px;font-family:Barlow,sans-serif';
  d.onchange = () => { if(d.value) sv('at_resp', d.value); };
  c.appendChild(d); d.focus();
}

// Destinatarios seleccionados
let paraList=[], ccList=[];

function agregarRespCorreo() {
  const inp = document.getElementById('cRespNuevo');
  const val = (inp.value || '').trim().toUpperCase();
  if (!val) return;
  const sel = document.getElementById('cRespMulti');
  for (let i = 0; i < sel.options.length; i++) {
    if (sel.options[i].value === val) { inp.value = ''; return; } // ya existe
  }
  const opt = new Option(val, val);
  sel.appendChild(opt);
  opt.selected = true;
  inp.value = '';
}

function getRespSeleccionados() {
  const sel = document.getElementById('cRespMulti');
  if (!sel) return [];
  const selected = [];
  for (let i = 0; i < sel.options.length; i++) {
    if (sel.options[i].selected) selected.push(sel.options[i].value);
  }
  // Si se seleccionó "Todos los responsables" (value='') o nada → sin filtro
  if (!selected.length || selected.includes('')) return [];
  return selected;
}

function getParaFinal() {
  const el = document.getElementById('cPara');
  return el ? (el.value || '').trim() : '';
}
function getCCFinal() {
  const el = document.getElementById('cCC');
  return el ? (el.value || '').trim() : 'eduardo.covenas@unifrutti.com, miguel.portocarrero@unifrutti.com, joel.timoteo@unifrutti.com';
}

/* ═══ _CORREOS_JEFATURA_V1 (08-oct-2026) — Enviar Reporte por Correo
   · CC fijo: Eduardo Coveñas, Miguel Portocarrero y Joel Timoteo (ya no Olga Vilela ni Jorge Chavez).
   · PARA: el correo de cada "Responsable de Recepción" seleccionado, tomado de la lista
     de usuarios (Azure; Google de respaldo). Si alguno no tiene correo, se avisa y se
     puede escribir a mano. Si algo falla, el campo queda editable como siempre. ═══ */
(function () {
  var _usrCache = null;
  function norm(s) { return String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function cargarUsuarios() {
    if (_usrCache) return Promise.resolve(_usrCache);
    try {
      if (typeof CACHE !== 'undefined' && Array.isArray(CACHE.usuarios) && CACHE.usuarios.length && CACHE.usuarios.some(function (u) { return u && u.correo; })) {
        _usrCache = CACHE.usuarios; return Promise.resolve(_usrCache);
      }
    } catch (e) {}
    if (typeof apiGet !== 'function') return Promise.resolve([]);
    return Promise.resolve(apiGet({ action: 'getUsuarios' })).then(function (j) {
      var l = Array.isArray(j) ? j : (j && Array.isArray(j.data) ? j.data : []);
      if (l.length) _usrCache = l;
      return l;
    }).catch(function () { return []; });
  }
  /* "RUBI FIGUEROA" coincide con "RUBI ELIZABETH FIGUEROA FLORES": todas las palabras del responsable estan en el nombre */
  function correoDe(resp, usuarios) {
    var pal = norm(resp).split(' ').filter(Boolean);
    if (!pal.length) return '';
    var cand = usuarios.filter(function (u) {
      if (!u || !u.correo || u.activo === false) return false;
      var n = ' ' + norm(u.nombre) + ' ';
      return pal.every(function (p) { return n.indexOf(' ' + p + ' ') >= 0; });
    });
    return cand.length === 1 ? String(cand[0].correo).trim() : '';
  }
  var _ultimoAuto = '';
  function actualizarPara() {
    var para = document.getElementById('cPara'), aviso = document.getElementById('cParaAviso');
    if (!para) return;
    var sel = (typeof getRespSeleccionados === 'function') ? getRespSeleccionados() : [];
    /* si el usuario escribio algo a mano distinto de lo que pusimos, no se lo pisamos al cargar */
    if (!sel.length) {
      if (para.value.trim() === _ultimoAuto) { para.value = ''; _ultimoAuto = ''; }
      if (aviso) aviso.textContent = 'Selecciona el responsable de recepción para llenar el "Para", o escribe el correo.';
      return;
    }
    if (aviso) aviso.textContent = 'Buscando correos...';
    cargarUsuarios().then(function (usuarios) {
      var correos = [], sinCorreo = [];
      sel.forEach(function (r) { var c = correoDe(r, usuarios || []); if (c) { if (correos.indexOf(c) < 0) correos.push(c); } else sinCorreo.push(r); });
      para.value = correos.join(', ');
      _ultimoAuto = para.value;
      if (aviso) aviso.textContent = sinCorreo.length
        ? '⚠️ Sin correo registrado para: ' + sinCorreo.join(', ') + ' — escríbelo a mano en "Para".'
        : '';
    });
  }
  window._correoActualizarPara = actualizarPara;
  function enganchar() {
    var s = document.getElementById('cRespMulti');
    if (!s || s.dataset.paraV1) return;
    s.dataset.paraV1 = '1';
    s.addEventListener('change', actualizarPara);
    actualizarPara();
    /* al abrir "Enviar Reporte" se adelanta la lista de correos (asi al elegir el responsable sale al instante) */
    var nav = document.getElementById('navCorreo');
    if (nav) nav.addEventListener('click', function () { setTimeout(function () { cargarUsuarios(); }, 300); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enganchar); else enganchar();
})();

// ══════════════════ FIREBASE ESTADÍSTICAS ══════════════════

function _fbAplicarEstadisticasFirebase(fbData) {
  if (!fbData) return;
  /* _SEDE_FB_STATS_V1 (21-nov-2026, decision de Joel): /estadisticas de Firebase es un resumen GLOBAL (no distingue sede).
     Un usuario de Olmos no lo usa: sus cifras salen del servidor (Supabase), que ya entrega solo lo de su sede.
     El refresco en vivo de la lista de atenciones se conserva. */
  const _sedeOlmosFb = (function () { try { return String((USER && USER.empresa) || '').toUpperCase().trim() === 'OLMOS'; } catch (e) { return false; } })();
  if (!_sedeOlmosFb) { _fbEstadisticas = fbData; window._fbEstadisticas = fbData; }
  // FB-refresh-at: en cada evento Firebase real-time refrescar la lista "Mis Atenciones" (debounced 1.5s).
  // Cuando un supervisor registra una atencion, Firebase dispara onValue -> aqui re-fetch sin polling.
  try {
    if (typeof cargarAtenciones === 'function') {
      if (window._fbRefreshAtTimer) clearTimeout(window._fbRefreshAtTimer);
      window._fbRefreshAtTimer = setTimeout(function () {
        try {
          /* _STATS_FRENO_V2 (01-oct): pestaña oculta → no consulta (al volver se refresca por el reloj/visibilidad) */
          if (document.visibilityState !== 'visible') return;
          /* REFRESCO_AT_V1: antes llamaba cargarAtenciones(true) = 365 dias a
             Azure y encima Azure devolvia lo cacheado 3 min. Ahora: solo los
             ultimos 2 dias, sin cache, fusionados con lo que ya hay. */
          console.log('[FB-refresh-at] evento Firebase → refrescarAtencionesHoy');
          if (typeof refrescarAtencionesHoy === 'function') refrescarAtencionesHoy('firebase');
          else cargarAtenciones(true);
        } catch (e) { console.warn('[FB-refresh-at] refresco fallo:', e); }
      }, 700 + Math.floor(Math.random() * 2300));   /* _AT_VIGIA_V1 (02-nov): 0,7–3 s (antes 3–30 s: los usuarios creian que no se actualizaba). refrescarAtencionesHoy solo trae lo que cambio (_AT_CAMBIOS_V1), asi que el costo es minimo */
    }
  } catch (e) { /* no romper el flujo si falla */ }
  if (_sedeOlmosFb) return;   /* _SEDE_FB_STATS_V1 */
  const rg = fbData.resumen_global;
  if (!rg) return;

  const _fbSet = (id, val) => {
    if (val !== undefined && val !== null) {
      const el = document.getElementById(id);
      if (el) countUp(id, val);
    }
  };

  // Supervisores: usar sus stats personales de por_supervisor en vez de resumen_global
  const _esSup = USER && !ROLES_VER_TODO.includes(USER.rol) && (USER.rol || '').toLowerCase() === 'supervisor';
  if (_esSup) {
    const _supKey = (USER.usuario || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
    const supStats = fbData.por_supervisor && _supKey ? fbData.por_supervisor[_supKey] : null;
    if (supStats) {
      console.log('[Firebase] supervisor', _supKey, '→ total:', supStats.total, '| este_mes:', supStats.este_mes);
      _fbSet('sA', supStats.total);
      _fbSet('sM', supStats.este_mes);
      _fbSet('sP', supStats.en_proceso);
      _fbSet('sF', supStats.finalizados);
      // hoy: no viene en por_supervisor, usar incremento DOM directo (ya manejado en guardarAt)
    }
    // Actualizar badge y timestamp también para supervisores
    const tsEl = document.getElementById('fbActualizadoHace');
    if (tsEl && rg.ultima_actualizacion) {
      const segs = Math.round((Date.now() - rg.ultima_actualizacion) / 1000);
      tsEl.textContent = 'actualizado ' + (segs < 60 ? segs + 's' : Math.round(segs/60) + ' min') + ' atrás';
    }
    return; // supervisores no ven widgets globales (ranking, empresa, tendencia)
  }

  // Admin/coordinador: usar resumen_global
  console.log('[Firebase] resumen_global → hoy:', rg.hoy, '| este_mes:', rg.este_mes, '| en_proceso:', rg.en_proceso, '| total:', rg.total);
  /* _HOY_STALE_V1 (03-oct-2026): si nadie registra (sabado/domingo/feriado) Firebase se queda con
     las cifras del ultimo dia con registros y el inicio mostraba "hoy" de ayer unos segundos. */
  const _fbFecha = String(rg.fecha_ultima_actualizacion || ''), _hoyFb = hoy();
  const _fbOtroDia = !!_fbFecha && _fbFecha !== _hoyFb, _fbOtroMes = !!_fbFecha && _fbFecha.slice(0, 7) !== _hoyFb.slice(0, 7);
  _fbSet('sH', _fbOtroDia ? 0 : rg.hoy);
  _fbSet('sM', _fbOtroMes ? 0 : rg.este_mes);
  _fbSet('sP', rg.en_proceso);
  _fbSet('sF', rg.finalizados);
  (function(){
    var _aYr = String(new Date().getFullYear());
    var _pm = (fbData && fbData.por_mes) ? fbData.por_mes : {};
    var _totAnioFB = 0;
    Object.keys(_pm).forEach(function(k){
      if (k.indexOf(_aYr + '_') === 0) {
        var v = _pm[k];
        _totAnioFB += (v && typeof v.total === 'number') ? v.total : (typeof v === 'number' ? v : 0);
      }
    });
    _fbSet('sA', _totAnioFB);
  })();
  // Flechas ↑↓, barras de progreso y comparativa mes anterior
  _fbIndicadoresYComparativa(rg, fbData.por_mes);
  // Mostrar panel en vivo
  const wrap = document.getElementById('fbDashWidgets');
  if (wrap) wrap.style.display = '';
  // Badge "En vivo" con punto parpadeante
  const headerBadge = document.getElementById('fbBadgeDash');
  if (headerBadge) {
    headerBadge.style.display = 'inline-flex';
    if (!headerBadge.querySelector('.live-dot')) {
      headerBadge.innerHTML = '<span class="live-dot"></span>En vivo';
    }
  }
  // Timestamp de actualización
  const tsEl = document.getElementById('fbActualizadoHace');
  if (tsEl && rg.ultima_actualizacion) {
    const segs = Math.round((Date.now() - rg.ultima_actualizacion) / 1000);
    tsEl.textContent = 'actualizado ' + (segs < 60 ? segs + 's' : Math.round(segs/60) + ' min') + ' atrás';
  }
  // Dibujar widgets Firebase
  _fbDibujarEmpresa(fbData.por_empresa);
  _fbRenderRankingSup(fbData.por_supervisor);
  _fbDibujarTendencia(fbData.por_mes);
  // Indicadores principales del dashboard (cM, cTendAnual, tbResAnualBody) usando datos Firebase
  _fbDibujarIndicadoresPrincipales(fbData);
}

// Flechas ↑↓, barras de progreso y sección comparativa calculadas desde Firebase por_mes
function _fbIndicadoresYComparativa(rg, porMesFB) {
  // Construir mapa simple { 'YYYY-MM': total } desde Firebase por_mes
  const porMes = {};
  if (porMesFB) {
    // Firebase usa "2026_04" (guión bajo); normalizar a "2026-04" (guión medio) para comparar con hoy()
    Object.entries(porMesFB).forEach(([k, v]) => {
      const normalK = k.replace(/_/g, '-');
      porMes[normalK] = (v && typeof v.total === 'number') ? v.total : (typeof v === 'number' ? v : 0);
    });
  }
  const h = hoy();
  const [anioN, mesN] = h.slice(0, 7).split('-').map(Number);
  const dAnt   = new Date(anioN, mesN - 2, 1);
  const mesAct = h.slice(0, 7);
  const mesAnt = dAnt.getFullYear() + '-' + String(dAnt.getMonth() + 1).padStart(2, '0');
  const valMesAct = porMes[mesAct] !== undefined ? porMes[mesAct] : (rg.este_mes || 0);
  const valMesAnt = porMes[mesAnt] || 0;

  function setArr(id, cur, prev) {
    const el = document.getElementById(id);
    if (!el) return;
    if (cur > prev) { el.textContent = '↑'; el.style.color = '#16a34a'; }
    else if (cur < prev) { el.textContent = '↓'; el.style.color = '#dc2626'; }
    else el.textContent = '';
  }
  function setProg(id, pct) {
    const el = document.getElementById(id);
    if (el) setTimeout(() => { el.style.width = Math.min(pct, 100) + '%'; }, 120);
  }

  // HOY vs promedio diario del mes anterior
  const diasMesAnt = new Date(anioN, mesN - 1, 0).getDate();
  const avgDiario  = valMesAnt / diasMesAnt || 0;
  setArr('sH-arr', rg.hoy || 0, avgDiario);
  setProg('sH-prog', avgDiario > 0 ? ((rg.hoy || 0) / avgDiario) * 100 : 0);

  // ESTE MES vs mes anterior (barra relativa al promedio últimos 3 meses)
  let sum3 = 0;
  for (let i = 1; i <= 3; i++) {
    const d = new Date(anioN, mesN - 1 - i, 1);
    sum3 += porMes[d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')] || 0;
  }
  const avg3 = sum3 / 3 || 1;
  setArr('sM-arr', valMesAct, valMesAnt);
  setProg('sM-prog', (valMesAct / avg3) * 100);

  // TOTAL AÑO vs año anterior
  const anioActStr = String(anioN), anioAntStr = String(anioN - 1);
  const sumAct = Object.entries(porMes).filter(([k]) => k.startsWith(anioActStr)).reduce((s, [, v]) => s + v, 0);
  const sumAnt = Object.entries(porMes).filter(([k]) => k.startsWith(anioAntStr)).reduce((s, [, v]) => s + v, 0);
  if (sumAnt > 0) { setArr('sA-arr', sumAct, sumAnt); setProg('sA-prog', (sumAct / sumAnt) * 100); }

  // PENDIENTES — barra de riesgo sobre total del mes
  const pctP = valMesAct > 0 ? ((rg.en_proceso || 0) / valMesAct) * 100 : 0;
  setProg('sP-prog', pctP);
  const progP = document.getElementById('sP-prog');
  if (progP) setTimeout(() => { progP.style.background = pctP > 30 ? '#dc2626' : '#f97316'; }, 120);

  // ── Sección comparativa mes actual vs anterior ──────────────
  const wrap = document.getElementById('dashComparativa');
  if (!wrap) return;

  function _ind(id, label, actual, anterior) {
    const el = document.getElementById(id);
    if (!el) return;
    if (!anterior) {
      el.innerHTML = `<div style="font-size:9px;color:#94a3b8;font-weight:700;letter-spacing:.5px;text-transform:uppercase">${label}</div><div style="font-size:12px;color:#94a3b8;margin-top:6px">Sin datos anteriores</div>`;
      return;
    }
    const pct = Math.round(((actual - anterior) / anterior) * 100);
    const up  = pct >= 0;
    const col = up ? '#16a34a' : '#dc2626';
    el.innerHTML = `<div style="font-size:9px;color:#94a3b8;font-weight:700;letter-spacing:.5px;text-transform:uppercase">${label}</div>
      <div style="font-size:22px;font-weight:900;color:${col};line-height:1.1;margin-top:4px">${up ? '▲' : '▼'} ${Math.abs(pct)}%</div>
      <div style="font-size:10px;color:var(--gr);margin-top:2px">${anterior} → ${actual}</div>`;
  }

  // HOY vs promedio diario mes anterior
  const elH = document.getElementById('dcH');
  if (elH) {
    const hoyN = rg.hoy || 0;
    if (avgDiario > 0) {
      const pct = Math.round(((hoyN - avgDiario) / avgDiario) * 100);
      const up  = pct >= 0;
      elH.innerHTML = `<div style="font-size:9px;color:#94a3b8;font-weight:700;letter-spacing:.5px;text-transform:uppercase">HOY vs prom. diario ant.</div>
        <div style="font-size:22px;font-weight:900;color:${up ? '#16a34a' : '#dc2626'};line-height:1.1;margin-top:4px">${up ? '▲' : '▼'} ${Math.abs(pct)}%</div>
        <div style="font-size:10px;color:var(--gr);margin-top:2px">prom: ${avgDiario.toFixed(1)}/día</div>`;
    } else {
      elH.innerHTML = `<div style="font-size:9px;color:#94a3b8;font-weight:700;letter-spacing:.5px;text-transform:uppercase">HOY vs prom. diario ant.</div><div style="font-size:12px;color:#94a3b8;margin-top:6px">Sin datos anteriores</div>`;
    }
  }
  _ind('dcM', 'MES vs mes anterior', valMesAct, valMesAnt || null);
  _ind('dcA', `AÑO ${anioN} vs ${anioN - 1}`, sumAct, sumAnt || null);

  // PENDIENTES — ratio sobre mes actual
  const dpEl = document.getElementById('dcP');
  if (dpEl) {
    const total = valMesAct || 1;
    const pct   = Math.round(((rg.en_proceso || 0) / total) * 100);
    const col   = pct > 30 ? '#dc2626' : pct > 15 ? '#f97316' : '#16a34a';
    dpEl.innerHTML = `<div style="font-size:9px;color:#94a3b8;font-weight:700;letter-spacing:.5px;text-transform:uppercase">EN PROCESO / MES ACTUAL</div>
      <div style="font-size:22px;font-weight:900;color:${col};line-height:1.1;margin-top:4px">${pct}%</div>
      <div style="font-size:10px;color:var(--gr);margin-top:2px">${rg.en_proceso || 0} de ${valMesAct} atenciones</div>`;
  }
  wrap.style.display = 'grid';
}

function _fbDibujarEmpresa(porEmpresa) {
  if (!porEmpresa) return;
  _destroyChart('fbEmpresa');
  const el = document.getElementById('cFbEmpresa');
  if (!el) return;
  const rapel   = (porEmpresa.RAPEL   || {}).este_mes || 0;
  const verfrut = (porEmpresa.VERFRUT || {}).este_mes || 0;
  charts.fbEmpresa = new Chart(el, {
    type: 'doughnut',
    data: { labels:['RAPEL','VERFRUT'], datasets:[{ data:[rapel,verfrut], backgroundColor:['#0b1e45','#d9292b'] }] },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: {
        legend:{ position:'bottom' },
        tooltip:{ callbacks:{ label: ctx => ctx.label+': '+ctx.raw+' este mes' } }
      }
    }
  });
}

/* _RANKING_SIN_BS_V1 (03-oct-2026): el personal de Bienestar Social no compite en el
   Ranking de supervisores (inicio y Estadisticas). Para sumar/quitar a alguien: esta lista. */
var RL_FUERA_RANKING = ['mmechato', 'lmorales', 'rfigueroa', 'jsiancas', 'rpalomino', 'dsanchez', 'ovilela', 'jchavez'];
/* _RANKING_SIN_BS_V2: en Firebase la clave es el NOMBRE escrito en la atencion (a veces con
   variantes), no el usuario. Por eso tambien se compara por nombre: los nombres salen de la lista
   de usuarios (CACHE.usuarios o, si no esta, se pide una vez) + los ya conocidos. */
var RL_FUERA_NOMBRES_BASE = ['MURIEL DE LOS MILAGROS MECHATO NAVARRO', 'ROMINA SANCHEZ PALOMINO'];
function _rlNormNom(x) { return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[_\s]+/g, ' ').trim(); }
var _rlNomFuera = null, _rlPidiendoUs = false, _rlUltPorSup = null;
function _rlNombresFuera() {
  var lista = (typeof CACHE !== 'undefined' && CACHE && Array.isArray(CACHE.usuarios)) ? CACHE.usuarios : [];
  if (!_rlNomFuera || (lista.length && !_rlNomFuera._conLista)) {
    var set = {}; RL_FUERA_NOMBRES_BASE.forEach(function (n) { set[_rlNormNom(n)] = 1; });
    lista.forEach(function (u) { if (RL_FUERA_RANKING.indexOf(String(u.usuario || '').toLowerCase().trim()) >= 0 && u.nombre) set[_rlNormNom(u.nombre)] = 1; });
    set._conLista = !!lista.length; _rlNomFuera = set;
  }
  if (!lista.length && !_rlPidiendoUs && typeof apiGet === 'function') {   /* una sola vez: trae la lista y vuelve a pintar el ranking */
    _rlPidiendoUs = true;
    Promise.resolve(apiGet({ action: 'getUsuarios' })).then(function (d) {
      if (d && d.success && Array.isArray(d.data) && d.data.length) {
        if (!CACHE.usuarios) CACHE.usuarios = d.data;
        _rlNomFuera = null;
        if (_rlUltPorSup) _fbRenderRankingSup(_rlUltPorSup);
      }
    }).catch(function () {});
  }
  return _rlNomFuera;
}
function _rlFueraRanking(clave, v) {
  var c = [clave, v && v.usuario, v && v.creadaPor, v && v.registradoPor].map(function (x) { return String(x || '').toLowerCase().trim(); });
  if (c.some(function (x) { return x && RL_FUERA_RANKING.indexOf(x) >= 0; })) return true;
  var nf = _rlNombresFuera();
  return [clave, v && v.nombre].some(function (x) { var n = _rlNormNom(x); return n && nf[n] === 1; });
}
window._rlFueraRanking = _rlFueraRanking;

function _fbRenderRankingSup(porSupervisor) {
  const el  = document.getElementById('fbRankingLista');
  const mes = document.getElementById('fbRankingMes');
  if (!el || !porSupervisor) return;
  if (mes) mes.textContent = 'mes ' + hoy().slice(0,7);
  _rlUltPorSup = porSupervisor;
  /* _RANKING_SIN_BS_V2: el mismo supervisor escrito de dos formas salia dos veces -> se suman por nombre */
  const _unido = {};
  Object.entries(porSupervisor).filter(([k, v]) => !_rlFueraRanking(k, v)).forEach(([k, v]) => {
    const n = _rlNormNom((v && v.nombre) || k);
    if (!_unido[n]) _unido[n] = { nombre: (v && v.nombre) || k, este_mes: 0 };
    _unido[n].este_mes += Number((v && v.este_mes) || 0);
  });
  const sorted = Object.entries(_unido)
    .sort((a,b) => (b[1].este_mes||0) - (a[1].este_mes||0))
    .slice(0, 12);
  if (!sorted.length) { el.innerHTML = '<div style="padding:8px;color:#94a3b8;text-align:center">Sin datos</div>'; return; }
  const maxVal = Math.max(sorted[0][1].este_mes || 1, 1);
  el.innerHTML = sorted.map(([,v],i) => {
    const pct = Math.round(((v.este_mes||0)/maxVal)*100);
    return `<div style="display:flex;align-items:center;gap:7px;padding:4px 0;border-bottom:1px solid #f1f5f9">
      <span style="font-size:10px;color:#94a3b8;width:14px;text-align:center;flex-shrink:0">${i+1}</span>
      <span style="font-size:11px;font-weight:600;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${v.nombre||''}">${v.nombre||'—'}</span>
      <div style="width:60px;height:6px;background:#e2e8f0;border-radius:3px;overflow:hidden;flex-shrink:0">
        <div style="height:100%;width:${pct}%;background:#3b82f6;border-radius:3px;transition:width .5s"></div>
      </div>
      <span style="font-size:11px;font-weight:700;color:#0b1e45;width:22px;text-align:right;flex-shrink:0">${v.este_mes||0}</span>
    </div>`;
  }).join('');
}

// ── Indicadores principales del dashboard para admins (cM, cTendAnual, tbResAnualBody) ──
// Llamado desde _fbAplicarEstadisticasFirebase cuando CACHE.atenciones está vacío (lazy admin)
function _fbDibujarIndicadoresPrincipales(fbData) {
  if (!fbData) return;
  const porMesFB  = fbData.por_mes;
  const porAnioFB = fbData.por_anio;
  const LBS_MES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

  // Normalizar claves Firebase "2026_04" → "2026-04" → { 'YYYY-MM': total }
  const porMesNorm = {};
  if (porMesFB) {
    Object.entries(porMesFB).forEach(([k, v]) => {
      const nk = k.replace(/_/g, '-');
      porMesNorm[nk] = (v && typeof v.total === 'number') ? v.total : (typeof v === 'number' ? v : 0);
    });
  }

  // 1. cM — Atenciones últimos 6 meses
  _destroyChart('m');
  const elM = document.getElementById('cM');
  if (elM && Object.keys(porMesNorm).length) {
    const hoyD = new Date();
    const ultimos6 = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(hoyD.getFullYear(), hoyD.getMonth() - i, 1);
      ultimos6.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
    }
    charts.m = new Chart(elM, {
      type: 'bar',
      data: {
        labels: ultimos6.map(k => LBS_MES[parseInt(k.split('-')[1]) - 1] || k),
        datasets: [{ label: 'Atenciones', data: ultimos6.map(k => porMesNorm[k] || 0), backgroundColor: '#3b82f6', borderRadius: 5 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { maxTicksLimit: 8 } } } }
    });
    console.log('[FB-indicadores] cM dibujado | últimos 6:', ultimos6.map(k => k + ':' + (porMesNorm[k] || 0)).join(', '));
  }

  // 2. cTendAnual — Tendencia anual: sumar totales por año desde por_mes
  _destroyChart('tendAnual');
  const elT = document.getElementById('cTendAnual');
  if (elT && Object.keys(porMesNorm).length) {
    const porAnioCalc = {};
    Object.entries(porMesNorm).forEach(([k, v]) => {
      const anio = k.substring(0, 4);
      if (/^\d{4}$/.test(anio)) porAnioCalc[anio] = (porAnioCalc[anio] || 0) + v;
    });
    const anios = Object.keys(porAnioCalc).sort();
    charts.tendAnual = new Chart(elT, {
      type: 'line',
      data: {
        labels: anios,
        datasets: [{ label: 'Total anual', data: anios.map(y => porAnioCalc[y]), borderColor: '#0b1e45', backgroundColor: 'rgba(11,30,69,0.1)', tension: 0.4, fill: true, pointRadius: 5 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { autoSkip: false, maxRotation: 0, minRotation: 0, callback: function (v) { return String(this.getLabelForValue(v)); } } }, y: { beginAtZero: true } } }   /* _TENDANUAL_ETIQUETAS_V1 (31-oct): años completos, sin recorte */
    });
    console.log('[FB-indicadores] cTendAnual dibujado | años:', anios.join(', '));
  }

  // 3. tbResAnualBody — Resumen por año
  const tbody = document.getElementById('tbResAnualBody');
  if (!tbody) return;

  // Preferir por_anio de Firebase (tiene RAPEL/VERFRUT/en_proceso/finalizados)
  if (porAnioFB && Object.keys(porAnioFB).length) {
    const anios = Object.keys(porAnioFB)
      .map(k => ({ key: k, anio: k.replace(/^a/, '') }))
      .filter(x => x.anio && x.anio.length === 4)
      .sort((a, b) => b.anio.localeCompare(a.anio));
    tbody.innerHTML = anios.map(({ key, anio }) => {
      const d   = porAnioFB[key] || {};
      const tot = d.total       !== undefined ? d.total       : '—';
      const rap = d.rapel       !== undefined ? d.rapel       : '—';
      const vrf = d.verfrut     !== undefined ? d.verfrut     : '—';
      const pro = d.en_proceso  !== undefined ? d.en_proceso  : '—';
      const fin = d.finalizados !== undefined ? d.finalizados : '—';
      return `<tr style="border-bottom:1px solid #e2e8f0">
        <td style="padding:7px 10px;font-weight:700">${anio}</td>
        <td style="padding:7px 10px;text-align:center;font-weight:800;color:#0b1e45">${tot}</td>
        <td style="padding:7px 10px;text-align:center;color:#0b1e45">${rap}</td>
        <td style="padding:7px 10px;text-align:center;color:#d9292b">${vrf}</td>
        <td style="padding:7px 10px;text-align:center;color:#f97316">${pro}</td>
        <td style="padding:7px 10px;text-align:center;color:#22c55e">${fin}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:10px;color:#64748b">Sin datos</td></tr>';
    console.log('[FB-indicadores] tbResAnualBody (por_anio):', anios.map(x => x.anio).join(', '));
  } else if (Object.keys(porMesNorm).length) {
    // Fallback: calcular desde por_mes si por_anio no existe en Firebase
    const porAnioCalc2 = {};
    if (porMesFB) {
      Object.entries(porMesFB).forEach(([k, v]) => {
        const nk = k.replace(/_/g, '-');
        const anio = nk.substring(0, 4);
        if (!anio || anio.length !== 4) return;
        if (!porAnioCalc2[anio]) porAnioCalc2[anio] = { total: 0, rapel: 0, verfrut: 0 };
        porAnioCalc2[anio].total   += (v && typeof v.total   === 'number') ? v.total   : 0;
        porAnioCalc2[anio].rapel   += (v && typeof v.rapel   === 'number') ? v.rapel   : 0;
        porAnioCalc2[anio].verfrut += (v && typeof v.verfrut === 'number') ? v.verfrut : 0;
      });
    }
    const anios = Object.keys(porAnioCalc2).sort().reverse();
    tbody.innerHTML = anios.map(y => {
      const d = porAnioCalc2[y];
      return `<tr style="border-bottom:1px solid #e2e8f0">
        <td style="padding:7px 10px;font-weight:700">${y}</td>
        <td style="padding:7px 10px;text-align:center;font-weight:800;color:#0b1e45">${d.total}</td>
        <td style="padding:7px 10px;text-align:center;color:#0b1e45">${d.rapel || '—'}</td>
        <td style="padding:7px 10px;text-align:center;color:#d9292b">${d.verfrut || '—'}</td>
        <td style="padding:7px 10px;text-align:center;color:#f97316">—</td>
        <td style="padding:7px 10px;text-align:center;color:#22c55e">—</td>
      </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:10px;color:#64748b">Sin datos</td></tr>';
    console.log('[FB-indicadores] tbResAnualBody (fallback por_mes):', anios.join(', '));
  }
}

function _fbDibujarTendencia(porMes) {
  if (!porMes) return;
  _destroyChart('fbTend');
  const el = document.getElementById('cFbTendencia');
  if (!el) return;
  // Normalizar claves Firebase "2026_04" → "2026-04"
  const porMesNorm = {};
  Object.entries(porMes).forEach(([k, v]) => { porMesNorm[k.replace(/_/g, '-')] = v; });
  // Construir los últimos 6 meses desde hoy
  const hoyD = new Date();
  const ultimos6 = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(hoyD.getFullYear(), hoyD.getMonth() - i, 1);
    ultimos6.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
  }
  const lbs = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const lm  = ultimos6.map(k => lbs[parseInt(k.split('-')[1]) - 1] || k);
  charts.fbTend = new Chart(el, {
    type: 'bar',
    data: {
      labels: lm,
      datasets: [
        { label:'RAPEL',   data: ultimos6.map(k => (porMesNorm[k] || {}).rapel   || 0), backgroundColor:'#0b1e45', borderRadius:4 },
        { label:'VERFRUT', data: ultimos6.map(k => (porMesNorm[k] || {}).verfrut || 0), backgroundColor:'#d9292b', borderRadius:4 }
      ]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ position:'bottom' } },
      scales:{ y:{ beginAtZero:true, ticks:{ maxTicksLimit:8 } } }
    }
  });
}

// Iniciar escucha de estadísticas con reintentos hasta que el módulo Firebase esté listo
function _fbIniciarEscuchaEstadisticasConRetry(intentos) {
  if (window._fbEstIniciado) { console.log('[Firebase] escucha /estadisticas ya activa — ignorando llamada duplicada'); return; }
  if (typeof window._fbSuscribirEstadisticas === 'function') {
    window._fbEstIniciado = true;
    window._fbSuscribirEstadisticas(function(data) {
      if (data) {
        console.log('[Firebase] Estadísticas actualizadas en tiempo real');
        _fbAplicarEstadisticasFirebase(data);
      }
    });
    console.log('[Firebase] Escucha /estadisticas iniciada');
  } else if (intentos > 0) {
    setTimeout(() => _fbIniciarEscuchaEstadisticasConRetry(intentos - 1), 700);
  } else {
    console.warn('[Firebase] _fbSuscribirEstadisticas no disponible tras reintentos');
  }
}


// ─── SSO al Portal Bienestar Social ──────────────────────────────
function _irBienestar() {
  try {
    // Si el login RL ya obtuvo una sesión de Bienestar CON token, usarla tal cual
    try {
      var _bsSes = JSON.parse(localStorage.getItem('bienestarSocialAuth') || 'null');
      if (_bsSes && _bsSes.token && String(_bsSes.usuario).toLowerCase() === String(USER.usuario).toLowerCase()) {
        window.location.href = 'https://sistemarrll.com/sistema-rl-verfrut/frontend/bienestar/portal.html';
        return;
      }
    } catch(_eTok) {}
    // Fallback (sin token): sesión local — el usuario verá el login de Bienestar una vez
    const userBienestar = {
      usuario: USER.usuario,
      nombre: USER.nombre || USER.usuario,
      correo: USER.correo || '',
      rol: USER.rol,
      sector: USER.sector || '',
      empresa: USER.empresa || '',
      cargo: USER.cargo || '',
      permisos: (function(){
        var u = String(USER.usuario || '').toLowerCase().trim();
        var esAdminLocal = (typeof ROLES_VER_TODO !== 'undefined') && ROLES_VER_TODO.includes(USER.rol);
        if (esAdminLocal) {
          return {quejas: true, accidentes: true, hostigamiento: true, subsidios: true, rendiciones: true, panel: true, estadisticas: true};
        }
        // Matriz de permisos Bienestar (mantener igual que la hoja Usuarios de Bienestar)
        return {
          quejas:        ['rfigueroa','tvera','lmorales','dreyna'].indexOf(u) >= 0,
          accidentes:    ['rfigueroa','tvera','lmorales','dreyna','cbecerra','cbeserra','mmechato','nestrada'].indexOf(u) >= 0,
          hostigamiento: ['rfigueroa','tvera','dreyna'].indexOf(u) >= 0,
          subsidios:     ['rfigueroa','tvera','lmorales','dreyna'].indexOf(u) >= 0,
          rendiciones:   false,
          panel:         ['rfigueroa','tvera','lmorales','dreyna'].indexOf(u) >= 0,
          estadisticas:  false
        };
      })(),
      timestamp: Date.now(),
      source: 'sistema-rl-verfrut'
    };
    localStorage.setItem('bienestarSocialAuth', JSON.stringify(userBienestar));
    window.location.href = 'https://sistemarrll.com/sistema-rl-verfrut/frontend/bienestar/portal.html';
  } catch (e) {
    console.error('[_irBienestar] error:', e);
    appAlert('Error al acceder al sistema Bienestar: ' + e.message);
  }
}

function ir(id,btn){
  // Cerrar sidebar en móvil
  const sb=document.getElementById('sb');
  const ov=document.getElementById('overlaySb');
  if(sb) sb.classList.remove('open');
  if(ov) ov.classList.remove('on');
  // Cambiar sección en el siguiente frame — el navegador pinta el clic antes de procesar
  requestAnimationFrame(() => {
    const prevSec=document.querySelector('.sec.on');
    // BUG1: guardar filtros y scroll al salir de atenciones
    if (prevSec && prevSec.id === 'sec-atenciones') {
      _atSavedState = {
        q:   (document.getElementById('fAQ')  ||{}).value || '',
        e:   (document.getElementById('fAE')  ||{}).value || '',
        emp: (document.getElementById('fAEmp')||{}).value || '',
        m:   (document.getElementById('fAM')  ||{}).value || '',
        scroll: window.scrollY || document.documentElement.scrollTop || 0
      };
    }
    if(prevSec) prevSec.classList.remove('on');
    // Limpiar auto-refresh si salimos de solicitudes
    if(prevSec && prevSec.id === 'sec-solicitudes') clearInterval(_accesosTempInterval);
    const prevNi=document.querySelector('.ni.on');
    if(prevNi) prevNi.classList.remove('on');
    const sec=document.getElementById('sec-'+id);
    if(sec) sec.classList.add('on');
    if(btn) btn.classList.add('on');
    const ts={dashboard:'MI DASHBOARD',atenciones:'MIS ATENCIONES',trabajadores:'BUSCAR TRABAJADOR',visitas:'VISITAS DE CAMPO',solicitudes:'SOLICITUDES DE EDICIÓN',consulta:'CONSULTA POR DNI',resumen:'RESUMEN GENERAL',correo:'ENVIAR REPORTE',usuarios:'GESTIÓN USUARIOS',fusiones:'FUSIONES DE BUSES',estadisticas:'ESTADÍSTICAS ADMIN',casos:'REGISTRO DE CASOS'};
    const tbT=document.getElementById('tbT');
    if(tbT) tbT.textContent=ts[id]||id.toUpperCase();
    // Diferir carga al tick siguiente para que el navegador pinte la sección primero
    setTimeout(() => {
      if(id==='visitas') _restaurarFiltros('visitas', ['vFiltroEmp','vFiltroMes','vFiltroSup']);
      if(id==='casos')   _restaurarFiltros('casos',   ['cFiltroEmp','cFiltroMotivo','cFiltroSup']);
      if(id==='atenciones') {
        if(CACHE.atenciones && CACHE.atenciones.length > 0) {
          // Restaurar desde CACHE inmediatamente, sin llamar API — solo las de hoy
          atTodas = CACHE.atenciones.filter(a => a.fecha_atencion === hoy());
          sv('fAQ',  _atSavedState.q);
          sv('fAE',  _atSavedState.e);
          sv('fAEmp',_atSavedState.emp);
          sv('fAM',  _atSavedState.m);
          filtrarAt();
          setTimeout(() => window.scrollTo(0, _atSavedState.scroll), 50);
        } else {
          cargarAtenciones();
        }
      }
      if(id==='visitas'      && !visitasData.length)        cargarVisitas();
      if(id==='solicitudes') {
        cargarSolicitudes(); // siempre renderiza (usa CACHE internamente si existe)
        // Auto-refresh accesos temporales cada 2 min
        clearInterval(_accesosTempInterval);
        _accesosTempInterval = setInterval(() => {
          _accesosTempData = [];
          if(document.getElementById('tabAcceso').style.display !== 'none') cargarAccesosTem(true);
          cargarBadgeSolicitudes();
        }, 120000);
      }
      if(id==='fusiones'     && !_fusionesData.length)      cargarFusiones();
      if(id==='casos') {
        // Solo admins ven 'Indicadores de Cumplimiento'
        var _bCump = document.getElementById('btnCumplimientoCasos');
        if(_bCump){ _bCump.style.display = (ROLES_ADMIN.includes(USER.rol)||ROLES_ADMIN2.includes(USER.rol)) ? '' : 'none'; }
        cargarMotivosCasos(); if(!casosData.length) cargarCasos();
      }
      if(id==='usuarios')                                   cargarUs();
    }, 0);
    // Redibujar gráficos al volver al dashboard
    if(id==='dashboard') {
      setTimeout(() => {
        if(charts.m) { charts.m.resize(); }
        if(charts.e) { charts.e.resize(); }
        if(!charts.m && typeof cargarStats === 'function') cargarStats();
        if(!CACHE.historialAtenciones) cargarHistorialCompleto();
      }, 50);
      // Si el cache es viejo (>10 min), refrescar en background silenciosamente
      if (Date.now() - CACHE_TS > CACHE_TTL) {
        refrescarEnBackground().then(() => { cargarStats(); });
      }
    }
  });
}
function abrir(id){const el=document.getElementById(id);if(!el){console.warn('[abrir] elemento no encontrado:',id);return;}window._rlZ=(window._rlZ||300)+1;el.style.zIndex=window._rlZ;el.classList.add('on');}   /* _CAPAS_V1 (27-set): el ultimo formulario abierto queda ENCIMA (antes 'Eliminar caso' se abria detras del caso) */
function cerrar(id){const el=document.getElementById(id);if(!el){console.warn('[cerrar] elemento no encontrado:',id);return;}el.classList.remove('on');}
function logout(){
  sessionStorage.removeItem('accesoTemporal');
  sessionStorage.removeItem('banner_acceso_temporal');
  sessionStorage.clear();
  localStorage.removeItem('rl_session');
  location.href='../../index.html';
}

function iniciarCountdownAcceso() {
  if (window.__RL_HORARIO_V2__) return;   /* _SESION_HORARIO_V2 (02-oct): presencia.js avisa solo al final (15/5 min) y cierra; sin recuadro fijo */
  const raw = sessionStorage.getItem('accesoTemporal');
  if (!raw) return;
  let acceso;
  try { acceso = JSON.parse(raw); } catch(e) { return; }
  if (!acceso || !acceso.activo || !acceso.expiraEn) return;

  let indicador = document.getElementById('countdown-acceso');
  if (!indicador) {
    indicador = document.createElement('div');
    indicador.id = 'countdown-acceso';
    indicador.style.cssText = 'position:fixed;top:70px;right:20px;background:#fef3c7;color:#92400e;padding:10px 16px;border-radius:8px;font-size:13px;font-weight:700;z-index:9999;box-shadow:0 4px 12px rgba(0,0,0,.15);cursor:default';
    document.body.appendChild(indicador);
  }

  const intervalo = setInterval(async () => {
    const restanteMs = acceso.expiraEn - Date.now();
    if (restanteMs <= 0) {
      clearInterval(intervalo);
      sessionStorage.removeItem('accesoTemporal');
      if (indicador.parentNode) indicador.remove();
      await appAlert('⏰ Tu acceso temporal ha expirado. Serás desconectado.');
      logout();
      return;
    }
    const h = Math.floor(restanteMs / 3600000);
    const m = Math.floor((restanteMs % 3600000) / 60000);
    const s = Math.floor((restanteMs % 60000) / 1000);
    indicador.textContent = '⏱️ Acceso temporal: ' + (h > 0 ? h + 'h ' : '') + m + 'm ' + s + 's';
  }, 1000);
}
window.addEventListener('beforeunload', () => { clearTimeout(dniTO); clearTimeout(_estTimer); });

// ── Búsqueda global (topbar) ──
let _globalTO;
function busquedaGlobal(q) {
  clearTimeout(_globalTO);
  const panel = document.getElementById('globalResults');
  console.log('[BUSQUEDA-GLOBAL] q="' + q + '" | panel encontrado:', !!panel, '| CACHE.atenciones:', (CACHE.atenciones||[]).length, '| CACHE.casos:', (CACHE.casos||[]).length, '| CACHE.visitas:', (CACHE.visitas||[]).length);
  if (!panel) return;
  if (q.length < 3) { panel.style.display = 'none'; return; }
  _globalTO = setTimeout(() => {
    const ql = q.toLowerCase();
    const grupos = { 'Atención':[], 'Caso':[], 'Visita':[] };

    // Atenciones — nombre o DNI
    (CACHE.atenciones || []).forEach(a => {
      if (grupos['Atención'].length >= 5) return;
      if (String(a.nombre||'').toLowerCase().includes(ql) || String(a.dni||'').includes(q)) {
        grupos['Atención'].push({
          icono:'🩺', color:'#0b1e45',
          titulo: `N°${a.nro} · ${a.nombre||'—'} · DNI ${a.dni||'—'}`,
          sub:    `${a.fecha_atencion||''} · ${a.empresa||''} · ${a.estado||''}`
        });
      }
    });

    // Casos — nombre o DNI
    (CACHE.casos || []).forEach(c => {
      if (grupos['Caso'].length >= 5) return;
      if (String(c.nombre||'').toLowerCase().includes(ql) || String(c.dni||'').includes(q)) {
        grupos['Caso'].push({
          icono:'⚖️', color:'#d9292b',
          titulo: `${c.nombre||'—'} · DNI ${c.dni||'—'}`,
          sub:    `${c.motivo||''} · ${c.supervisor||''} · ${c.empresa||''}`
        });
      }
    });

    // Visitas — supervisor o fundo
    (CACHE.visitas || []).forEach(v => {
      if (grupos['Visita'].length >= 5) return;
      if (String(v.supervisor||'').toLowerCase().includes(ql) || String(v.fundo||'').toLowerCase().includes(ql)) {
        grupos['Visita'].push({
          icono:'🏕️', color:'#7c3aed',
          titulo: `${v.supervisor||'—'} · ${v.fundo||'—'}`,
          sub:    `${v.fecha_reg||''} · ${v.empresa||''} · ${v.estado||''}`
        });
      }
    });

    const total = grupos['Atención'].length + grupos['Caso'].length + grupos['Visita'].length;
    if (!total) {
      panel.innerHTML = `<div style="padding:12px 16px;color:#64748b;text-align:center">Sin resultados para "${q}"</div>`;
    } else {
      panel.innerHTML = Object.entries(grupos)
        .filter(([,items]) => items.length)
        .map(([tipo, items]) =>
          `<div style="padding:5px 12px 3px;background:#f8fafc;font-size:10px;font-weight:700;color:#64748b;letter-spacing:.5px;border-bottom:1px solid #e2e8f0">${items[0].icono} ${tipo}s</div>` +
          items.map(r =>
            `<div style="padding:8px 14px;border-bottom:1px solid #f1f5f9">
              <div style="font-weight:600;color:${r.color};font-size:12px">${r.titulo}</div>
              <div style="font-size:11px;color:#94a3b8;margin-top:1px">${r.sub}</div>
            </div>`
          ).join('')
        ).join('');
    }
    panel.style.display = 'block';
  }, 200);
}

// ── Atajos de teclado ──
document.addEventListener('keydown', function(e) {
  const tag = document.activeElement ? document.activeElement.tagName : '';
  const enInput = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT');

  // Enter en campo DNI → ejecutar búsqueda
  if (e.key === 'Enter' && document.activeElement && document.activeElement.id === 'at_dni') {
    e.preventDefault();
    buscarDniBtn();
    return;
  }

  // Escape → cerrar modal visible más reciente
  if (e.key === 'Escape') {
    const modales = [...document.querySelectorAll('.ov.on')];
    if (modales.length) {
      e.preventDefault();
      modales[modales.length - 1].classList.remove('on');
    }
    return;
  }

  // Ctrl+N → Nueva Atención (solo fuera de campos de texto)
  if (e.ctrlKey && e.key === 'n' && !enInput) {
    e.preventDefault();
    abrirAt();
    return;
  }

  // Ctrl+B → Ir a Buscar Trabajador
  if (e.ctrlKey && e.key === 'b' && !enInput) {
    e.preventDefault();
    const btnTrab = document.querySelector('.ni[onclick*="trabajadores"]');
    if (btnTrab) btnTrab.click();
    return;
  }
});
function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):'';}
function v(id){const el=document.getElementById(id);return el?el.value:'';}
function sv(id,val){const el=document.getElementById(id);if(el)el.value=val;}
function esc(s){return String(s||'').replace(/'/g,"\\'").replace(/"/g,'&quot;');}
function hoy() {
  const ahora = new Date();
  // Forzar zona Lima (UTC-5)
  const limaOffset = -5 * 60;
  const localOffset = ahora.getTimezoneOffset();
  const limaDate = new Date(ahora.getTime() + (localOffset + limaOffset) * 60000);
  const yyyy = limaDate.getFullYear();
  const mm = String(limaDate.getMonth() + 1).padStart(2, '0');
  const dd = String(limaDate.getDate()).padStart(2, '0');
  return yyyy + '-' + mm + '-' + dd;
}
function fmtF(f){if(!f)return '';return String(f).split('T')[0];}
function fmtFLargo(f){if(!f)return '';const [y,m,d]=f.split('-');const ms=['','enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];return `${parseInt(d)} de ${ms[parseInt(m)]} de ${y}`;}
function empC(e){const m={RAPEL:'brap',VERFRUT:'bver',AMBAS:'bam'};return m[String(e||'').toUpperCase()]||'bam';}
function estC(e){const s=String(e||'').toUpperCase();return s==='EN PROCESO'?'bpr':s==='FINALIZADO'?'brs':'bp';}
// _MODAL_KEEP_OPEN_V1 (04/jun/2026): Modales NO se cierran al click fuera (evita pérdida de datos). Cierre solo con ❌, Cancelar o ESC.
// document.addEventListener('click', e=>{ if(e.target.classList.contains('ov')) e.target.classList.remove('on'); });

// ============================================================
// MÓDULO VISITAS DE CAMPO
// ============================================================
