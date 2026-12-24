/* _NUCLEO_PARTES_V1 (24-dic-2026): parte 3 de 5 de 04-nucleo-dashboard.js (lineas 4295-6435 del original, sin cambios). Se cargan en el mismo lugar y orden; interruptor localStorage.rl_nucleo_partes='off' vuelve al archivo unico. */
var _atCur = { t: null, en: 0 };
/* _AT_AMBAS_BS_V1 (24-dic-2026): para estadisticas y graficos, sin las atenciones de RR.LL. que un admin de Bienestar ve solo en la lista de Atenciones.
   Las demas atenciones no traen area_registro: pasan igual que siempre. */
function _atMiArea(l) { return Array.isArray(l) ? l.filter(function (a) { return !a || a.area_registro !== 'RRLL'; }) : l; }
function _atCambiosPedir(desdeIso, extra, lim) {
  var u = AZURE_FN_BASE + '/atenciones?limit=' + (lim || 1000) + '&page=1&cambiosDesde=' + encodeURIComponent(desdeIso) + (extra || '') + (window._rlAtAmbasBs ? '&ambas_areas=1' : '');   /* _AT_AMBAS_BS_V1 */
  try { if (typeof AZURE_FN_KEY_ATLIST !== 'undefined' && AZURE_FN_KEY_ATLIST) u += '&code=' + encodeURIComponent(AZURE_FN_KEY_ATLIST); } catch (e) {}
  var c = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  var t = setTimeout(function () { try { c && c.abort(); } catch (e) {} }, 15000);
  return fetch(u, c ? { signal: c.signal } : undefined).then(function (r) {
    clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
  }, function (e) { clearTimeout(t); throw e; });
}
/* Devuelve: arreglo (puede venir vacio = nada nuevo) o null = hacer la carga completa */
async function _atCambios(esAdmin) {
  if (typeof AZURE_FN_BASE === 'undefined' || !USER || !USER.usuario) return null;
  if (!_atCur.t || (Date.now() - _atCur.en) > 30 * 60 * 1000) {
    _atCur.t = null;
    try { var j0 = await _atCambiosPedir('2999-01-01T00:00:00Z', '', 1); if (j0 && j0.success && j0.ahora) { _atCur.t = j0.ahora; _atCur.en = Date.now(); } } catch (e) {}
    return null;   // la carga completa la hace quien llama (despues de tomar la hora)
  }
  var desde = new Date(Date.parse(_atCur.t) - 120000).toISOString();
  var nombre = String(USER.nombre || '').trim(), usuario = String(USER.usuario || '').trim();
  var extras = esAdmin ? [''] : (nombre ? ['&supervisor=' + encodeURIComponent(nombre)] : []).concat(['&usuario=' + encodeURIComponent(usuario)]);
  try {
    var rs = await Promise.all(extras.map(function (x) { return _atCambiosPedir(desde, x); }));
    var malo = rs.some(function (j) { return !j || !j.success || !j.ahora || Number(j.total || 0) > (j.data || []).length; });
    if (malo) { _atCur.t = null; return null; }
    var visto = {}, out = [];
    rs.forEach(function (j) {
      (j.data || []).forEach(function (a) {
        if (!a) return;
        ['fecha_atencion', 'fecha_inicio_periodo', 'fecha_termino_periodo', 'fecha_inicio_doc', 'fecha_termino_doc', 'fecha_registro', 'fecha_creacion']
          .forEach(function (f) { if (a[f]) a[f] = String(a[f]).slice(0, 10); });
        var k = a.nro != null ? 'n' + a.nro + '|' + String(a.dni || '') : 'i' + a.id;
        if (visto[k]) return; visto[k] = 1; out.push(a);
      });
    });
    try { if (typeof window._filtrarEliminadas === 'function') out = window._filtrarEliminadas(out) || out; } catch (eF) {}
    _atCur.t = rs.map(function (j) { return j.ahora; }).sort()[0];
    _atCur.en = Date.now();
    return out;
  } catch (e) { _atCur.t = null; return null; }
}
window._atCambios = _atCambios;

var _refAtEnCurso = null;
async function refrescarAtencionesHoy(motivo) {
  if (_refAtEnCurso) return _refAtEnCurso;
  _refAtEnCurso = (async function () {
    var t0 = Date.now();
    var esAdmin = ROLES_VER_TODO.includes(USER.rol);
    var frescos = null;
    try {
      var _inc = null;
      try { _inc = await _atCambios(esAdmin); } catch (eI) { _inc = null; }   /* _AT_CAMBIOS_V1: solo lo que cambio */
      if (_inc) {
        if (!_inc.length) return false;   // Azure respondio: no hay nada nuevo
        frescos = _inc;
      }
      if (!frescos && esAdmin && typeof window._azAtencionesRango === 'function') {
        try { if (window._azLimpiarCache) window._azLimpiarCache(); } catch (e) {}
        frescos = await window._azAtencionesRango(_azHaceDias(2));
        if (Array.isArray(frescos) && !frescos.length) return false;   /* _REFRESCO_AZURE_V2: Azure respondio, no hay nada nuevo */
        if (frescos && frescos.length) {
          var _fld = ['fecha_atencion','fecha_inicio_periodo','fecha_termino_periodo','fecha_inicio_doc','fecha_termino_doc','fecha_registro','fecha_creacion'];
          frescos.forEach(function (a) { _fld.forEach(function (c) { if (a[c]) a[c] = String(a[c]).slice(0, 10); }); });
        }
      }
      if (!frescos && !esAdmin && typeof window._azAtencionesSup === 'function') {   /* _AT_SUP_AZURE_V1 */
        try { frescos = await window._azAtencionesSup(2, true); } catch (eS) { frescos = null; }
        if (frescos && !frescos.length) return false;   // Azure respondio: no hay nada nuevo, no se molesta a la hoja
      }
      if (!frescos || !frescos.length) {
        var _emp = esAdmin ? '' : (USER.empresa || '');
        var d = await apiGet({ action:'getAtencionesOptimizado', usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol:USER.rol, empresa:_emp });
        if (d && d.success && Array.isArray(d.data)) frescos = d.data;
      }
    } catch (e) {
      console.warn('[refrescarAtencionesHoy] sin datos frescos (' + (motivo||'') + '):', e && e.message);
    }
    if (!frescos || !frescos.length) return false;

    // Fusionar por N°: lo del servidor manda; lo local que aun no llego se conserva.
    var base = Array.isArray(CACHE.atenciones) ? CACHE.atenciones : [];
    var porNro = {};
    base.forEach(function (a) { if (a && a.nro != null) porNro[String(a.nro)] = a; });
    var nuevos = 0, actualizados = 0;
    frescos.forEach(function (f) {
      if (!f || f.nro == null) return;
      var k = String(f.nro);
      if (porNro[k]) {
        // Completar sin borrar: si el servidor trae vacio un campo que ya teniamos, se conserva.
        Object.keys(f).forEach(function (c) {
          var v = f[c];
          if (v !== null && v !== undefined && String(v) !== '') porNro[k][c] = v;
        });
        actualizados++;
      } else {
        porNro[k] = f; base.push(f); nuevos++;
      }
    });
    CACHE.atenciones = base;
    CACHE_TS = Date.now();
    try { guardarCacheLS(); } catch (e) {}

    atTodas = base.filter(function (a) { return a.fecha_atencion === hoy(); });
    var sec = document.getElementById('sec-atenciones');
    if (sec && sec.classList.contains('on')) {
      try { filtrarAt(); } catch (e) { renderAt(atTodas); }
    }
    console.log('[refrescarAtencionesHoy] ' + (motivo||'') + ' → ' + nuevos + ' nuevo(s), ' +
                actualizados + ' actualizado(s), hoy: ' + atTodas.length + ' | ' + (Date.now() - t0) + 'ms');
    return true;
  })().finally(function () { _refAtEnCurso = null; });
  return _refAtEnCurso;
}
window.refrescarAtencionesHoy = refrescarAtencionesHoy;

/* Despues de guardar: el servidor tarda unos segundos en dejar el registro en
   Azure/hoja, asi que se reintenta en 3 tandas. Si en la primera ya vino, las
   siguientes solo confirman. */
function _programarRefrescoTrasGuardar() {
  [2500, 7000, 15000].forEach(function (ms) {
    setTimeout(function () { refrescarAtencionesHoy('post-guardado ' + ms + 'ms'); }, ms);
  });
}

/* Red de seguridad: mientras la pestaña este visible y se este viendo
   "Mis Atenciones", se refresca solo cada 90 s (Firebase sigue siendo el
   disparador principal; esto cubre cuando Firebase no avisa). */
setInterval(function () {
  try {
    if (document.visibilityState !== 'visible') return;
    var sec = document.getElementById('sec-atenciones');
    if (!sec || !sec.classList.contains('on')) return;
    if (!USER || !USER.usuario) return;
    refrescarAtencionesHoy('auto 3min');
  } catch (e) {}
}, 180 * 1000);   /* _STATS_FRENO_V2 (01-oct): 3 min (antes 90 s) — Firebase sigue avisando al instante */

function renderAt(lista) {
  const tb=document.getElementById('tbAt');
  if(!lista.length){tb.innerHTML='<tr><td colspan="22" class="empty">No hay atenciones registradas</td></tr>';return;}
  const esSup = ROLES_SUP.includes(USER.rol);
  tb.innerHTML = '<tr><td colspan="22" class="empty">⏳ Cargando tabla...</td></tr>';
  setTimeout(() => {
    tb.innerHTML=lista.map(a=>{
      const esDueno = a.supervisor===(USER.nombre||USER.usuario) || a.supervisor===USER.usuario;
      const _otraAr = a.area_registro === 'RRLL';   /* _AT_AMBAS_BS_V1: atencion de RR.LL. que ve un admin de Bienestar: solo lectura */
      const puedeMod = (!esSup || esDueno) && !_otraAr;
      return `<tr>
        <td>${a.nro||''}</td>
        <td>${fmtF(a.fecha_atencion)}</td>
        <td>${a.hora_inicio||''}</td>
        <td>${a.hora_termino||''}</td>
        <td><strong>${a.dni||''}</strong></td>
        <td>${escH(a.nombre)}</td>
        <td>${a.celular||''}</td>
        <td><span class="bg ${empC(a.empresa)}">${a.empresa||''}</span>${_otraAr ? ' <span style="background:#dbeafe;color:#1e3a8a;border-radius:5px;padding:1px 6px;font-size:10.5px;font-weight:700" title="Atención registrada por RR.LL. (solo lectura)">RR.LL.</span>' : ''}</td>
        <td>${a.fundo||''}</td><td>${a.ruta||''}</td><td>${a.codigo||''}</td>
        <td>${a.detalle_documento||''}</td>
        <td>${a.tipo_licencia||''}</td>
        <td>${a.fecha_inicio_doc||''}</td>
        <td>${a.fecha_termino_doc||''}</td>
        <td style="text-align:center;font-weight:700">${a.dias_transcurridos||''}</td>
        <td>${_chipSubsidio(a.alerta_subsidio)}</td>
        <td><span class="bg ${estC(a.estado)}">${a.estado||''}</span></td>
        <td>${a.nro_licencia||''}</td>
        <td>${a.parentesco||''}</td>
        <td style="max-width:200px;font-size:11px;white-space:normal">${escH(a.observaciones)}</td>
        <td>
          <button class="btn-a bv" onclick="verDet('${a.nro}','at')">Ver</button>
          ${puedeMod?`<button class="btn-a be" onclick="editarAt('${a.nro}')">✏️</button>`:''}
          ${(puedeMod&&a.id&&window._remitirBoton)?window._remitirBoton(a):''}   <!-- _KPI_A2_V1: Remitido a (area + fecha/hora) -->
          ${(String(a.estado||'').toUpperCase()==='EN PROCESO'&&String(a.celular||'').replace(/\D/g,'').length>=9)?`<button class="btn-a" style="background:#25d366;color:#fff;border-color:#25d366" title="Enviar recordatorio por WhatsApp" onclick="recordarWhatsApp('${a.nro}')">📲</button>`:''}
          ${_otraAr ? '' : `<button class="btn-a bd" onclick="eliminarAt('${a.nro}')" title="Eliminar este registro">🗑️</button>`}
        </td>
      </tr>`;
    }).join('');
  }, 0);
}

function filtrarAt() {
  const q=v('fAQ').toLowerCase(), e=v('fAE'), emp=v('fAEmp'), m=v('fAM');
  // ⭐ Sin filtros: vista por defecto (solo HOY, igual que siempre).
  //    Con cualquier filtro activo: buscar sobre TODO lo cargado en caché
  //    (antes solo buscaba en las atenciones de hoy y el filtro Mes daba vacío).
  const hayFiltro = !!(q || e || emp || m);
  const base = hayFiltro ? ((CACHE.atenciones && CACHE.atenciones.length) ? CACHE.atenciones : atTodas) : atTodas;
  const filtradas = base.filter(a=>
    (!q||String(a.dni).includes(q)||String(a.nombre||'').toLowerCase().includes(q))&&
    (!e||String(a.estado).toUpperCase()===e)&&
    (!emp||String(a.empresa||'').toUpperCase().includes(emp))&&
    (!m||String(a.mes)===m)
  );
  window._atFiltradas = filtradas;   // el export usa TODAS, sin cortar
  /* ATENCIONES_RANGO_V1: ahora la cache puede traer un ano entero. Dibujar
     miles de filas de golpe congela el navegador, asi que se muestran las
     primeras 500 y se avisa. Exportar sigue bajando todo. */
  if (filtradas.length > 500) {
    renderAt(filtradas.slice(0, 500));
    var _av = document.getElementById('_atAviso');
    if (!_av) {
      _av = document.createElement('div');
      _av.id = '_atAviso';
      _av.style.cssText = 'margin:8px 0;font-size:12.5px;color:#92400e;background:#fffbeb;' +
        'border:1px solid #fde68a;border-radius:7px;padding:7px 11px';
      var _tb = document.getElementById('tbAt');
      var _cont = _tb && _tb.closest ? _tb.closest('table') : null;
      if (_cont && _cont.parentNode) _cont.parentNode.insertBefore(_av, _cont);
    }
    _av.innerHTML = 'Se encontraron <b>' + filtradas.length + '</b> atenciones. ' +
                    'En pantalla se muestran las primeras 500 para que no se trabe. ' +
                    'Si exportas, el archivo sale <b>completo</b>.';
    _av.style.display = '';
    return;
  }
  var _av0 = document.getElementById('_atAviso');
  if (_av0) _av0.style.display = 'none';
  renderAt(filtradas);
}


// ─── ALERTA DE HISTORIAL POR DNI (Azure SQL) ──────────────────
/* _AUTOLLENADO_DNI_V1 (20-nov-2026): al escribir el DNI en Nueva atencion se completan solos el celular, la ruta y el
   codigo con lo registrado en sus atenciones anteriores (celular: la ultima que lo tenga; ruta y codigo: solo de los
   ultimos 60 dias). Solo llena los campos VACIOS (no pisa lo que vino del padron ni lo que escribio el usuario) y solo
   si el DNI del formulario sigue siendo el mismo. Viene en la misma consulta del historial: no agrega peticiones. */
function _autollenarContactoDNI(dni, c) {
  if (!c) return;
  const inpDni = document.getElementById('at_dni');
  if (!inpDni || String(inpDni.value || '').trim() !== String(dni)) return;
  const fm = f => f ? String(f).slice(8, 10) + '/' + String(f).slice(5, 7) : '';
  const puestos = [];
  [['at_cel', c.celular, 'celular', c.celular_fecha], ['at_ruta', c.ruta, 'ruta', c.ruta_fecha], ['at_cod', c.codigo, 'código', c.codigo_fecha]].forEach(([id, val, nom, f]) => {
    const el = document.getElementById(id);
    if (!el || !val || String(el.value || '').trim()) return;
    el.value = val; puestos.push(nom + (f ? ' (' + fm(f) + ')' : ''));
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
  });
  if (!puestos.length) return;
  const r = document.getElementById('trabRes');
  if (r && r.style.display !== 'none') {
    let n = document.getElementById('autollenadoNota');
    if (!n) { n = document.createElement('div'); n.id = 'autollenadoNota'; n.style.cssText = 'font-size:12px;color:#475569;margin-top:4px'; r.appendChild(n); }
    n.textContent = '📱 Tomado de atenciones anteriores: ' + puestos.join(', ') + '. Revísalo antes de guardar.';
  }
  console.log('[autollenado] DNI ' + dni + ': ' + puestos.join(', '));
}
async function _chequearHistorialDNI(dni) {
  const div = document.getElementById('historialDniAlerta');
  if (!div) return;

  if (!dni || !/^\d{8}$/.test(dni)) {
    div.style.display = 'none';
    div.innerHTML = '';
    return;
  }

  // _HISTORIAL_DNI_DUAL_V1 (07/jun/2026): consulta Azure + GAS en paralelo
  // Motivo: Azure puede no tener atenciones registradas HOY (sync no es 100%).
  //         GAS lee directo de Sheets → siempre actualizado.
  //         Combinamos ambas listas con dedup por nro.

  const t0 = performance.now();

  // Promesa 1 — Azure SQL (rápido, ~200ms)
  const promAzure = (async () => {
    try {
      const r = await fetch(AZURE_FN_BASE + '/atenciones/by-dni?dni=' + dni + '&dias=60&contacto=1&incap=1');   /* _AUTOLLENADO_DNI_V1 · _SUBSIDIO_ALERTA_V1 */
      if (!r.ok) return null;
      const d = await r.json();
      if (!d.success) return null;
      try { _autollenarContactoDNI(dni, d.contacto); } catch (eA) { console.warn('[autollenado] ' + eA.message); }
      try { window._incapDNI = Array.isArray(d.incapacidad) ? { dni: String(dni), rangos: d.incapacidad } : null; _alertaSubsidio(); } catch (eS) { console.warn('[subsidio] ' + eS.message); }   /* _SUBSIDIO_ALERTA_V1 */
      return { enProc: d.en_proceso || [], finRec: d.finalizadas_recientes || [] };
    } catch (e) {
      console.warn('[historialDNI] Supabase error:', e);
      return null;
    }
  })();

  // Promesa 2 — GAS / Google Sheets: _DNI_SOLO_AZURE_V1 (25-set-2026) ahora SOLO si
  // Azure falla. Antes se leia la hoja completa en cada DNI tecleado (45 s de promedio
  // en horas pico) aunque Azure ya hubiera respondido; las ediciones ya llegan a Azure.
  const promGas = (async () => {
    try {
      if (await promAzure) return null;   /* _DNI_SOLO_AZURE_V1 */
      const anio = new Date().getFullYear().toString();
      const r = await apiGet({ action: 'consultaDNI', dni: dni, rol: (USER && USER.rol) || 'administrador', anio: anio });
      if (!r || !r.success || !Array.isArray(r.data)) return null;
      const hace60 = new Date(); hace60.setDate(hace60.getDate() - 60);
      const enProc = [];
      const finRec = [];
      r.data.forEach(a => {
        const est = String(a.estado || '').toUpperCase();
        const f = new Date(String(a.fecha_atencion || '').substring(0, 10));
        if (isNaN(f.getTime()) || f < hace60) return;
        if (est === 'EN PROCESO') enProc.push(a);
        else if (est === 'FINALIZADO') finRec.push(a);
      });
      return { enProc: enProc, finRec: finRec };
    } catch (e) {
      console.warn('[historialDNI] GAS error:', e);
      return null;
    }
  })();

  // Helper — calcular días desde fecha_atencion hasta hoy
  const _calcDiasDesdeAtencion = (fecha) => {
    if (!fecha) return 0;
    const f = new Date(String(fecha).substring(0, 10));
    if (isNaN(f.getTime())) return 0;
    const hoy = new Date();
    return Math.max(0, Math.floor((hoy - f) / (1000 * 60 * 60 * 24)));
  };

  // Helper — combinar listas y renderizar el banner
  const _renderConDatos = (azureData, gasData) => {
    const mapEnProc = new Map();
    const mapFinRec = new Map();
    const keyOf = (a) => String(a.nro || a.id || (String(a.fecha_atencion||'').substring(0,10) + '|' + (a.detalle_documento || '')));

    // Combinar EN PROCESO
    if (azureData) {
      azureData.enProc.forEach(a => {
        const aFix = Object.assign({}, a);
        if (!aFix.dias_transcurridos) aFix.dias_transcurridos = _calcDiasDesdeAtencion(aFix.fecha_atencion);
        mapEnProc.set(keyOf(aFix), aFix);
      });
    }
    if (gasData) {
      gasData.enProc.forEach(a => {
        const k = keyOf(a);
        if (mapEnProc.has(k)) return; // ya está desde Azure
        const aFix = Object.assign({}, a);
        // GAS: dias_transcurridos del Sheet es del DOC, calculamos desde fecha_atencion
        aFix.dias_transcurridos = _calcDiasDesdeAtencion(aFix.fecha_atencion);
        mapEnProc.set(k, aFix);
      });
    }

    // Combinar FINALIZADAS
    if (azureData) azureData.finRec.forEach(a => mapFinRec.set(keyOf(a), a));
    if (gasData) gasData.finRec.forEach(a => {
      const k = keyOf(a);
      if (!mapFinRec.has(k)) mapFinRec.set(k, a);
    });

    const enProc = Array.from(mapEnProc.values()).sort((a, b) =>
      String(b.fecha_atencion || '').localeCompare(String(a.fecha_atencion || ''))
    );
    const finRec = Array.from(mapFinRec.values()).slice(0, 5);

    if (enProc.length > 0) {
      div.innerHTML = _renderBannerEnProceso(enProc, finRec);
      div.style.display = 'block';
    } else if (finRec.length > 0) {
      div.innerHTML = _renderBannerFinalizadas(finRec);
      div.style.display = 'block';
    } else {
      div.style.display = 'none';
      div.innerHTML = '';
    }
  };

  // 1. Esperar Azure (rápido) y mostrar lo que tenga
  const azureData = await promAzure;
  console.log('[historialDNI] Supabase:', azureData ? azureData.enProc.length + ' en_proceso' : 'falló', '(' + Math.round(performance.now() - t0) + 'ms)');
  _renderConDatos(azureData, null);

  // 2. Esperar GAS (más lento) y completar si agrega cosas
  const gasData = await promGas;
  console.log('[historialDNI] GAS:', gasData ? gasData.enProc.length + ' en_proceso' : 'falló', '(' + Math.round(performance.now() - t0) + 'ms total)');
  _renderConDatos(azureData, gasData);
}

function _renderBannerEnProceso(enProceso, finalizadas) {
  const filas = enProceso.map(a => {
    const dias = a.dias_transcurridos || 0;
    const colorBg = dias > 15 ? '#dc2626' : dias > 7 ? '#ea580c' : '#16a34a';
    const fecha = (a.fecha_atencion || '').substring(0, 10);
    const supervisor = a.supervisor || '(sin supervisor)';
    const obsFull = a.observaciones || '';
    const obs = obsFull.substring(0, 100);
    const truncated = obsFull.length > 100 ? '...' : '';
    return `
      <div style="display:grid;grid-template-columns:1fr auto;gap:10px;padding:8px 0;border-top:1px solid rgba(0,0,0,0.08);font-size:12px;align-items:start">
        <div>
          <div><strong>${a.detalle_documento || '(sin documento)'}</strong></div>
          <div style="font-size:11px;color:#666;margin-top:3px">
            👤 Atendido por: <strong>${supervisor}</strong> · 📅 ${fecha}
          </div>
          ${obs ? '<div style="font-size:11px;color:#888;margin-top:3px;font-style:italic">"' + obs + truncated + '"</div>' : ''}
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
          <span style="background:${colorBg};color:white;padding:3px 9px;border-radius:10px;font-weight:700;font-size:11px;white-space:nowrap">${dias} días</span>
          <button type="button" onclick="_marcarFinalizado(${a.id||0},${a.nro||0},'${(a.detalle_documento||'').replace(/'/g,'').replace(/"/g,'')}','${a.dni||''}','${supervisor.replace(/'/g,'')}')"
                  style="padding:4px 9px;background:#16a34a;color:white;border:none;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">
            ✅ Finalizar
          </button>
        </div>
      </div>
    `;
  }).join('');

  const finalizadasMsg = finalizadas.length > 0
    ? '<div style="font-size:11px;color:#666;margin-top:10px;padding-top:8px;border-top:1px solid rgba(0,0,0,0.1)">ℹ️ Además, ' + finalizadas.length + ' atención(es) finalizada(s) en los últimos 60 días</div>'
    : '';

  return `
    <div style="background:#fef3c7;border-left:4px solid #f59e0b;padding:14px 18px;border-radius:8px">
      <div style="color:#92400e;font-weight:700;font-size:13px;margin-bottom:8px">
        ⚠️ Este trabajador tiene ${enProceso.length} documento(s) EN PROCESO
      </div>
      ${filas}
      ${finalizadasMsg}
    </div>
  `;
}


// ─── MARCAR ATENCIÓN COMO FINALIZADA (cross-supervisor permitido) ─
async function _marcarFinalizado(id, nro, doc, dni, supervisorOriginal) {
  const msg = `¿Confirmar que el siguiente documento fue regularizado?\n\n` +
              `📄 ${doc}\n` +
              `👤 Atendido originalmente por: ${supervisorOriginal}\n\n` +
              `Se marcará como FINALIZADO en Supabase y en su copia de respaldo.`;
  if (!(await appConfirm(msg))) return;

  console.log('[marcarFinalizado] id=' + id + ' nro=' + nro + ' dni=' + dni);

  try {
    // Actualizar EN PARALELO: Sheets (via GAS) + Azure SQL
    const promesas = [];

    // 1. GAS → Sheets
    promesas.push(
      apiPost({
        action: 'updateAtencion',
        nro: nro,
        estado: 'FINALIZADO',
        rol: USER.rol,
        usuario: USER.usuario
      }).then(r => ({ source: 'GAS', ok: !!(r && r.success), error: r?.error })).catch(e => ({ source: 'GAS', ok: false, error: e.message }))
    );

    // 2. Azure Function → Azure SQL
    if (id && id > 0) {
      promesas.push(
        fetch(AZURE_FN_BASE + '/atenciones/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: id, estado: 'FINALIZADO', usuario_actualiza: USER.usuario })
        }).then(r => r.json()).then(r => ({ source: 'Azure', ok: !!r.success, error: r.error })).catch(e => ({ source: 'Azure', ok: false, error: e.message }))
      );
    }

    const results = await Promise.all(promesas);
    console.log('[marcarFinalizado] resultados:', results);

    const gasResult = results.find(r => r.source === 'GAS');
    const azureResult = results.find(r => r.source === 'Azure');

    if (gasResult?.ok && azureResult?.ok) {
      mostrarToast('✅ Documento marcado como FINALIZADO (Sheets + Supabase)');
    } else if (gasResult?.ok) {
      mostrarToast('✅ FINALIZADO en Sheets (Supabase: ' + (azureResult?.error || 'falló') + ')');
    } else if (azureResult?.ok) {
      mostrarToast('⚠️ FINALIZADO en Supabase pero Sheets falló: ' + (gasResult?.error || ''), 'error');
    } else {
      mostrarToast('❌ Error: ' + (gasResult?.error || azureResult?.error || 'No se pudo actualizar'), 'error');
      return;
    }

    // Refresh banner
    _chequearHistorialDNI(dni);

    // Invalidar cache local de atenciones (por si se mira en Mis Atenciones después)
    if (window.CACHE && window.CACHE.atenciones) {
      const idx = CACHE.atenciones.findIndex(a => String(a.nro) === String(nro));
      if (idx >= 0) CACHE.atenciones[idx].estado = 'FINALIZADO';
    window._atRegularizadas = window._atRegularizadas || [];
    window._atRegularizadas.push({ dni: String(dni||'').trim(), nro: nro, doc: doc, por: USER.usuario, fecha: (new Date()).toISOString().substring(0,10) });
    }
  } catch (e) {
    console.error('[marcarFinalizado] error:', e);
    mostrarToast('❌ Error de conexión: ' + e.message, 'error');
  }
}

function _renderBannerFinalizadas(finalizadas) {
  const ultima = finalizadas[0];
  const fecha = (ultima.fecha_atencion || '').substring(0, 10);
  const supervisor = ultima.supervisor || '(sin supervisor)';
  return `
    <div style="background:#e0f2fe;border-left:4px solid #0ea5e9;padding:10px 14px;border-radius:8px">
      <div style="color:#075985;font-size:13px;font-weight:700;margin-bottom:3px">
        ℹ️ Última atención: <strong>${ultima.detalle_documento || ''}</strong> — FINALIZADO
      </div>
      <div style="font-size:11px;color:#555">
        👤 Atendido por <strong>${supervisor}</strong> · 📅 ${fecha}
        ${finalizadas.length > 1 ? ' · (' + finalizadas.length + ' atenciones finalizadas en los últimos 60 días)' : ''}
      </div>
    </div>
  `;
}

function abrirAt() {
  modoEdicion=false;
  document.getElementById('mAtTitulo').textContent='Nueva Atención';
  document.getElementById('at_nro_edit').value='';
  const msg=document.getElementById('atSuccessMsg'); if(msg) msg.style.display='none';
  document.getElementById('trabRes').style.display='none';
  const _hda=document.getElementById('historialDniAlerta'); if(_hda){_hda.style.display='none';_hda.innerHTML='';}
  // Reset campos
  ['at_dni','at_nom','at_fip','at_ftp','at_fundo','at_cargo','at_ruta','at_cod','at_fac','at_cel','at_fid','at_ftd','at_dias','at_resp','at_obs'].forEach(id=>sv(id,''));
  sv('at_sex',''); sv('at_emp','RAPEL'); sv('at_doc',''); sv('at_est','FINALIZADO');
  try { const _sa = document.getElementById('subsidioAlerta'); if (_sa) { _sa.style.display = 'none'; _sa.textContent = ''; } const _sf = document.getElementById('subsidioFlotante'); if (_sf) _sf.remove(); window._subsidioFlotUlt = ''; } catch (e) {}   /* _SUBSIDIO_ALERTA_V1 · _SUBSIDIO_FLOTANTE_V1 */
  sv('at_fec',hoy()); sv('at_hi',new Date().toTimeString().substring(0,5)); sv('at_ht','');
  iniciarReloj();
  // Reset autocomplete documento
  const _atDocTxt = document.getElementById('at_doc_txt');
  if(_atDocTxt) _atDocTxt.value = '';
  _closeAtDocDd();
  const _mb = document.getElementById('at_doc_manual_btn'); if(_mb) _mb.style.display='none';
  const _mf = document.getElementById('at_doc_manual_form'); if(_mf) _mf.style.display='none';
  const _cp = document.getElementById('at_cg_panel'); if(_cp) _cp.style.display='none';
  document.querySelectorAll('input[name="at_cg_tipo"]').forEach(r=>r.checked=false);
  _setRespMode('auto');
  // Auto-rellenar fundo actual del supervisor
  if (USER.fundoHoy) sv('at_fac', USER.fundoHoy);
  else if (USER.fundos && USER.fundos.length === 1) sv('at_fac', USER.fundos[0]);
  // Inicializar lista de documentos desde caché
  _initAtDoc();
  abrir('mAt');
  // Focus en DNI para captura rápida de siguiente trabajador
  setTimeout(()=>{ const el=document.getElementById('at_dni'); if(el) el.focus(); }, 120);
  // Warm-up del backend: pre-calentar caché de buscarTrabajador (solo primera vez por sesión)
  if (!window._busqWarmupHecho) {
    window._busqWarmupHecho = true;
    /* _BUSCAR_AZURE_V1: ya no hace falta calentar Google (la busqueda va a Azure y keepwarm lo mantiene despierto) */
  }
}

function editarAt(nro) {
  const a=atTodas.find(x=>String(x.nro)===String(nro));
  if(!a)return;
  modoEdicion=true;
  document.getElementById('mAtTitulo').textContent='Editar Atención N° '+nro;
  sv('at_nro_edit',nro);
  sv('at_dni',a.dni||''); sv('at_nom',a.nombre||''); sv('at_sex',a.sexo||'');
  sv('at_fip',a.fecha_inicio_periodo||''); sv('at_ftp',a.fecha_termino_periodo||''); sv('at_emp',a.empresa||'RAPEL');
  sv('at_fundo',a.fundo||''); sv('at_cargo',a.cargo||''); sv('at_ruta',a.ruta||'');
  sv('at_cod',a.codigo||''); sv('at_fac',a.fundo_actual||''); sv('at_cel',a.celular||'');
  sv('at_fec',a.fecha_atencion||''); sv('at_hi',a.hora_inicio||''); sv('at_ht',a.hora_termino||'');
  sv('at_doc',a.detalle_documento||''); sv('at_fid',a.fecha_inicio_doc||'');
  sv('at_ftd',a.fecha_termino_doc||''); sv('at_dias',a.dias_transcurridos||'');
  sv('at_resp',a.responsable_recepcion||''); sv('at_obs',a.observaciones||'');
  sv('at_est',a.estado||'FINALIZADO');
  // Sync texto visible del autocomplete
  const _eTxt = document.getElementById('at_doc_txt'); if(_eTxt) _eTxt.value = a.detalle_documento||'';
  _closeAtDocDd();
  _setRespMode(DOC_RESP[a.detalle_documento||''] ? 'auto' : 'manual');
  _initAtDoc();
  const r=document.getElementById('trabRes');r.style.display='block';r.textContent='✅ '+a.nombre+' · '+a.empresa;
  abrir('mAt');
  /* _AT_COLS_V1 (28-set-2026): al editar se cargan tambien N° licencia, autorizado por y parentesco (antes quedaban vacios) */
  setTimeout(function(){ try{
    sv('at_nlic',a.nro_licencia||''); sv('at_autoriz',a.autorizado_por||'');
    if(window._refrescarCampoParentesco) window._refrescarCampoParentesco();
    sv('at_parentesco',a.parentesco||'');
  }catch(e){} }, 80);
}

async function guardarAt() { if(window._savingAt) return;
  const nroEdit=v('at_nro_edit');
  const d={
    dni:v('at_dni'), nombre:v('at_nom'), sexo:v('at_sex'),
    fecha_inicio_periodo:v('at_fip'), fecha_termino_periodo:v('at_ftp'), empresa:v('at_emp'),
    fundo:v('at_fundo'), cargo:v('at_cargo'), ruta:v('at_ruta'),
    codigo:v('at_cod'), fundo_actual:v('at_fac'), celular:v('at_cel'),
    fecha_atencion:v('at_fec'), hora_inicio:v('at_hi'), hora_termino:v('at_ht'),
    detalle_documento:v('at_doc'), fecha_inicio_doc:v('at_fid'),
    fecha_termino_doc:v('at_ftd'), dias_transcurridos:v('at_dias'),
    responsable_recepcion:v('at_resp'), observaciones:v('at_obs'),
    estado:v('at_est'), supervisor:USER.nombre||USER.usuario, usuario_sistema:USER.usuario,
    nro_licencia:v('at_nlic'),      /* _NRO_LICENCIA_V1 */
    autorizado_por:v('at_autoriz'),  /* _ATENCION_V3 */
    alerta_subsidio:(typeof _textoSubsidioRegistro === 'function' ? _textoSubsidioRegistro() : '')   /* _SUBSIDIO_REGISTRO_V1 */
  };
  const _miss=[];if(!/^\d{8}$/.test(String(d.dni||'').trim()))_miss.push(['at_dni','DNI (8 digitos)']);if(!String(d.nombre||'').trim())_miss.push(['at_nom','Nombre']);if(!String(d.detalle_documento||'').trim())_miss.push(['at_doc_txt','Documento']);if(typeof _licenciaObligatoria==='function'&&_licenciaObligatoria(d.detalle_documento)&&!String(d.nro_licencia||'').trim())_miss.push(['at_nlic','N° de licencia']);if(_miss.length){const el=document.getElementById(_miss[0][0]);if(el){el.focus();el.style.borderColor='#ef4444';setTimeout(function(){el.style.borderColor='';},2500);}mostrarToast('Falta completar: '+_miss.map(function(m){return m[1];}).join(', '),'error');return;}
  if (!modoEdicion && window._atRegularizadas && window._atRegularizadas.length) {
    const _regs = window._atRegularizadas.filter(x => String(x.dni) === String(d.dni||'').trim());
    if (_regs.length) {
      const _docs = _regs.map(x => (x.doc || ('Nro ' + x.nro))).join('; ');
      const _nota = 'Regulariza: ' + _docs + ' - finalizado por ' + (_regs[0].por || USER.usuario) + ' el ' + (_regs[0].fecha || '');
      d.observaciones = d.observaciones ? (_nota + ' | ' + d.observaciones) : _nota;
      window._atRegularizadas = window._atRegularizadas.filter(x => String(x.dni) !== String(d.dni||'').trim());
    }
  }
  // Snapshot del registro original para historial de cambios
  const _snapAt = (modoEdicion && nroEdit)
    ? Object.assign({}, (CACHE.atenciones||[]).find(a => String(a.nro) === String(nroEdit)) || {})
    : null;
  const btnAt = document.getElementById('btnGuardarAt');
  if(btnAt){btnAt.disabled=true; btnAt.textContent='⏳ Guardando...';} window._savingAt=true;
  try{
    let r;
    if(modoEdicion&&nroEdit){
      r=await apiPost({action:'updateAtencion',...d,nro:nroEdit,rol:USER.rol,usuario:USER.usuario});
    }else{
      r=await apiPost({action:'saveAtencion',...d});
    }
    if(r.success){
      if(modoEdicion && nroEdit){
        // Edición: actualizar el registro en cache sin recargar
        if(CACHE.atenciones){
          const idx = CACHE.atenciones.findIndex(a => String(a.nro) === String(nroEdit));
          if(idx !== -1) Object.assign(CACHE.atenciones[idx], d);
        }
        // También actualizar atTodas si está visible
        const idxT = atTodas.findIndex(a => String(a.nro) === String(nroEdit));
        if(idxT !== -1) Object.assign(atTodas[idxT], d);
        renderAt(atTodas);
        CACHE_TS = Date.now();
        guardarCacheLS();
        cerrar('mAt');
        mostrarToast('✅ Atención actualizada');
        // Log de cambios en historial local
        if (_snapAt) {
          const _camposLog = ['nombre','empresa','fundo','cargo','ruta','estado','hora_inicio','hora_termino','observaciones','fecha_atencion'];
          const _cambiosLog = _camposLog
            .filter(f => String(_snapAt[f]||'') !== String(d[f]||''))
            .map(f => ({campo: f, anterior: String(_snapAt[f]||''), nuevo: String(d[f]||'')}));
          _logCambioAt(nroEdit, _cambiosLog);
        }
        // Sincronizar en background
        setTimeout(() => refrescarEnBackground(), 500);
        // REFRESCO_AT_V1: traer la version confirmada por el servidor (reintentos)
        _programarRefrescoTrasGuardar();
      } else {
        // Nuevo registro: agregar al cache local SIN llamar a la API
        console.log('[guardarAt] Guardado en hoja:', r.hoja, '— N°', r.nro); apiPost({action:'syncFirebaseAtencion', ...d, nro:r.nro, fecha_atencion:d.fecha_atencion||hoy()}) /* _RAPIDO_V1: sube Azure en 2do plano */.catch(function(){});
        const hoyStr = hoy();
        const newRec = {
          nro:                  r.nro,
          fecha_registro:       r.fecha_registro || hoyStr,
          fecha_atencion:       d.fecha_atencion || hoyStr,
          hora_inicio:          d.hora_inicio          || '',
          hora_termino:         d.hora_termino         || '',
          nro_semana:           r.nro_semana           || '',
          mes:                  r.mes                  || (new Date().getMonth() + 1),
          anio:                 r.anio                 || new Date().getFullYear(),
          dni:                  d.dni,
          nombre:               d.nombre,
          sexo:                 d.sexo                 || '',
          fecha_inicio_periodo: d.fecha_inicio_periodo || '',
          fecha_termino_periodo:d.fecha_termino_periodo|| '',
          empresa:              d.empresa,
          fundo:                d.fundo                || '',
          cargo:                d.cargo                || '',
          ruta:                 d.ruta                 || '',
          codigo:               d.codigo               || '',
          fundo_actual:         d.fundo_actual         || '',
          celular:              d.celular              || '',
          detalle_documento:    d.detalle_documento    || '',
          fecha_inicio_doc:     d.fecha_inicio_doc     || '',
          fecha_termino_doc:    d.fecha_termino_doc    || '',
          dias_transcurridos:   d.dias_transcurridos   || '',
          responsable_recepcion:d.responsable_recepcion|| '',
          observaciones:        d.observaciones        || '',
          estado:               d.estado               || 'EN PROCESO',
          supervisor:           d.supervisor           || '',
          usuario_sistema:      d.usuario_sistema      || '',
          usuario_registro:     d.usuario_sistema      || '',
          /* REFRESCO_AT_V1: estos campos viajan al servidor pero no se veian en la
             fila optimista hasta recargar la pagina. */
          nro_licencia:         d.nro_licencia         || '',
          parentesco:           ((document.getElementById('at_parentesco')||{}).value || d.parentesco || ''),
          autorizado_por:       d.autorizado_por       || '',
          tipo_licencia:        (window._atTipoLicValor ? window._atTipoLicValor() : '')   /* _AT_TIPO_LIC_V1 */
        };

        // Agregar al cache en memoria
        if(!CACHE.atenciones) CACHE.atenciones = [];
        CACHE.atenciones.push(newRec);

        // Actualizar tabla si la atención es de hoy
        if(newRec.fecha_atencion === hoyStr){
          atTodas = [...atTodas, newRec];
          renderAt(atTodas);
        }

        // Actualizar stats localmente
        if(CACHE.stats){
          CACHE.stats.anio  = (CACHE.stats.anio  || 0) + 1;
          CACHE.stats.mes   = (CACHE.stats.mes   || 0) + 1;
          if(newRec.fecha_atencion === hoyStr) CACHE.stats.hoy = (CACHE.stats.hoy || 0) + 1;
          if((newRec.estado || '').toUpperCase() === 'EN PROCESO') CACHE.stats.enProceso = (CACHE.stats.enProceso || 0) + 1;
        }

        // Actualizar contadores del dashboard inmediatamente en el DOM
        const _incStat = (id, n) => { const el=document.getElementById(id); if(el){ const vv=parseInt(el.textContent||'0',10); if(!isNaN(vv)) el.textContent=vv+n; }};
        _incStat('sA', 1);
        _incStat('sM', 1);
        if(newRec.fecha_atencion === hoyStr) _incStat('sH', 1);
        if((newRec.estado||'').toUpperCase() === 'EN PROCESO') _incStat('sP', 1);

        // Persistir en localStorage
        CACHE_TS = Date.now();
        guardarCacheLS();

        // Mostrar éxito dentro del modal (listo para siguiente registro)
        const msg = document.getElementById('atSuccessMsg');
        if(msg){ msg.textContent='✅ Atención N° '+r.nro+' registrada en '+r.hoja; msg.style.display='block'; setTimeout(()=>{ msg.style.display='none'; }, 5000); }
        abrirAt();

        // Sincronizar con servidor en background y recalcular stats con datos confirmados
        setTimeout(() => refrescarEnBackground().then(fbFresco => { if(!fbFresco) cargarStats(); }), 1000);
        // REFRESCO_AT_V1: completar la fila con lo que confirme el servidor (reintentos)
        _programarRefrescoTrasGuardar();
      }
    }else mostrarToast('❌ Error: '+(r.error||'Desconocido'),'error');
  }catch(e){mostrarToast('❌ Error de conexión','error');}
  finally{window._savingAt=false;if(btnAt){btnAt.disabled=false; btnAt.textContent='💾 Guardar';}}
}

async function eliminarAt(nro) {
  console.log('[eliminarAt] iniciando nro:', nro, '| rol:', USER.rol, '| usuario:', USER.usuario);
  if(!await appConfirm('¿Eliminar la atención N° '+nro+'? Esta acción no se puede deshacer.'))return;
  try{
    console.log('[eliminarAt] llamando apiPost deleteAtencion...');
    const r=await apiPost({action:'deleteAtencion',nro,rol:USER.rol,usuario:USER.usuario});
    console.log('[eliminarAt] respuesta:', JSON.stringify(r));
    if(r.success){
      // Remover del CACHE local inmediatamente sin esperar recarga desde API
      if(CACHE.atenciones) CACHE.atenciones = CACHE.atenciones.filter(a => String(a.nro) !== String(nro));
      if(CACHE.historialAtenciones) CACHE.historialAtenciones = CACHE.historialAtenciones.filter(a => String(a.nro) !== String(nro));
      atTodas = (atTodas||[]).filter(a => String(a.nro) !== String(nro));
      console.log('[eliminarAt] CACHE actualizado — re-renderizando tabla');
      renderAt(atTodas);
      cargarStats();
      mostrarToast('✅ Atención eliminada');
      // Invalidar y refrescar en background para mantener sincronía con el servidor
      invalidarCache('atenciones');
      refrescarEnBackground();
    }
    else mostrarToast('❌ Error: '+(r.error||'No tienes permiso'),'error');
  }catch(e){console.error('[eliminarAt] excepción:', e);mostrarToast('❌ Error de conexión','error');}
}

function verDet(nro, fuente) {
  const lista=fuente==='res'?resData:atTodas;
  const a=lista.find(x=>String(x.nro)===String(nro));
  if(!a)return;
  detNro=nro;
  const campos=[
    ['N° Registro',a.nro],['Fecha Atención',fmtF(a.fecha_atencion)],
    ['Hora Inicio',a.hora_inicio],['Hora Término',a.hora_termino],
    ['N° Semana',a.nro_semana],['Mes/Año',a.mes+'/'+a.anio],
    ['DNI',a.dni],['Nombre',a.nombre],['Sexo',a.sexo],
    ['F. Inicio Periodo',fmtF(a.fecha_inicio_periodo)],['F. Término Periodo',fmtF(a.fecha_termino_periodo)],
    ['Empresa',a.empresa],['Fundo',a.fundo],['Cargo',a.cargo],
    ['Ruta',a.ruta],['Código',a.codigo],['Fundo Actual',a.fundo_actual],
    ['Celular',a.celular],['Supervisor',a.supervisor],
    ['Detalle/Documento',a.detalle_documento],
    ['F. Inicio Doc.',fmtF(a.fecha_inicio_doc)],['F. Término Doc.',fmtF(a.fecha_termino_doc)],
    ['Días Transcurridos',a.dias_transcurridos],
    ['Responsable',a.responsable_recepcion],
    ['Observaciones',a.observaciones],['Estado',a.estado],
  ];
  document.getElementById('detC').innerHTML=campos.map(([l,val])=>`<div class="det-row"><span class="det-l">${l}</span><span class="det-v">${val||'-'}</span></div>`).join('');
  sv('dEst',a.estado||'EN PROCESO'); sv('dHT',a.hora_termino||''); sv('dObs',a.observaciones||'');
  abrir('mDet');
}

async function updateAt() {
  const btn = document.querySelector('#mDet .btn-save');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Actualizando...'; }
  // Snapshot para historial
  const _snapDet = Object.assign({}, (CACHE.atenciones||atTodas||[]).find(a => String(a.nro) === String(detNro)) || {});
  const _nuevoDet = {estado: v('dEst'), hora_termino: v('dHT'), observaciones: v('dObs')};
  try {
    const r=await apiPost({action:'updateAtencion',nro:detNro,..._nuevoDet,rol:USER.rol,usuario:USER.usuario});
    if(r.success){
      const _cambiosDet = Object.entries(_nuevoDet)
        .filter(([k,nv]) => String(_snapDet[k]||'') !== String(nv||''))
        .map(([k,nv]) => ({campo: k, anterior: String(_snapDet[k]||''), nuevo: String(nv||'')}));
      _logCambioAt(detNro, _cambiosDet);
      /* _EDIT_RAPIDO_V1 (01-oct-2026): el cambio ya quedo guardado -> se ve AL INSTANTE (como el formulario completo).
         Antes se borraba la lista y se ESPERABA la recarga completa antes de soltar el boton (eso era lo lento). */
      [CACHE.atenciones, atTodas].forEach(function (l) { (l || []).forEach(function (a) { if (a && String(a.nro) === String(detNro)) Object.assign(a, _nuevoDet); }); });
      try { renderAt(atTodas); CACHE_TS = Date.now(); guardarCacheLS(); } catch (eR) {}
      cerrar('mDet'); mostrarToast('✅ Actualizado');
      setTimeout(function () { Promise.resolve(refrescarEnBackground()).then(function () { try { cargarStats(); } catch (eS) {} }, function () {}); }, 300);   // cifras y datos del servidor, en 2do plano
      try { _programarRefrescoTrasGuardar(); } catch (eP) {}   // REFRESCO_AT_V1: version confirmada (ahora solo pide lo que cambio)
    }
    else mostrarToast('❌ Error: '+(r.error||'No tienes permiso'),'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 Actualizar'; }
  }
}

// ── Índice local de trabajadores — construido desde CACHE.atenciones al cargar ──
function _construirIndiceTrabs() {
  const ats = CACHE.atenciones || [];
  if (!ats.length) return;
  if (!window._trabajadoresCache) window._trabajadoresCache = {};
  if (!window._indiceTrabs) window._indiceTrabs = {};
  // Tomar el registro más reciente por DNI
  const porDni = {};
  ats.forEach(a => {
    if (!a.dni) return;
    const dni = String(a.dni).trim();
    if (!porDni[dni] || String(a.fecha_atencion) > String(porDni[dni].fecha_atencion)) porDni[dni] = a;
  });
  Object.entries(porDni).forEach(([dni, a]) => {
    const t = { dni, nombre: a.nombre||'', sexo: a.sexo||'', empresa: a.empresa||'', fundo: a.fundo||'',
      cargo: a.cargo||'', ruta: a.ruta||'', codigo: a.codigo||'', fundo_actual: a.fundo_actual||'',
      celular: a.celular||'', regimen: a.regimen||'',
      fecha_inicio_periodo: a.fecha_inicio_periodo||'', fecha_termino_periodo: a.fecha_termino_periodo||'' };
    window._trabajadoresCache[dni] = t;
    window._indiceTrabs[dni] = t;
    const nk = String(a.nombre||'').toLowerCase().trim();
    if (nk) window._indiceTrabs[nk] = t;
  });
  console.log('[_construirIndiceTrabs] índice listo:', Object.keys(porDni).length, 'trabajadores únicos desde CACHE.atenciones');
}

function _renderTrabRows(lista) {
  return lista.map(t => {
    const fiP = t.fecha_inicio_periodo ? fmtF(String(t.fecha_inicio_periodo).split('T')[0]) : '';
    const ftP = t.fecha_termino_periodo ? fmtF(String(t.fecha_termino_periodo).split('T')[0]) : '';
    const cump = _formatCumpleanos(t.cumpleanos);
    return `<tr>
      <td><strong>${escH(t.dni)}</strong></td><td>${escH(t.nombre)}</td><td>${escH(t.sexo)}</td>
      <td><span class="bg ${empC(t.empresa)}">${t.empresa||''}</span></td>
      <td>${t.cargo||''}</td><td>${t.fundo||''}</td><td>${t.fundo_actual||''}</td>
      <td>${t.ruta||''}</td><td>${t.codigo||''}</td>
      <td>${cump}</td>
      <td>${t.regimen||''}</td>
      <td>${fiP}</td><td>${ftP}</td>
      <td><button class="btn-a bv" onclick="regAt('${esc(t.dni||'')}','${esc(t.nombre||'')}','${esc(t.empresa||'')}','${esc(t.fundo||'')}','${esc(t.cargo||'')}','${esc(t.sexo||'')}','${esc(t.ruta||'')}','${esc(t.codigo||'')}','${esc(t.fundo_actual||'')}','','${esc(String(t.fecha_inicio_periodo||'').split('T')[0])}','${esc(String(t.fecha_termino_periodo||'').split('T')[0])}')">+ Atención</button></td>
    </tr>`;
  }).join('');
}

// Formato Cumpleanos: '1990-08-15' -> '15/08'
function _formatCumpleanos(v) {
  if (!v) return '';
  const s = String(v).substring(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[3] + '/' + m[2];
  return s;
}

// BUSCAR TRABAJADOR
const _busqQueryCache = new Map(); // cache por query text → resultados API

/* _BUSCAR_AZURE_V1 (23-set-2026): "Buscar Trabajador" consulta Azure (rapido).
   DNI -> /trabajadores/buscar?dni= ; nombre -> /trabajadores/buscar?q=
   Si Azure no responde, se usa Google Sheets como siempre. Devuelve la misma
   forma que apiGet({action:'buscarTrabajador'}) para no tocar lo demas. */
async function _buscarTrabApi(q, emp) {
  q = String(q || '').trim(); emp = emp || 'AMBAS';
  try {
    if (/^\d{7,8}$/.test(q)) {
      const r = await buscarTrabajadorPorDniAzure(q.length === 7 ? '0' + q : q, '');
      const t = _mapTrabajadorAzureALegado(r);
      return { success: true, data: t ? [t] : [], fuente: (r && r._fuente) || 'AZURE' };
    }
    if (!/^\d+$/.test(q) && q.length >= 3) {
      const url = new URL(AZURE_FN_BASE + '/trabajadores/buscar');
      url.searchParams.set('q', q);
      if (emp && emp !== 'AMBAS') url.searchParams.set('empresa', emp);
      const c = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      const t0 = setTimeout(function () { try { c && c.abort(); } catch (e) {} }, 12000);
      let j = null;
      try { const resp = await fetch(url.toString(), c ? { signal: c.signal } : {}); if (resp.ok) j = await resp.json(); } finally { clearTimeout(t0); }
      if (j && j.otra_sede && typeof window.RLSedeAviso === 'function') window.RLSedeAviso(j.aviso_sede);   /* _SEDE_TRAB_V2 */
      if (j && j.success && Array.isArray(j.trabajadores)) return { success: true, data: j.trabajadores.map(_mapTrabajadorAzureALegado), fuente: 'AZURE' };
    }
  } catch (e) { console.warn('[_BUSCAR_AZURE_V1] Supabase no respondio, se usa Google:', e && e.message); }
  return apiGet({ action: 'buscarTrabajador', q: q, empresa: emp });
}

async function buscarTrab() {
  const q=v('fTQ').trim(), emp=v('fTE');
  if(q.length<2){mostrarToast('❌ Ingresa al menos 2 caracteres','error');return;}
  const tb = document.getElementById('tbTrab');
  const qL = q.toLowerCase();
  const cacheKey = q.toLowerCase() + '|' + (emp||'AMBAS');
  // Buscar local: primero en _indiceTrabs (DNI exacto o nombre parcial)
  const cache = window._trabajadoresCache || {};
  let locales = [];
  if (/^\d+$/.test(q)) {
    // Búsqueda por DNI: lookup directo O(1) + parcial
    Object.values(cache).forEach(t => { if (String(t.dni||'').startsWith(q)) locales.push(t); });
  } else {
    // Búsqueda por nombre: filter sobre todos
    Object.values(cache).forEach(t => { if (String(t.nombre||'').toLowerCase().includes(qL)) locales.push(t); });
  }
  if (emp) locales = locales.filter(t => (t.empresa||'').toUpperCase().includes(emp.toUpperCase()));
  if (locales.length) {
    console.log('[buscarTrab] local:', locales.length, 'resultados para "' + q + '"');
    tb.innerHTML = _renderTrabRows(locales);
    // Refinar en background con API si la búsqueda es por nombre (puede haber más)
    if (!/^\d+$/.test(q)) {
      _buscarTrabApi(q.trim(), emp||'AMBAS').then(d => {
        if (d.success && d.data && d.data.length) {
          if (!window._trabajadoresCache) window._trabajadoresCache = {};
          d.data.forEach(t => { if (t.dni) { window._trabajadoresCache[String(t.dni).trim()] = t; window._indiceTrabs = window._indiceTrabs||{}; window._indiceTrabs[String(t.dni).trim()] = t; } });
          // Solo actualizar si el campo de búsqueda no cambió
          if (v('fTQ').trim() === q) tb.innerHTML = _renderTrabRows(d.data);
        }
      }).catch(() => {});
    }
    return;
  }
  // Sin resultados locales: revisar cache de query
  if (_busqQueryCache.has(cacheKey)) {
    console.log('[buscarTrab] query-cache hit:', cacheKey);
    tb.innerHTML = _renderTrabRows(_busqQueryCache.get(cacheKey));
    return;
  }
  // Llamar API
  tb.innerHTML='<tr><td colspan="14" class="empty">🔍 Buscando...</td></tr>';
  console.log('[buscarTrab] sin cache local — API q:', q, '| empresa:', emp||'AMBAS');
  try{
    const d=await _buscarTrabApi(q.trim(), emp||'AMBAS');
    if(!d.success||!d.data||!d.data.length){tb.innerHTML='<tr><td colspan="14" class="empty">⚠️ No se encontraron trabajadores</td></tr>';return;}
    if(!window._trabajadoresCache) window._trabajadoresCache={};
    if(!window._indiceTrabs) window._indiceTrabs={};
    d.data.forEach(t=>{ if(t.dni){ window._trabajadoresCache[String(t.dni).trim()]=t; window._indiceTrabs[String(t.dni).trim()]=t; }});
    _busqQueryCache.set(cacheKey, d.data);
    tb.innerHTML = _renderTrabRows(d.data);
  }catch(e){
    console.error('[buscarTrab] Error:', e);
    tb.innerHTML='<tr><td colspan="14" class="empty">❌ Error: '+e.message+'</td></tr>';
  }
}

let dniTO;
async function buscarDni(dni) {
  clearTimeout(dniTO);
  const r    = document.getElementById('trabRes');
  const spin = document.getElementById('at_dni_spin');
  r.style.display = 'none';
  if (dni.length < 7) return;
  const dniTrim = dni.trim();
  const _tDni0 = performance.now();

  // 1. Buscar en CACHE.atenciones (historial completo local)
  const cached = (CACHE.atenciones || atTodas || []).find(a => String(a.dni||'').trim() === dniTrim);
  if (cached) {
    console.log('[buscarDni] CACHE.atenciones hit: '+Math.round(performance.now()-_tDni0)+'ms | DNI:'+dniTrim);
    sv('at_nom', cached.nombre||''); sv('at_sex', cached.sexo||'');
    sv('at_emp', cached.empresa||USER.empresa||'RAPEL'); sv('at_fundo', cached.fundo||'');
    if (cached.cargo)   sv('at_cargo', cached.cargo);
    if (cached.ruta)    sv('at_ruta',  cached.ruta);
    if (cached.codigo)  sv('at_cod',   cached.codigo);
    if (cached.celular) sv('at_cel',   cached.celular);
    sv('at_fip', cached.fecha_inicio_periodo ? String(cached.fecha_inicio_periodo).split('T')[0] : '');
    sv('at_ftp', cached.fecha_termino_periodo ? String(cached.fecha_termino_periodo).split('T')[0] : '');
    if(USER.fundoHoy) sv('at_fac',USER.fundoHoy);
    else if(USER.fundos&&USER.fundos.length===1) sv('at_fac',USER.fundos[0]);
    else sv('at_fac',cached.fundo_actual||'');
    r.style.display='block'; r.style.background='#f0fdf4'; r.style.borderColor='#bbf7d0';
    r.textContent='✅ '+(cached.nombre||'')+' · '+(cached.empresa||'')+' · '+(cached.fundo||'')+' (caché)';
    setTimeout(()=>document.getElementById('at_cel').focus(), 50);
    /* _AT_AVISO_EN_PROCESO_V1 (16-dic-2026, reporte de los usuarios): este camino (el trabajador ya esta en la lista cargada, p. ej. vuelve a
       subsanar su atencion EN PROCESO de ayer) llenaba los datos y salia SIN consultar el historial: no salia el aviso "EN PROCESO -> Finalizar".
       Los otros dos caminos ya lo consultaban. */
    _chequearHistorialDNI(dniTrim);
    return;
  }

  // 2. Buscar en _indiceTrabs / _trabajadoresCache (índice local preconstruido)
  // Si el índice está vacío pero CACHE.atenciones tiene datos, construirlo ahora
  if (!window._indiceTrabs && (CACHE.atenciones||[]).length) {
    console.log('[buscarDni] índice vacío — construyendo lazy desde CACHE.atenciones ('+CACHE.atenciones.length+' reg)');
    _construirIndiceTrabs();
  }
  const _localT = (window._indiceTrabs && window._indiceTrabs[dniTrim]) || (window._trabajadoresCache && window._trabajadoresCache[dniTrim]);
  if (_localT) {
    console.log('[buscarDni] _trabajadoresCache hit: '+Math.round(performance.now()-_tDni0)+'ms | DNI:'+dniTrim);
    const t = _localT;
    sv('at_nom',t.nombre||''); sv('at_sex',t.sexo||'');
    sv('at_emp',t.empresa||USER.empresa||'RAPEL'); sv('at_fundo',t.fundo||'');
    sv('at_cargo',t.cargo||''); sv('at_ruta',t.ruta||'');
    sv('at_cod',t.codigo||''); sv('at_cel',t.celular||'');
    sv('at_fip', t.fecha_inicio_periodo ? String(t.fecha_inicio_periodo).split('T')[0] : '');
    sv('at_ftp', t.fecha_termino_periodo ? String(t.fecha_termino_periodo).split('T')[0] : '');
    if(USER.fundoHoy) sv('at_fac',USER.fundoHoy);
    else if(USER.fundos&&USER.fundos.length===1) sv('at_fac',USER.fundos[0]);
    else sv('at_fac',t.fundo_actual||'');
    r.style.display='block'; r.style.background='#f0fdf4'; r.style.borderColor='#bbf7d0';
    r.textContent='✅ '+(t.nombre||'')+' · '+(t.empresa||'')+' · '+(t.fundo||'')+' (caché)';
    setTimeout(()=>document.getElementById('at_cel').focus(), 50);
    _chequearHistorialDNI(dni);
    return;
  }

  // 3. A exactamente 8 dígitos → búsqueda API inmediata (sin debounce)
  if (dni.length === 8) {
    if(spin) spin.style.display = 'block';
    await buscarDniBtn();
    if(spin) spin.style.display = 'none';
    _chequearHistorialDNI(dni);
    return;
  }
  // 7 dígitos → debounce (evita llamadas innecesarias mientras se sigue escribiendo)
  const inp = document.getElementById('at_dni');
  inp.style.borderColor = '#3b82f6';
  inp.style.boxShadow = '0 0 0 2px #bfdbfe';
  dniTO = setTimeout(() => buscarDniBtn(), 300);
}

async function buscarDniBtn() {
  clearTimeout(dniTO);
  const dni=v('at_dni').trim();
  if(dni.length<2){mostrarToast('❌ Ingresa el DNI del trabajador','error');return;}
  const r=document.getElementById('trabRes');
  const inp=document.getElementById('at_dni');
  // Spinner solo en el campo DNI, no bloquear el formulario
  inp.style.borderColor='#3b82f6';
  inp.style.boxShadow='0 0 0 2px #bfdbfe';
  r.style.display='none';
  const _tApi0=performance.now();
  console.log('[buscarDniBtn] DNI enviado:', dni, '| empresa: AMBAS (Supabase) | cache size:', Object.keys(window._trabajadoresCache||{}).length);
  console.time('[buscarDniBtn] API');
  try{
    const _azRec=await buscarTrabajadorPorDniAzure(dni, '');
    const t=_mapTrabajadorAzureALegado(_azRec);
    console.timeEnd('[buscarDniBtn] API');
    console.log('[buscarDniBtn] API: '+Math.round(performance.now()-_tApi0)+'ms | encontrado:'+(!!t));
    if(t){
      sv('at_nom',t.nombre||''); sv('at_sex',t.sexo||'');
      sv('at_emp',t.empresa||USER.empresa||'RAPEL'); sv('at_fundo',t.fundo||'');
      sv('at_cargo',t.cargo||''); sv('at_ruta',t.ruta||'');
      sv('at_cod',t.codigo||''); sv('at_cel',t.celular||'');
      sv('at_fip', t.fecha_inicio_periodo ? String(t.fecha_inicio_periodo).split('T')[0] : '');
      sv('at_ftp', t.fecha_termino_periodo ? String(t.fecha_termino_periodo).split('T')[0] : '');
      // Fundo actual = fundo del supervisor (no del trabajador)
      if(USER.fundoHoy) sv('at_fac',USER.fundoHoy);
      else if(USER.fundos&&USER.fundos.length===1) sv('at_fac',USER.fundos[0]);
      else sv('at_fac',t.fundo_actual||'');
      // Guardar en cache para futuras búsquedas sin API
      if(!window._trabajadoresCache) window._trabajadoresCache={};
      window._trabajadoresCache[dni]=t;
      r.style.display='block';r.style.background='#f0fdf4';r.style.borderColor='#bbf7d0';
      r.textContent='✅ '+t.nombre+' · '+t.empresa+' · '+(t.fundo||'');
      setTimeout(()=>document.getElementById('at_cel').focus(), 50);
    }else{
      r.style.display='block';
      r.style.background='#fef2f2';r.style.borderColor='#fecaca';
      r.textContent='❌ No se encontró trabajador con DNI: '+dni;
    }
  }catch(e){
    console.timeEnd('[buscarDniBtn] API');
    console.error('[buscarDniBtn] Error:',e);
    r.style.display='block';
    r.textContent='❌ Error de conexión: '+(window.rlMsgError?rlMsgError(e):e.message);
  }finally{
    // Restaurar estilo del campo DNI
    inp.style.borderColor='';
    inp.style.boxShadow='';
  }
}

function regAt(dni,nom,emp,fundo,cargo,sexo,ruta,cod,fac,cel,fip,ftp){
  abrirAt();
  setTimeout(()=>{
    sv('at_dni',dni);sv('at_nom',nom);sv('at_emp',emp);sv('at_fundo',fundo);
    sv('at_cargo',cargo);sv('at_sex',sexo);sv('at_ruta',ruta);sv('at_cod',cod);sv('at_fac',fac);sv('at_cel',cel);
    sv('at_fip',fip||'');sv('at_ftp',ftp||'');
    const r=document.getElementById('trabRes');r.style.display='block';r.textContent='✅ '+nom+' · '+emp;
  },100);
  ir('atenciones',null);
}

// CONSULTA POR DNI
/* _COLUMNAS_AT_V1: una celda de la tabla de Consulta por DNI (texto escapado) */
function _celdaConsultaDNI(a, k) {
  var v = a[k]; if (v === null || v === undefined) v = '';
  if (k.indexOf('fecha') === 0 || k === 'cumpleanos') v = fmtF(v);
  var t = String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (k === 'empresa') return '<td><span class="bg ' + empC(v) + '">' + t + '</span></td>';
  if (k === 'estado') return '<td><span class="bg ' + estC(v) + '">' + t + '</span></td>';
  if (k === 'dias_transcurridos') return '<td style="text-align:center;font-weight:700">' + t + '</td>';
  if (k === 'nombre' || k === 'observaciones' || k === 'detalle_documento') return '<td style="min-width:160px">' + t + '</td>';
  return '<td style="white-space:nowrap">' + t + '</td>';
}
async function consultarDNI() {
  const dni = v('cDNI').trim();
  const fDesde = v('cFechaDesde');
  const fHasta = v('cFechaHasta');
  const responsable = v('cResponsable');
  const esAdminUser = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  const anio = esAdminUser ? (v('cAnio') || new Date().getFullYear().toString()) : new Date().getFullYear().toString();

  if (!dni && !fDesde && !fHasta && !responsable) {
    mostrarToast('❌ Ingresá un DNI (para historial) o un rango de fechas (para atenciones del responsable)', 'error');
    return;
  }
  // _DUAL_MODO_V1 — Mostrar en qué modo se está consultando
  if (dni) {
    console.log('[consultarDNI] MODO HISTORIAL — buscando todas las atenciones del DNI', dni);
    if (fDesde || fHasta || responsable) {
      console.log('[consultarDNI] NOTA: en modo DNI se ignoran fechas/responsable (es historial completo)');
    }
  } else {
    console.log('[consultarDNI] MODO RANGO — atenciones del responsable', responsable || '(todos)', 'entre', fDesde, 'y', fHasta);
  }
  if (dni && dni.length < 7) {
    mostrarToast('❌ DNI debe tener 7 u 8 dígitos', 'error');
    return;
  }
  if (fDesde && fHasta && fDesde > fHasta) {
    mostrarToast('❌ La fecha desde no puede ser mayor que la fecha hasta', 'error');
    return;
  }

  document.getElementById('consultaResult').innerHTML = '<div class="empty">🔍 Consultando...</div>';

  try {
    const params = { action: 'consultaDNI', rol: USER.rol };
    if (dni)         params.dni = dni;
    if (anio)        params.anio = anio;
    if (fDesde)      params.fechaDesde = fDesde;
    if (fHasta)      params.fechaHasta = fHasta;
    if (responsable) params.supervisor = responsable;

    // _CONSULTA_DNI_AZURE_V1 - historial por DNI via Azure (rapido) con fallback a GAS
    let d = null;
    const _anioActual = String(new Date().getFullYear());
    /* _CONSULTA_AZURE_V1 (27-ago-2026) — ahora TODAS las consultas van a Azure.
       ANTES solo iban las de DNI de 8 digitos del anio en curso; el resto caia
       a la hoja de calculo, que es lo que demoraba 15-20 minutos por rango de
       fechas. Si Azure falla o no devuelve nada, se sigue usando la hoja. */
    /* CONSULTA_AZURE_V3 (25-ago-2026): si Azure responde SIN resultados ya no se
       lanza sola la busqueda en la hoja de calculo, que puede demorar varios
       minutos. Se le muestra el resultado al usuario y el decide. */
    window._azVacio = false;
    try { d = window._forzarHoja ? null : await _consultaAzureFull(params); }
    catch (eAz) { console.warn('[consultarDNI] Supabase fallo -> hoja de calculo:', eAz.message); d = null; }

    if (!d && window._azVacio && !window._forzarHoja) {
      document.getElementById('consultaResult').innerHTML =
        '<div class="empty" style="text-align:left">' +
        '<div style="font-size:15px;margin-bottom:6px">No se encontraron atenciones con esos filtros.</div>' +
        '<div style="font-size:12.5px;color:#475569;margin-bottom:12px">' +
        'La busqueda se hizo en Supabase, que tiene todo el historial (2024, 2025 y 2026).</div>' +   /* _DNI_SOLO_SB_V1 (07-dic-2026): ya no hay boton para buscar en la hoja de Google */
        '</div>';
      return;
    }

    if (!d) {
      if (window._forzarHoja) {
        document.getElementById('consultaResult').innerHTML =
          '<div class="empty">Buscando en la hoja de calculo... esto puede demorar varios minutos. No cierres la pagina.</div>';
      }
      window._forzarHoja = false;
      d = await apiGet(params);
    }
    window._forzarHoja = false;
    if (!d.success) {
      document.getElementById('consultaResult').innerHTML = '<div class="empty">❌ ' + d.error + '</div>';
      return;
    }
    if (!d.data || !d.data.length) {
      document.getElementById('consultaResult').innerHTML = '<div class="empty">No se encontraron atenciones con esos filtros</div>';
      return;
    }
    window._consultaDNIResultados = d.data;
    const t = d.trabajador || {};

    const cabecera = t.nombre
      ? `<div class="dni-perfil">
           <div class="dni-av">${(t.nombre||'?').charAt(0)}</div>
           <div>
             <div class="dni-nombre">${t.nombre||'Trabajador'}</div>
             <div class="dni-info">DNI: ${t.dni||dni} · ${t.empresa||''} · ${t.cargo||''} · ${t.fundo||''}</div>
           </div>
           <div style="margin-left:auto;text-align:right">
             <div style="font-family:'Barlow Condensed',sans-serif;font-size:28px;font-weight:800">${d.data.length}</div>
             <div style="font-size:10px;opacity:.7">ATENCIONES</div>
           </div>
         </div>`
      : `<div class="dni-perfil">
           <div>
             <div class="dni-nombre">Resultados de búsqueda</div>
             <div class="dni-info">${fDesde||'inicio'} → ${fHasta||'hoy'}${responsable ? ' · Responsable: ' + responsable : ''}</div>
           </div>
           <div style="margin-left:auto;text-align:right">
             <div style="font-family:'Barlow Condensed',sans-serif;font-size:28px;font-weight:800">${d.data.length}</div>
             <div style="font-size:10px;opacity:.7">ATENCIONES</div>
           </div>
         </div>`;

    document.getElementById('consultaResult').innerHTML = `
      <div class="dni-result">
        ${cabecera}
        <div class="tw">
          <table><thead><tr>${COLS_CONSULTA_DNI.map(c => `<th style="white-space:nowrap">${c.label}</th>`).join('')}</tr></thead>   <!-- _COLUMNAS_AT_V1: todas las columnas -->
          <tbody>${d.data.map(a => `<tr>${COLS_CONSULTA_DNI.map(c => _celdaConsultaDNI(a, c.key)).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </div>`;
  } catch(e) {
    document.getElementById('consultaResult').innerHTML = '<div class="empty">❌ Error de conexión: ' + (window.rlMsgError?rlMsgError(e):e.message) + '</div>';
  }
}

async function _cargarResponsables() {
  const sel = document.getElementById('cResponsable');
  if (!sel) return;
  // Evitar recargas repetidas si ya está cargado (más de 1 opción)
  if (sel.options.length > 1 && sel.dataset.cargando !== 'pending') {
    console.log('[_cargarResponsables] ya cargado con ' + sel.options.length + ' opciones');
    return;
  }
  sel.dataset.cargando = 'pending';
  const fDesde = v('cFechaDesde');
  const fHasta = v('cFechaHasta');
  const valorActual = sel.value;
  console.log('[_cargarResponsables] cargando... desde=' + (fDesde||'-') + ' hasta=' + (fHasta||'-'));
  try {
    // _CONSULTA_DROPDOWN_FIX_V2 - cargar SIEMPRE todos los responsables (rango amplio 2000-2100), sin depender del filtro de fecha del usuario
    const params = { action: 'getResponsablesEnRango', fechaDesde: '2000-01-01', fechaHasta: '2100-12-31' };
    const d = await apiGet(params);
    console.log('[_cargarResponsables] respuesta GAS:', d);
    if (d.success && Array.isArray(d.data) && d.data.length) {
      let html = '<option value="">Todos los responsables</option>';
      d.data.forEach(u => { html += '<option value="' + u + '">' + u + '</option>'; });
      sel.innerHTML = html;
      if (valorActual && d.data.includes(valorActual)) sel.value = valorActual;
      console.log('[_cargarResponsables] ' + d.data.length + ' responsables cargados');
    } else if (d.error) {
      console.warn('[_cargarResponsables] backend GAS no tiene la accion. PEGAR el PATCH GAS de Consulta DNI. Error:', d.error);
      mostrarToast('⚠️ Backend GAS no tiene getResponsablesEnRango. Aplicá el patch GAS.', 'error');
    } else {
      console.log('[_cargarResponsables] sin responsables en el rango');
    }
  } catch(e) {
    console.warn('[_cargarResponsables] error:', e);
  } finally {
    sel.dataset.cargando = 'done';
  }
}

// RESUMEN GENERAL — sección extraída a resumen.html
async function cargarResumen() {
  if (!document.getElementById('supR')) {
    console.log('[cargarResumen] sección Resumen General extraída a resumen.html — ver location.href en navRes');
    return; // sección ya no existe en dashboard
  }
  const emp=v('rEmp'), mes=v('rMes'), anio=v('rAnio');
  // Si hay año, enviar también al backend para filtrar
  const params = {action:'getResumenGeneral', empresa:emp, mes, anio};
  try{
    const d=await apiGet(params);
    if(!d.success)return;
    CACHE.resumen=d.data;
    resData=d.data.lista||[];
    // Poblar select supervisores
    const supSel=document.getElementById('rFiltroSup');
    if(supSel){ const sups=[...new Set(resData.map(a=>a.supervisor).filter(Boolean))].sort(); while(supSel.options.length>1) supSel.remove(1); sups.forEach(s=>{const o=document.createElement('option');o.value=s;o.textContent=s;supSel.appendChild(o);}); }
    document.getElementById('rT').textContent=resData.length;
    document.getElementById('rP').textContent=resData.filter(a=>String(a.estado).toUpperCase()==='EN PROCESO').length;
    document.getElementById('rR').textContent=resData.filter(a=>String(a.estado).toUpperCase()==='FINALIZADO').length;
    const ps=d.data.porSupervisor||{};
    document.getElementById('supR').innerHTML=Object.entries(ps).length?
      Object.entries(ps).sort((a,b)=>b[1].total-a[1].total).map(([k,val])=>`
        <div class="sup-row">
          <div><div class="sup-n">${val.nombre}</div></div>
          <div class="sup-sts">
            <div class="sup-st"><div class="n">${val.total}</div><div class="l">Total</div></div>
            <div class="sup-st"><div class="n" style="color:#f97316">${val.pendientes}</div><div class="l">Pend.</div></div>
            <div class="sup-st"><div class="n" style="color:#3b82f6">${val.enProceso}</div><div class="l">Proc.</div></div>
            <div class="sup-st"><div class="n" style="color:#22c55e">${val.resueltos}</div><div class="l">Resuelto</div></div>
          </div>
        </div>`).join('') :
      '<div class="empty">No hay datos</div>';
    filtrarRes();
  }catch(e){ console.error('cargarResumen:', e); }
}

function filtrarRes() {
  const emp=v('rFE'), est=v('rFEst');
  const filtEst = v('rFiltroEst') || '';
  const filtSup = v('rFiltroSup') || '';
  const filtAnio = v('rAnio') || '';
  const lista=resData.filter(a=>
    (!emp  || a.empresa===emp) &&
    (!est  || String(a.estado||'').toUpperCase()===est) &&
    (!filtEst || String(a.estado||'').toUpperCase()===filtEst) &&
    (!filtSup || String(a.supervisor||'').toLowerCase().includes(filtSup.toLowerCase())) &&
    (!filtAnio|| String(a.anio||a.fecha_atencion||'').substring(0,4)===filtAnio)
  );
  window._resFiltradas = lista;
  setTimeout(()=>dibujarGraficosResumen(lista),100);
  document.getElementById('tbRes').innerHTML=lista.length?
    lista.map(a=>`<tr>
      <td>${a.nro||''}</td><td>${fmtF(a.fecha_atencion)}</td>
      <td><strong>${escH(a.dni)}</strong></td><td>${escH(a.nombre)}</td>
      <td><span class="bg ${empC(a.empresa)}">${a.empresa||''}</span></td>
      <td>${a.detalle_documento||''}</td><td>${a.supervisor||''}</td>
      <td><span class="bg ${estC(a.estado)}">${a.estado||''}</span></td>
      <td><button class="btn-a bv" onclick="verDet('${a.nro}','res')">Ver</button></td>
    </tr>`).join('') :
    '<tr><td colspan="9" class="empty">No hay registros</td></tr>';
}

// REPORTE CORREO
// Calcula el resumen agrupado localmente (empresa / tipo doc / responsable)
function _calcularResumenCorreo(data) {
  const mapa = {};
  data.forEach(a => {
    const key = (a.empresa||'—')+'||'+(a.detalle_documento||'—')+'||'+(a.responsable_recepcion||'—');
    if (!mapa[key]) mapa[key] = { empresa:a.empresa||'—', tipo:a.detalle_documento||'—', responsable:a.responsable_recepcion||'—', cantidad:0 };
    mapa[key].cantidad++;
  });
  return Object.values(mapa).sort((a,b) => a.empresa.localeCompare(b.empresa));
}

async function generarCorreo() {
  const fi=v('cFI'), ff=v('cFF');
  if(!fi||!ff){mostrarToast('❌ Selecciona el rango de fechas','error');return;}
  if(fi>ff){mostrarToast('❌ La fecha inicio no puede ser mayor a la fecha fin','error');return;}
  // BUG2: deshabilitar botón mientras procesa
  const _btnGen = document.getElementById('btnGenerarCorreo');
  if (_btnGen) { _btnGen.disabled = true; _btnGen.textContent = '⏳ Generando...'; }
  document.getElementById('correoPreview').innerHTML='<div class="empty">⏳ Generando reporte...</div>';
  try{
    let datos, resumen, total;
    const empFiltro   = v('cEmp');
    const respFiltro  = getRespSeleccionados(); // [] = todos

    console.log('[reporte] Parámetros — fecha_inicio:', fi, '| fecha_fin:', ff,
      '| empresa:', empFiltro || 'TODAS', '| responsables:', respFiltro.length ? respFiltro : 'todos');

    // ── Para admins: asegurar que historialAtenciones esté cargado ──
    const esAdminR = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
    // Solo llamar API si no hay ningún caché local disponible
    const _cacheLocal = CACHE.historialAtenciones || CACHE.atenciones || [];
    if (esAdminR && !CACHE.historialAtenciones && !_cacheLocal.length) {
      document.getElementById('correoPreview').innerHTML = '<div class="empty">⏳ Cargando historial completo...</div>';
      try {
        const dH = await apiGet({action:'getAtencionesOptimizado', usuario:USER.usuario,
          nombre:USER.nombre||USER.usuario, rol:USER.rol, empresa:'', historial:true});
        if (dH.success && dH.data) {
          CACHE.historialAtenciones = dH.data;
          console.log('[reporte] Historial cargado:', dH.data.length, 'registros');
        }
      } catch(eH) { console.warn('[reporte] No se pudo cargar historial:', eH); }
    }

    // ── Intentar desde caché primero ──
    let historial = _atMiArea(CACHE.historialAtenciones || CACHE.atenciones || []);   /* _AT_AMBAS_BS_V1 */
    /* _REPORTE_RANGO_V1 (20-oct-2026): la memoria de la pantalla solo guarda los ultimos dias (REFRESCO_AT_V1),
       asi que un rango anterior salia "No se encontraron atenciones" y Google tardaba minutos. Si la memoria no
       cubre la fecha inicio, se traen las atenciones del rango desde Azure (/atenciones?desde&hasta, solo lectura).
       El filtro por supervisor, responsable y empresa de abajo es el mismo. Si Azure falla: camino de siempre. */
    let _rangoAzOk = false;
    try {
      const _fechasMem = historial.map(a => String(a.fecha_atencion instanceof Date ? a.fecha_atencion.toISOString() : (a.fecha_atencion || '')).substring(0, 10)).filter(Boolean).sort();
      if (!historial.length || !_fechasMem.length || _fechasMem[0] > fi) {
        document.getElementById('correoPreview').innerHTML = '<div class="empty">⏳ Buscando atenciones del rango...</div>';
        const _azTraer = async (pag) => {
          let u = AZURE_FN_BASE + '/atenciones?limit=1000&page=' + pag + '&desde=' + encodeURIComponent(fi) + '&hasta=' + encodeURIComponent(ff);
          if (typeof AZURE_FN_KEY_ATLIST !== 'undefined' && AZURE_FN_KEY_ATLIST) u += '&code=' + encodeURIComponent(AZURE_FN_KEY_ATLIST);
          const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
          const to = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} }, 25000);
          try { const r = await fetch(u, ctl ? { signal: ctl.signal } : undefined); if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); if (!j || !j.success) throw new Error('sin datos'); return j; }
          finally { clearTimeout(to); }
        };
        const _j1 = await _azTraer(1);
        let _lista = (_j1.data || []).slice();
        const _pags = Math.min(Math.ceil(Number(_j1.total || _lista.length) / 1000), 12);
        for (let _p = 2; _p <= _pags; _p++) { const _jp = await _azTraer(_p); _lista = _lista.concat(_jp.data || []); }
        ['fecha_atencion', 'fecha_inicio_doc', 'fecha_termino_doc', 'fecha_inicio_periodo', 'fecha_termino_periodo', 'fecha_registro', 'fecha_creacion']
          .forEach(c => _lista.forEach(a => { if (a && a[c]) a[c] = String(a[c]).substring(0, 10); }));
        historial = _lista; _rangoAzOk = true;
        console.log('[_REPORTE_RANGO_V1] ' + _lista.length + ' atenciones del ' + fi + ' al ' + ff + ' desde Supabase');
      }
    } catch (eRango) { console.warn('[_REPORTE_RANGO_V1] Supabase no respondio, se usa el camino de siempre:', eRango && eRango.message); }
    console.log('[reporte] Caché disponible:', historial.length, 'registros');

    if (historial.length > 0 || _rangoAzOk) {   /* _REPORTE_RANGO_V1 */
      // Skeleton loading mientras filtra localmente (instantáneo tras render)
      document.getElementById('correoPreview').innerHTML = `
        <div style="margin-top:20px;background:#fff;border:1px solid var(--bd);border-radius:12px;padding:20px">
          <div style="height:14px;background:#e2e8f0;border-radius:4px;width:38%;margin-bottom:16px"></div>
          <div style="height:11px;background:#e2e8f0;border-radius:4px;width:55%;margin-bottom:8px"></div>
          <div style="height:11px;background:#e2e8f0;border-radius:4px;width:70%;margin-bottom:8px"></div>
          <div style="height:11px;background:#e2e8f0;border-radius:4px;width:42%;margin-bottom:16px"></div>
          <div style="height:80px;background:#e2e8f0;border-radius:4px;margin-bottom:12px"></div>
          <div style="height:120px;background:#e2e8f0;border-radius:4px"></div>
        </div>`;
      await new Promise(r => setTimeout(r, 0));
      // Filtrar localmente — sin llamar a la API
      const ROLES_ADMIN_CORREO = ['administrador','administrador 01','administrador 02','coordinador','jefa_rl'];
      const _rolNormCorreo = String(USER.rol || '').trim().toLowerCase();
      const _esAdminCorreo = ROLES_ADMIN_CORREO.indexOf(_rolNormCorreo) >= 0;
      // Normalizar acentos + lower + trim — coherente con getVisitas (codigo.gs:976)
      const _normSupCorreo = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
      const _supNm  = _normSupCorreo(USER.nombre);
      const _supUsr = _normSupCorreo(USER.usuario);
      const candidatos = historial.filter(a => {
        const fNorm = (a.fecha_atencion instanceof Date)
          ? a.fecha_atencion.toISOString().substring(0, 10)
          : String(a.fecha_atencion || '').substring(0, 10).replace(/T.*/, '');
        const matchFecha = fNorm >= fi && fNorm <= ff;
        const matchEmp   = !empFiltro || empFiltro === 'AMBAS' || a.empresa === empFiltro;
        const aResp = String(a.responsable_recepcion || '').trim().toLowerCase();
        const matchResp = !respFiltro.length || respFiltro.some(resp => {
          const r = resp.trim().toLowerCase();
          return aResp.includes(r.substring(0, 6)) || r.includes(aResp.substring(0, 6));
        });
        // Filtro supervisor robusto: admins ven todo; supervisores matchean por usuario_sistema (exacto) o nombre normalizado (sin acentos)
        let matchSup = _esAdminCorreo;
        if (!matchSup) {
          const sv = _normSupCorreo(a.supervisor);
          const us = _normSupCorreo(a.usuario_sistema);
          if (us && us === _supUsr) {
            matchSup = true;
          } else if (sv) {
            matchSup = sv === _supNm
                    || sv === _supUsr
                    || (_supNm  && sv.indexOf(_supNm)  >= 0)
                    || (_supNm  && _supNm.indexOf(sv)  >= 0)
                    || (_supUsr && sv.indexOf(_supUsr) >= 0);
          }
        }
        return matchFecha && matchEmp && matchResp && matchSup;
      });
      console.log('[reporte] Registros en caché para el rango:', candidatos.length,
        '| supervisor filtro:', _esAdminCorreo ? 'ADMIN (todos)' : (_supNm || _supUsr));
      if (!candidatos.length) {
        document.getElementById('correoPreview').innerHTML =
          '<div class="empty">⚠️ No se encontraron atenciones en ese rango de fechas.<br><button class="btn-n" onclick="nuevaBusquedaCorreo()" style="margin-top:10px;padding:8px 18px;font-size:12px">🔄 Nueva búsqueda</button></div>';
        return;
      }
      datos   = candidatos;
      resumen = _calcularResumenCorreo(datos);
      total   = datos.length;
    } else {
      // Caché vacío → llamar API
      // fecha_inicio/fecha_fin vienen de inputs type=date → formato yyyy-MM-dd correcto
      // usuario = login key para filtro supervisor; nombre = nombre completo para matching
      const params = {
        action:        'getReporteCorreo',
        fecha_inicio:  fi,
        fecha_fin:     ff,
        empresa:       empFiltro || (USER.empresa || ''),
        responsables:  respFiltro.join(','),
        rol:           USER.rol,
        usuario:       USER.usuario,
        nombre:        USER.nombre || USER.usuario
      };
      console.log('[reporte] Caché vacío — llamando API con params:', JSON.stringify(params));
      const d = await apiGet(params);
      console.log('[reporte] Respuesta API — success:', d.success,
        '| total:', d.total, '| registros:', d.data ? d.data.length : 0);
      if (d.hojasInfo) {
        d.hojasInfo.forEach(h => console.log('[reporte] Hoja', h.hoja, '→', h.encontrados, 'registros en rango'));
      }
      if(!d.success){document.getElementById('correoPreview').innerHTML='<div class="empty">❌ '+d.error+'<br><button class="btn-n" onclick="nuevaBusquedaCorreo()" style="margin-top:10px;padding:8px 18px;font-size:12px">🔄 Nueva búsqueda</button></div>';return;}
      if(!d.data||!d.data.length){
        document.getElementById('correoPreview').innerHTML='<div class="empty">⚠️ No se encontraron atenciones en ese rango de fechas.<br><button class="btn-n" onclick="nuevaBusquedaCorreo()" style="margin-top:10px;padding:8px 18px;font-size:12px">🔄 Nueva búsqueda</button></div>';
        return;
      }
      datos   = d.data;
      resumen = d.resumen || _calcularResumenCorreo(datos);
      total   = d.total  || datos.length;
    }

    const hora=new Date().getHours();
    const saludo=hora<12?'Buenos días':hora<19?'Buenas tardes':'Buenas noches';
    const fiF=fmtFLargo(fi), ffF=fmtFLargo(ff);
    const para = getParaFinal();
    const cc = getCCFinal();
    const empLabel = (!empFiltro || empFiltro === 'AMBAS') ? 'Todas las empresas' : empFiltro;
    const asunto = `Reporte RR.LL. - ${empLabel} | ${fiF} al ${ffF}`;

    // Guardar datos para exportar Excel (incluye emp para nombre de archivo)
    _correoData = { total, fi, ff, asunto, emp: empFiltro || 'AMBAS', data: datos, resumen, fechaInicio: fi, fechaFin: ff };

    // Construir cuerpo HTML profesional (usado en preview y como cuerpo del correo)
    const _htmlBody = _construirHTMLEmailBody(datos, resumen, fi, ff, total, saludo, USER.usuario);

    document.getElementById('correoPreview').innerHTML=`
      <div style="margin-top:20px;background:#fff;border:1px solid var(--bd);border-radius:12px;padding:20px">
        <div style="font-size:13px;font-weight:700;color:var(--azul);margin-bottom:14px">📋 Vista Previa del Correo</div>
        <div style="background:#f8fafc;border-radius:8px;padding:14px;font-size:12px;line-height:1.7;margin-bottom:12px">
          <p><strong>Para:</strong> ${para}</p>
          <p><strong>CC:</strong> ${cc}</p>
          <p><strong>Asunto:</strong> ${asunto}</p>
        </div>
        <div id="correoBodyContent" style="background:#fff;padding:10px 0">${_htmlBody}</div>
        <div style="margin-top:16px;padding:12px;background:#fef9c3;border-radius:8px;font-size:11px;color:#854d0e">
          <strong>⚠️ Outlook clásico:</strong> Al hacer clic en "Enviar por Outlook", el Excel se descargará automáticamente. Adjúntalo manualmente al correo.
        </div>
        <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn-n" onclick="enviarConConfirmacion()" style="padding:10px 20px">
            📧 Enviar por Outlook
          </button>
          <button class="btn-n" id="btnCopiarHTML" onclick="copiarHTMLCorreo(this)" style="padding:10px 20px;background:#1e40af">
            📋 Copiar HTML
          </button>
          <button class="btn-n" onclick="exportarCorreoExcel()" style="padding:10px 20px;background:#1a7f4b">
            📥 Exportar Excel
          </button>
          <button class="btn-n" onclick="nuevaBusquedaCorreo()" style="padding:10px 20px;background:#64748b">
            🔄 Nueva búsqueda
          </button>
        </div>
        <div id="instruccionesEnvio"></div>
      </div>`;
    // Guardar HTML completo del correo (cuerpo listo para pegar en Outlook)
    window._vistaPreviewHTML = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="font-family:Tahoma,sans-serif;font-size:10pt;background:#ffffff;margin:20px 24px">${_htmlBody}</body></html>`;
    _correoData.htmlPreview = window._vistaPreviewHTML;
    // AUTO: enviar reporte sin esperar otro click
    setTimeout(() => _enviarReporteAuto(), 400);
  }catch(e){
    document.getElementById('correoPreview').innerHTML=`<div class="empty">❌ Error de conexión: ${(window.rlMsgError?rlMsgError(e):e.message)}<br><button class="btn-n" onclick="nuevaBusquedaCorreo()" style="margin-top:10px;padding:8px 18px;font-size:12px">🔄 Nueva búsqueda</button></div>`;
  }finally{
    // BUG2: siempre rehabilitar el botón al terminar
    const _b=document.getElementById('btnGenerarCorreo');
    if(_b){_b.disabled=false;_b.textContent='🔍 Generar Vista Previa';}
  }
}

let _correoData = {};

// ── Copia el HTML del correo al portapapeles ──────────────────────────────
function copiarHTMLCorreo(btn) {
  const html = _correoData.htmlPreview || '';
  if (!html) { mostrarToast('❌ Genera primero la vista previa', 'error'); return; }
  if (!navigator.clipboard) { mostrarToast('❌ Portapapeles no disponible en este navegador', 'error'); return; }
  const blob = new Blob([html], { type: 'text/html' });
  const item = new ClipboardItem({ 'text/html': blob });
  navigator.clipboard.write([item]).then(() => {
    mostrarToast('✅ HTML copiado. Pega con Ctrl+V en el cuerpo de Outlook.', 'ok');
    if (btn) { const prev = btn.textContent; btn.textContent = '✅ Copiado'; setTimeout(() => { btn.textContent = prev; }, 2000); }
  }).catch(() => mostrarToast('❌ No se pudo copiar al portapapeles', 'error'));
}

// ── Construye el cuerpo HTML del correo (Tahoma 10pt, tablas azul/EEF2FF) ─

// ─── ARMAR HTML DEL RESUMEN AGRUPADO (formato igual al Excel) ──────
function _armarHTMLResumenAgrupado(datos) {
  const HDR = '#1B3A6B', SUBTOT = '#E5E7EB', TOT_EMP = '#CBD5E1', TOT_GEN = '#94A3B8';
  const grupos = {};
  (datos || []).forEach(d => {
    const empresa     = String(d.empresa || '').trim().toUpperCase() || 'SIN EMPRESA';
    const responsable = String(d.responsable_recepcion || '').trim().toUpperCase() || '(SIN RESPONSABLE)';
    const detalle     = String(d.detalle_documento || '').trim().toUpperCase() || '(SIN DETALLE)';
    const key = empresa + '||' + responsable;
    if (!grupos[key]) grupos[key] = { empresa: empresa, responsable: responsable, detalles: {} };
    grupos[key].detalles[detalle] = (grupos[key].detalles[detalle] || 0) + 1;
  });
  const claves = Object.keys(grupos).sort();
  const TH = 'padding:7px 10px;text-align:left;border:1px solid #9ab;background:' + HDR + ';color:#fff;font-family:Tahoma,sans-serif;font-size:10pt;font-weight:700';
  const THC = 'padding:7px 10px;text-align:center;border:1px solid #9ab;background:' + HDR + ';color:#fff;font-family:Tahoma,sans-serif;font-size:10pt;font-weight:700';
  const TD = 'padding:6px 10px;border:1px solid #cdd;font-family:Tahoma,sans-serif;font-size:10pt';
  const TDC = 'padding:6px 10px;border:1px solid #cdd;text-align:center;font-family:Tahoma,sans-serif;font-size:10pt';

  let h = '<p style="font-weight:700;margin:0 0 6px;font-family:Tahoma,sans-serif;font-size:10pt">RESUMEN POR EMPRESA / RESPONSABLE / DETALLE DE DOCUMENTO:</p>';
  h += '<table style="border-collapse:collapse;font-family:Tahoma,sans-serif;font-size:10pt;width:100%">';
  h += '<thead><tr>';
  h += '<th style="' + TH + '">EMPRESA</th>';
  h += '<th style="' + TH + '">RESPONSABLE DE RECEPCIONAR DOCUMENTO</th>';
  h += '<th style="' + TH + '">DETALLE DEL DOCUMENTO</th>';
  h += '<th style="' + THC + '">Total</th>';
  h += '</tr></thead><tbody>';

  let totalGeneral = 0, empresaActual = null, totalEmpresa = 0;
  claves.forEach(k => {
    const g = grupos[k];
    if (empresaActual !== null && empresaActual !== g.empresa) {
      h += '<tr style="background:' + TOT_EMP + ';font-weight:700">';
      h += '<td style="' + TD + '" colspan="3"><strong>Total ' + empresaActual + '</strong></td>';
      h += '<td style="' + TDC + '"><strong>' + totalEmpresa + '</strong></td>';
      h += '</tr>';
      totalEmpresa = 0;
    }
    empresaActual = g.empresa;
    const detalles = Object.keys(g.detalles).sort();
    let totalResp = 0;
    detalles.forEach(det => {
      const cant = g.detalles[det];
      h += '<tr>';
      h += '<td style="' + TD + '">' + g.empresa + '</td>';
      h += '<td style="' + TD + '">' + g.responsable + '</td>';
      h += '<td style="' + TD + '">' + det + '</td>';
      h += '<td style="' + TDC + '">' + cant + '</td>';
      h += '</tr>';
      totalResp += cant;
    });
    h += '<tr style="background:' + SUBTOT + ';font-weight:700">';
    h += '<td style="' + TD + '">' + g.empresa + '</td>';
    h += '<td style="' + TD + '" colspan="2"><strong>Total ' + g.responsable + '</strong></td>';
    h += '<td style="' + TDC + '"><strong>' + totalResp + '</strong></td>';
    h += '</tr>';
    totalEmpresa += totalResp;
    totalGeneral += totalResp;
  });
  if (empresaActual) {
    h += '<tr style="background:' + TOT_EMP + ';font-weight:700">';
    h += '<td style="' + TD + '" colspan="3"><strong>Total ' + empresaActual + '</strong></td>';
    h += '<td style="' + TDC + '"><strong>' + totalEmpresa + '</strong></td>';
    h += '</tr>';
  }
  h += '<tr style="background:' + TOT_GEN + ';font-weight:700;color:#fff">';
  h += '<td style="' + TD + ';color:#fff" colspan="3"><strong>Total general</strong></td>';
  h += '<td style="' + TDC + ';color:#fff"><strong>' + totalGeneral + '</strong></td>';
  h += '</tr></tbody></table>';
  return h;
}

function _construirHTMLEmailBody(datos, resumen, fi, ff, total, saludo, usuario) {
  const HDR     = '#1B3A6B';
  const ALT     = '#EEF2FF';
  const TH_STY  = `style="padding:7px 10px;text-align:left;border:1px solid #9ab;background:${HDR};color:#fff;font-family:Tahoma,sans-serif;font-size:10pt;font-weight:700"`;
  const TH_C    = `style="padding:7px 10px;text-align:center;border:1px solid #9ab;background:${HDR};color:#fff;font-family:Tahoma,sans-serif;font-size:10pt;font-weight:700"`;
  const TH_S    = `style="padding:6px 8px;text-align:left;border:1px solid #9ab;background:${HDR};color:#fff;font-family:Tahoma,sans-serif;font-size:9pt;font-weight:700;white-space:nowrap"`;
  const fiF     = fmtFLargo(fi), ffF = fmtFLargo(ff);
  const cargo   = CARGOS_USUARIOS[usuario] || 'Asistente de Relaciones Laborales';

  let h = `<div style="font-family:Tahoma,sans-serif;font-size:10pt;color:#222;line-height:1.8;background:#fff">`;

  // Saludo
  h += `<p style="margin:0 0 6px">Estimados, ${saludo}.</p>`;
  h += `<p style="margin:0 0 6px">Se adjunta el archivo Excel con el registro de atenciones registradas entre el <strong>${fiF}</strong> y el <strong>${ffF}</strong>.</p>`;
  h += `<p style="margin:0 0 16px">Total de atenciones: <strong>${total}</strong></p>`;

  // ── Tabla resumen agrupado (igual al Excel) ──
  h += _armarHTMLResumenAgrupado(datos);

  // ── Firma ────────────────────────────────────────────────────────────────
  h += `<div style="margin-top:20px;padding-top:14px;border-top:2px solid #d1d5db;font-family:Tahoma,sans-serif;font-size:10pt">`;
  h += `<p style="margin:0 0 4px">Atentamente,</p>`;
  h += `<p style="margin:0 0 2px"><strong>${USER.nombre||'Equipo RL'}</strong></p>`;
  h += `<p style="margin:0 0 2px;color:#555">${cargo}</p>`;
  h += `<p style="margin:0;color:#555">Verfrut / Rapel — Sistema RL v3.0</p>`;
  h += `</div></div>`;

  return h;
}

function _construirCuerpoTextoPlano(datos, resumen, fi, ff, total) {
  const col  = (s, n)  => String(s||'').substring(0, n).padEnd(n);
  const colR = (s, n)  => String(s||'').substring(0, n).padStart(n);
  const sep  = (widths) => widths.map(w => '-'.repeat(w)).join('-+-') + '\n';
  const MAX_DETALLE = 50;
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

  // ── 1. Saludo e introducción ─────────────────────────────
  let c = 'Estimados, ' + saludo + '.\n\n';
  c += 'Se adjunta el archivo Excel con el registro de atenciones registradas entre el ' + fi + ' y el ' + ff + '.\n';
  c += 'Total de atenciones: ' + total + '\n\n';

  // ── 2. Resumen por empresa / tipo / responsable ──────────
  c += 'RESUMEN POR EMPRESA / TIPO DE DOCUMENTO / RESPONSABLE:\n';
  c += '='.repeat(76) + '\n';
  c += col('EMPRESA',10) + ' | ' + col('TIPO DE DOCUMENTO',28) + ' | ' + col('RESPONSABLE RECEPCIÓN',24) + ' | CANT\n';
  c += sep([10, 28, 24, 4]);
  (resumen || []).forEach(r => {
    c += col(r.empresa,10) + ' | ' + col(r.tipo,28) + ' | ' + col(r.responsable,24) + ' | ' + colR(r.cantidad,4) + '\n';
  });
  c += '\n';

  // ── 3. Detalle de atenciones (máx 50 registros) ──────────
  const datosLimitados = (datos || []).slice(0, MAX_DETALLE);
  const truncado = (datos || []).length > MAX_DETALLE;
  c += 'DETALLE DE ATENCIONES (' + total + ' registros)';
  if (truncado) c += ' — mostrando primeros ' + MAX_DETALLE;
  c += ':\n';
  c += '='.repeat(76) + '\n';
  c += col('N°',4)   + ' | ' + col('FECHA',10)     + ' | ' + col('DNI',9)
     + ' | ' + col('NOMBRE',22)           + ' | ' + col('EMPRESA',7)
     + ' | ' + col('DOCUMENTO',22)        + ' | ' + col('F.INI DOC',10)
     + ' | ' + col('F.FIN DOC',10)        + ' | ' + colR('DIAS',4)
     + ' | ' + col('OBSERVACIONES',22)    + ' | ' + col('SUPERVISOR',18)
     + ' | ESTADO\n';
  c += sep([4, 10, 9, 22, 7, 22, 10, 10, 4, 22, 18, 12]);
  datosLimitados.forEach((a, idx) => {
    c += col(idx+1,4)                          + ' | '
       + col(fmtF(a.fecha_atencion),10)        + ' | '
       + col(a.dni,9)                          + ' | '
       + col(a.nombre,22)                      + ' | '
       + col(a.empresa,7)                      + ' | '
       + col(a.detalle_documento,22)           + ' | '
       + col(fmtF(a.fecha_inicio_doc),10)      + ' | '
       + col(fmtF(a.fecha_termino_doc),10)     + ' | '
       + colR(a.dias_transcurridos||'',4)      + ' | '
       + col(a.observaciones,22)               + ' | '
       + col(a.supervisor,18)                  + ' | '
       + (a.estado||'') + '\n';
  });
  c += '\n';

  // ── 4. Firma ─────────────────────────────────────────────
  c += 'Atentamente,\n';
  c += (USER.nombre || USER.usuario || 'Equipo RL') + '\n';
  c += (CARGOS_USUARIOS[USER.usuario] || 'Coordinador de Relaciones Laborales') + '\n';
  c += 'Verfrut / Rapel — Sistema RL v3.0';
  return c;
}

// Convierte el HTML de la vista previa a texto plano manteniendo estructura de tablas
function _htmlToPlainText(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  // Eliminar botones e instrucciones que no van en el cuerpo del correo
  tmp.querySelectorAll('button, #instruccionesEnvio').forEach(el => el.remove());

  // Convierte una tabla a texto con columnas alineadas y encabezados en mayúsculas
  function _tableToAligned(table) {
    const rows = Array.from(table.querySelectorAll('tr'));
    if (!rows.length) return '';
    const grid = rows.map(tr =>
      Array.from(tr.querySelectorAll('th, td')).map(c => c.textContent.trim())
    );
    const hasHeader = rows[0].querySelector('th') !== null;
    const cols = Math.max(...grid.map(r => r.length));
    // Ancho máximo por columna
    const widths = Array.from({length: cols}, (_, ci) =>
      Math.max(...grid.map(r => (r[ci] || '').length))
    );
    const totalW = widths.reduce((a, w) => a + w, 0) + (cols - 1) * 3;
    const sepLine = '='.repeat(totalW);
    const divLine = '-'.repeat(totalW);
    const pad = (s, w) => String(s || '').padEnd(w);

    let out = '\n';
    grid.forEach((row, i) => {
      const isHdr = hasHeader && i === 0;
      const line = row.map((cell, ci) => pad(isHdr ? cell.toUpperCase() : cell, widths[ci])).join(' | ');
      if (isHdr) {
        out += sepLine + '\n' + line + '\n' + divLine + '\n';
      } else {
        out += line + '\n';
      }
    });
    out += sepLine + '\n';
    return out;
  }

  // Recorre el DOM preservando estructura; tablas se convierten alineadas
  function _nodeToText(node) {
    if (node.nodeType === 3) return node.textContent.replace(/\s+/g, ' ');
    if (node.nodeType !== 1) return '';
    const tag = node.tagName.toLowerCase();
    if (tag === 'table') return _tableToAligned(node);
    if (tag === 'br') return '\n';
    const isBlock = ['div','p','h1','h2','h3','h4','h5','h6','li'].includes(tag);
    let text = '';
    for (const child of node.childNodes) text += _nodeToText(child);
    if (isBlock && text.trim()) text = text.trim() + '\n';
    return text;
  }

  return _nodeToText(tmp).replace(/\n{3,}/g, '\n\n').trim();
}

function abrirOutlook(asunto, cuerpo, para, cc) {
  // Normalizar saltos de línea a CRLF para compatibilidad con Outlook clásico
  const cuerpoNorm = cuerpo.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
  const body = encodeURIComponent(cuerpoNorm);
  const subj = encodeURIComponent(asunto);
  const to   = encodeURIComponent(para);
  const c    = cc ? encodeURIComponent(cc) : '';
  let mailto = `mailto:${to}?subject=${subj}&body=${body}`;
  if(c) mailto += `&cc=${c}`;
  // Usar enlace temporal para no navegar fuera de la página
  const a = document.createElement('a');
  a.href = mailto;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}


// ─── AUTO-ENVIO DE REPORTE (sin confirm) ──────────────────────────
function _enviarReporteAuto() {
  const para = getParaFinal();
  if (!para) { mostrarToast('❌ Agrega al menos un destinatario en el campo Para', 'error'); return; }
  if (!_correoData.fi) { mostrarToast('❌ No hay datos para enviar', 'error'); return; }

  const cc        = getCCFinal();
  const fiRaw     = _correoData.fi || '';
  const ffRaw     = _correoData.ff || '';
  const emp       = _correoData.emp || 'AMBAS';
  const fiF       = fmtFLargo(fiRaw);
  const ffF       = fmtFLargo(ffRaw);
  const empLabel  = (!emp || emp === 'AMBAS') ? 'Todas las empresas' : emp;
  const nombreArchivo = 'Reporte_RL_' + emp + '_' + fiRaw + '_' + ffRaw;
  const asunto    = 'Reporte RR.LL. - ' + empLabel + ' | ' + fiF + ' al ' + ffF;

  // PASO 1: Descargar Excel con 2 hojas (Resumen + Detalle)
  _exportarCorreoExcelConResumen();

  // PASO 2: Copiar HTML al portapapeles
  const _htmlCorreo = _correoData.htmlPreview || '';
  if (_htmlCorreo && navigator.clipboard) {
    const blob = new Blob([_htmlCorreo], { type: 'text/html' });
    const item = new ClipboardItem({ 'text/html': blob });
    navigator.clipboard.write([item]).catch(() => {});
  }

  // PASO 3: Abrir Outlook + instrucciones
  setTimeout(() => {
    abrirOutlook(asunto, '', para, cc);
    _mostrarInstruccionesEnvio(nombreArchivo + '.xlsx');
  }, 600);
}

// ─── EXCEL CON 2 HOJAS: Resumen agrupado + Detalle ────────────────
function _exportarCorreoExcelConResumen() {
  const datos = _correoData.data || [];
  if (!datos.length) { mostrarToast('❌ No hay datos para exportar', 'error'); return; }

  const emp = _correoData.emp || 'AMBAS';
  const fi  = _correoData.fi  || '';
  const ff  = _correoData.ff  || '';
  const nombreArchivo = 'Reporte_RL_' + emp + '_' + fi + '_' + ff;

  // Hoja Detalle (todas las atenciones individuales)
  const columnasDetalle = [
    {key:'nro',label:'N°'},{key:'fecha_atencion',label:'Fecha'},
    {key:'dni',label:'DNI'},{key:'nombre',label:'Nombre'},
    {key:'empresa',label:'Empresa'},{key:'fundo',label:'Fundo'},
    {key:'cargo',label:'Cargo'},{key:'detalle_documento',label:'Documento'},
    {key:'fecha_inicio_doc',label:'F. Inicio Doc.'},
    {key:'fecha_termino_doc',label:'F. Fin Doc.'},
    {key:'dias_transcurridos',label:'Días'},
    {key:'responsable_recepcion',label:'Responsable'},
    {key:'supervisor',label:'Supervisor'},
    {key:'estado',label:'Estado'},{key:'observaciones',label:'Observaciones'}
  ];
  const filasDetalle = datos.map(row => {
    const obj = {};
    columnasDetalle.forEach(col => { obj[col.label] = row[col.key] !== undefined ? row[col.key] : ''; });
    return obj;
  });
  const wsDetalle = XLSX.utils.json_to_sheet(filasDetalle);

  // Hoja Resumen agrupado (como la imagen)
  const wsResumen = _armarHojaResumen(datos);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen');
  XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle');

  const fechaHoy = new Date().toLocaleDateString('es-PE').replace(/\//g, '-');
  XLSX.writeFile(wb, nombreArchivo + '_' + fechaHoy + '.xlsx');
}

// ─── ARMAR HOJA "RESUMEN" CON GROUPING ────────────────────────────
function _armarHojaResumen(datos) {
  // 1. Agrupar por EMPRESA + RESPONSABLE + DETALLE
  const grupos = {};
  datos.forEach(d => {
    const empresa     = String(d.empresa || '').trim().toUpperCase() || 'SIN EMPRESA';
    const responsable = String(d.responsable_recepcion || '').trim().toUpperCase() || '(SIN RESPONSABLE)';
    const detalle     = String(d.detalle_documento || '').trim().toUpperCase() || '(SIN DETALLE)';
    const key = empresa + '||' + responsable;
    if (!grupos[key]) {
      grupos[key] = { empresa: empresa, responsable: responsable, detalles: {} };
    }
    grupos[key].detalles[detalle] = (grupos[key].detalles[detalle] || 0) + 1;
  });

  // 2. Ordenar claves
  const claves = Object.keys(grupos).sort();

  // 3. Construir filas (AoA)
  const filas = [
    ['EMPRESA', 'RESPONSABLE DE RECEPCIONAR DOCUMENTO', 'DETALLE DEL DOCUMENTO', 'Total']
  ];

  let totalGeneral = 0;
  let empresaActual = null;
  let totalEmpresa = 0;

  claves.forEach(k => {
    const g = grupos[k];

    // Cambio de empresa: insertar total empresa anterior
    if (empresaActual !== null && empresaActual !== g.empresa) {
      filas.push(['Total ' + empresaActual, '', '', totalEmpresa]);
      totalEmpresa = 0;
    }
    empresaActual = g.empresa;

    // Filas de detalle
    const detalles = Object.keys(g.detalles).sort();
    let totalResp = 0;
    detalles.forEach(det => {
      const cant = g.detalles[det];
      filas.push([g.empresa, g.responsable, det, cant]);
      totalResp += cant;
    });

    // Subtotal por responsable
    filas.push([g.empresa, 'Total ' + g.responsable, '', totalResp]);

    totalEmpresa += totalResp;
    totalGeneral += totalResp;
  });

  // Total última empresa
  if (empresaActual) {
    filas.push(['Total ' + empresaActual, '', '', totalEmpresa]);
  }

  // Total general
  filas.push(['', '', '', '']);
  filas.push(['Total general', '', '', totalGeneral]);

  const ws = XLSX.utils.aoa_to_sheet(filas);
  ws['!cols'] = [{ wch: 14 }, { wch: 42 }, { wch: 48 }, { wch: 10 }];
  return ws;
}

async function enviarConConfirmacion() {
  const para = getParaFinal();
  const cc   = getCCFinal();
  if (!para) { mostrarToast('❌ Agrega al menos un destinatario en el campo Para', 'error'); return; }
  if (!_correoData.fi) { mostrarToast('❌ Primero genera la vista previa', 'error'); return; }
  const total     = _correoData.total || 0;
  const fiRaw     = _correoData.fi   || '';
  const ffRaw     = _correoData.ff   || '';
  const emp       = _correoData.emp  || 'AMBAS';
  const fiF       = fmtFLargo(fiRaw);
  const ffF       = fmtFLargo(ffRaw);
  const empLabel  = (!emp || emp === 'AMBAS') ? 'Todas las empresas' : emp;
  const nombreArchivo = `Reporte_RL_${emp}_${fiRaw}_${ffRaw}.xlsx`;
  const asunto    = `Reporte RR.LL. - ${empLabel} | ${fiF} al ${ffF}`;
  const msg = `📋 CONFIRMACIÓN DE ENVÍO\n\nRango: ${fiF} al ${ffF}\nEmpresa: ${empLabel}\nTotal de registros: ${total}\nDestinatarios: ${para}\n\n✅ El Excel se descargará automáticamente en Descargas.\n📎 Adjúntalo manualmente al correo en Outlook.\n\n¿Continuar?`;
  if (await appConfirm(msg)) {
    // PASO 1: Descargar Excel
    exportarCorreoExcel();
    // PASO 2: Copiar HTML al portapapeles (para pegar en Outlook como cuerpo HTML)
    const _htmlCorreo = _correoData.htmlPreview || '';
    if (_htmlCorreo && navigator.clipboard) {
      const blob = new Blob([_htmlCorreo], { type: 'text/html' });
      const item = new ClipboardItem({ 'text/html': blob });
      navigator.clipboard.write([item]).catch(() => {});
    }
    // PASO 3: Abrir Outlook con asunto/destinatarios (sin body — pegar el HTML copiado)
    setTimeout(() => {
      abrirOutlook(asunto, '', para, cc);
      // PASO 4: Mostrar instrucciones al usuario
      _mostrarInstruccionesEnvio(nombreArchivo);
    }, 600);
  }
}

function exportarCorreoExcel() {
  const datos = _correoData.data || [];
  if(!datos.length){ mostrarToast('❌ No hay datos para exportar. Genera primero la vista previa.', 'error'); return; }
  const emp = _correoData.emp || 'AMBAS';
  const fi  = _correoData.fi  || '';
  const ff  = _correoData.ff  || '';
  exportarExcelGen(datos, [
    {key:'nro',label:'N°'},{key:'fecha_atencion',label:'Fecha'},
    {key:'dni',label:'DNI'},{key:'nombre',label:'Nombre'},
    {key:'empresa',label:'Empresa'},{key:'fundo',label:'Fundo'},
    {key:'cargo',label:'Cargo'},{key:'detalle_documento',label:'Documento'},
    {key:'fecha_inicio_doc',label:'F. Inicio Doc.'},
    {key:'fecha_termino_doc',label:'F. Fin Doc.'},
    {key:'dias_transcurridos',label:'Días'},
    {key:'responsable_recepcion',label:'Responsable'},
    {key:'supervisor',label:'Supervisor'},
    {key:'estado',label:'Estado'},{key:'observaciones',label:'Observaciones'}
  ], `Reporte_RL_${emp}_${fi}_${ff}`);
}

function exportarExcel() { exportarCorreoExcel(); }

// BUG2: limpiar preview y rehabilitar botón para nueva búsqueda
function nuevaBusquedaCorreo() {
  document.getElementById('correoPreview').innerHTML = '';
  _correoData = {};
  window._vistaPreviewHTML = null;
  const btn = document.getElementById('btnGenerarCorreo');
  if (btn) { btn.disabled = false; btn.textContent = '🔍 Generar Vista Previa'; }
}

// BUG3: mostrar instrucciones en pantalla después de abrir Outlook
function _mostrarInstruccionesEnvio(nombreArchivo) {
  let div = document.getElementById('instruccionesEnvio');
  if (!div) {
    div = document.createElement('div');
    div.id = 'instruccionesEnvio';
    const preview = document.getElementById('correoPreview');
    if (preview) preview.appendChild(div);
  }
  div.innerHTML = `
    <div style="margin-top:16px;padding:16px;background:#f0fdf4;border:2px solid #86efac;border-radius:10px;font-size:12px">
      <div style="font-weight:700;color:#166534;margin-bottom:10px;font-size:13px">📋 Pasos para completar el envío:</div>
      <div style="display:flex;flex-direction:column;gap:8px;line-height:1.6">
        <div>✅ <strong>Excel descargado</strong> en tu carpeta Descargas<br><span style="color:#64748b;font-size:11px">Nombre: ${nombreArchivo}</span></div>
        <div>📋 <strong>HTML del correo copiado al portapapeles</strong> — listo para pegar</div>
        <div>📧 <strong>Outlook abierto</strong> — el asunto y destinatarios ya están cargados</div>
        <div>🖱️ <strong>Haz clic en el cuerpo del correo</strong> y presiona <kbd style="background:#e2e8f0;border-radius:3px;padding:1px 5px">Ctrl+V</kbd> para pegar el correo HTML</div>
        <div>📎 <strong>Adjunta el archivo Excel</strong> desde tu carpeta Descargas</div>
        <div>✉️ <strong>Revisa y envía</strong> el correo</div>
      </div>
    </div>`;
  setTimeout(() => div.scrollIntoView({ behavior:'smooth', block:'center' }), 100);
}

// USUARIOS
function _renderUs(data) {
  const tb = document.getElementById('tbUs');
  if(!tb) return;
  if(!data || !data.length){ tb.innerHTML='<tr><td colspan="8" class="empty">No hay usuarios registrados</td></tr>'; return; }
  tb.innerHTML = data.map(u=>`<tr>
    <td><strong>${u.usuario||''}</strong></td><td>${u.nombre||''}</td>
    <td>${cap(u.rol||'')}</td>
    <td><span class="bg ${empC(u.empresa)}">${u.empresa||''}</span></td>
    <td>${u.correo||''}</td>
    <td><span class="bg ${u.activo?'bact':'binac'}">${u.activo?'Activo':'Inactivo'}</span></td>
    <td style="white-space:normal;min-width:170px">${window._ausCelda?window._ausCelda(u):''}</td>
    <td><button class="btn-a be" onclick="toggleUs('${u.usuario}',${!u.activo})">${u.activo?'Desactivar':'Activar'}</button>${window._ausBtn?window._ausBtn(u):''}</td>
  </tr>`).join('');
}
async function cargarUs() {
  if (CACHE.usuarios) { _renderUs(CACHE.usuarios); return; }
  const tb = document.getElementById('tbUs');
  if(tb) tb.innerHTML = '<tr><td colspan="8" class="empty">⏳ Cargando...</td></tr>';
  try{
    const d=await apiGet({action:'getUsuarios', usuario:USER.usuario, rol:USER.rol});
    if(!d.success){
      if(tb) tb.innerHTML = '<tr><td colspan="7" class="empty">❌ Error: '+(d.error||'No autorizado')+'</td></tr>';
      return;
    }
    CACHE.usuarios = d.data || [];
    _renderUs(CACHE.usuarios);
  }catch(e){
    console.error('cargarUs:', e);
    if(tb) tb.innerHTML = '<tr><td colspan="7" class="empty">❌ Error de conexión</td></tr>';
  }
}
function abrirUs(){
  ['us_u','us_p','us_n','us_c','us_area'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  abrir('mUs');
}
async function guardarUs() {
  const d={action:'saveUsuario',usuario:v('us_u'),password:v('us_p'),nombre:v('us_n'),rol:v('us_r'),empresa:v('us_e'),correo:v('us_c'),area:v('us_area')};   /* _AREA_V1 (29-nov-2026): el area se elige al crear */
  if(!d.usuario||!d.password||!d.nombre){mostrarToast('❌ Completa todos los campos','error');return;}
  if(!d.area){mostrarToast('❌ Elige el área del usuario (Relaciones Laborales o Bienestar Social)','error');return;}
  if(d.correo && !d.correo.includes('@')){mostrarToast('❌ Correo inválido','error');return;}
  try{
    const r=await apiPost(d);
    if(r.success){cerrar('mUs');delete CACHE.usuarios;await cargarUs();mostrarToast('✅ Usuario creado: '+d.usuario);}
    else mostrarToast('❌ Error al crear usuario','error');
  }catch(e){mostrarToast('❌ Error de conexión','error');}
}
async function toggleUs(usr,act){
  if(!await appConfirm((act?'Activar':'Desactivar')+' a '+usr+'?'))return;
  await apiPost({action:'updateUsuario',usuario:usr,activo:act});delete CACHE.usuarios;await cargarUs();
}

// ── Modo oscuro ──
function toggleDarkMode() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('rl_dark', isDark ? '1' : '');
  const btn = document.getElementById('dmToggle');
  if (btn) btn.textContent = isDark ? '☀️' : '🌙';
}
// Sincronizar ícono del botón con estado actual
(function() {
  if (document.documentElement.classList.contains('dark')) {
    const btn = document.getElementById('dmToggle');
    if (btn) btn.textContent = '☀️';
  }
})();

// HELPERS
function toggleSidebar(){
  const sb=document.getElementById('sb');
  const ov=document.getElementById('overlaySb');
  sb.classList.toggle('open');
  ov.classList.toggle('on');
}
function cerrarSidebar(){
  document.getElementById('sb').classList.remove('open');
  document.getElementById('overlaySb').classList.remove('on');
}
// MAPA DOCUMENTO -> RESPONSABLE
const DOC_RESP = {
  '01 CITT - EMPRESA VERFRUT': 'MURIEL MECHATO',
  '02 CITT - EMPRESA RAPEL': 'MURIEL MECHATO',
  '03 REGULARIZAR CITT - GENERAR FORMULARIO': 'MURIEL MECHATO',
  '04 CMP - EMPRESA VERFRUT / RAPEL': 'MURIEL MECHATO',
  '05 REGULARIZAR CMP - GENERAR FORMULARIO': 'MURIEL MECHATO',
  '06 CERTIFICADO ODONTOLOGICO': 'MURIEL MECHATO',
  '07 REGULARIZAR CERTIFICADO ODONTOLOGICO - GENERAR FORMULARIO': 'MURIEL MECHATO',
  '08 INGRESO AL PROGRAMA DE GESTANTES VERFRUT / RAPEL': 'MURIEL MECHATO',
  '09 INGRESO A HORAS DE LACTANCIA VERFRUT / RAPEL': 'MURIEL MECHATO',
  '10 COPIAS PARA ASIGNACION FAMILIAR': 'JAIME SIANCAS',
  '11 CONSTANCIA DE ESTUDIOS - JUSTIFICACION': 'MURIEL MECHATO',
  '12 CONTROL GESTANTE - JUSTIFICACION': 'MURIEL MECHATO',
  '13 DECLARACION SEGUROS DE VIDA LEY': 'JAIRO FERNANDEZ',
  '14 FORMULARIO DE INTERCONSULTA': 'JORGE CHAVEZ',
  '15 HORAS DE LACTANCIA VERFRUT / RAPEL': 'JORGE CHAVEZ',
  '16 CONSTANCIA DE HOSPITALIZACION - GENERAR FORMULARIO / JUSTIFICAR': 'MURIEL MECHATO',
  '17 ESSALUD CITA (JUSTIFICACION)': 'MURIEL MECHATO',
  '18 COMPRA DE MEDICINA (JUSTIFICACION)': 'MURIEL MECHATO',
  '19 LICENCIA POR PATERNIDAD VERFRUT / RAPEL': 'JORGE CHAVEZ',
  '20 LICENCIA POR FALLECIMIENTO VERFRUT / RAPEL': 'JORGE CHAVEZ',
  '21 LICENCIA POR ENFERMEDAD GRAVE VERFRUT / RAPEL': 'JORGE CHAVEZ',
  '22 RECETA MEDICA (JUSTIFICACION)': 'MURIEL MECHATO',
  '23 REGULARIZAR LICENCIA POR MATERNIDAD - GENERAR FORMULARIO': 'MURIEL MECHATO',
  '24 REGULARIZAR LICENCIA POR PATERNIDAD - GENERAR FORMULARIO': 'MURIEL MECHATO',
  '25 REGULARIZAR LICENCIA POR DEFUNCION - GENERAR FORMULARIO': 'MURIEL MECHATO',
  '26 REGULARIZAR LICENCIA POR ENFERMEDAD GRAVE - GENERAR FORMULARIO': 'MURIEL MECHATO',
  '27 JUSTIFICACION DEL JUEZ DE PAZ': 'MURIEL MECHATO',
  '28 OTROS TRAMITES': 'MURIEL MECHATO',
  '29 CMP - VALIDADO POR SIS': 'MURIEL MECHATO',
  '30 FORMULARIO INTERCONSULTA': 'MURIEL MECHATO',
  '31 FORMULARIO DE TRAMITE GESTANTE': 'MURIEL MECHATO',
  '32 NUMERO DE CUENTA': 'ROSS MERY',
  '33 ELECCION DE SISTEMA PENSIONARIO': 'ELIZBETH DIOSES',
  '34 LICENCIA POR MATERNIDAD': 'MURIEL MECHATO',
  'CONSULTAS GENERALES': 'ATENCION',
  'CONSULTAS GENERALES - EN OFICINA': 'ATENCION',
  'CONSULTAS GENERALES - VÍA TELEFÓNICA': 'ATENCION'
};

// ════════════════════════════════════════════════════════════════
// NUEVA ATENCIÓN — FLUJO RÁPIDO
// ════════════════════════════════════════════════════════════════

// ── Responsable: modo automático (solo lectura) vs manual ───────
