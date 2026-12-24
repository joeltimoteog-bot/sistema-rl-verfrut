/* _NUCLEO_PARTES_V1 (24-dic-2026): parte 5 de 5 de 04-nucleo-dashboard.js (lineas 7713-9296 del original, sin cambios). Se cargan en el mismo lugar y orden; interruptor localStorage.rl_nucleo_partes='off' vuelve al archivo unico. */
const LOGO_RAPEL   = "data:image/jpeg;base64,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";
const LOGO_VERFRUT = "data:image/jpeg;base64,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";

const CC_FUNDO = {
  'Aproa':              'hcisneros@verfrut.pe',
  'El Papayo':          'ygalindo@verfrut.pe',
  'Limones':            'rperez@verfrut.pe',
  'Olivares Bajo':      'mtorres@verfrut.pe',
  'Santa Rosa':         'galarcon@verfrut.pe',
  'Punta Arenas':       'mcorrea@verfrut.pe',
  'Algarrobos':         'wvillavicencio@verfrut.pe',
  'San Vicente':        'cnavarro@verfrut.pe',
  'Los Olivares':       'mtorres@verfrut.pe',
  'Planta Rapel Packing':'rmolero@verfrut.pe'
};

let visitasFotos = [];
let visitasData  = [];

function calcularSemanaVisita() {
  // _VISITAS_FIXES_V1 — Algoritmo ISO 8601 (lunes-domingo, semana 1 = la que contiene el primer jueves)
  const fi = document.getElementById('vFI').value;
  if (!fi) return;
  document.getElementById('vSemana').value = _calcSemanaISO(fi);
}

function _calcSemanaISO(fechaStr) {
  // Acepta 'YYYY-MM-DD' o Date
  const parts = String(fechaStr).split('-');
  if (parts.length < 3) return '';
  const d = new Date(Date.UTC(+parts[0], +parts[1]-1, +parts[2]));
  const dayNum = d.getUTCDay() || 7;          // Lun=1, Dom=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);  // ajustar al jueves de esa semana
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function autoFillFundoReemplazo() {
  const fundo = document.getElementById('vFundoReemplazo').value;
  const emp = document.getElementById('vEmp');
  if (fundo) {
    const esRapel = ['El Papayo','Limones','Olivares Bajo','Olivares','Santa Rosa',
                     'Aproa','Punta Arenas','Algarrobos','San Vicente','Planta Rapel Packing'].includes(fundo);
    emp.value = esRapel ? 'RAPEL' : (window.FUNDOS_OLMOS || []).includes(fundo) ? 'OLMOS' : 'VERFRUT';   /* _EMPRESAS_V1 */
    document.getElementById('vFundo').value = fundo;
    // Sugerir supervisor titular
    const titulares = {
      'El Papayo': 'Paul Tamayo Rodríguez', 'Limones': 'Paul Tamayo Rodríguez',
      'Olivares Bajo': 'Alex Tineo Ramos', 'Olivares': 'Flor Pulache Viera',
      'Santa Rosa': 'Luigi Quezada Palacios' /* _LISTAS_V2: antes Yhanelly Luzón Venegas */, 'Aproa': 'Alex Zapata Suárez',
      'Punta Arenas': 'Alexander Martínez Juárez', 'Algarrobos': 'Sergio Viera Girón',
      'San Vicente': 'Elberth Castro Bayona', 'Planta Rapel Packing': 'Roberto Molero Abad'
    };
    document.getElementById('vSupTitular').value = titulares[fundo] || '';
  }
}

function abrirNuevaVisita() {
  window._editandoVisitaIdx = null;
  // Reset form
  ['vDNI','vCorreo','vEmp','vFundo','vPunto','vFI','vFF',
   'vSemana','vAsunto','vDesarrollo','vRutas','vAcciones',
   'vCompromisos','vObservaciones','vMotivoRetraso','vPara'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.value='';
  });

  // Llenar select de supervisores desde lista hardcodeada
  const selSup = document.getElementById('vSup');
  if (selSup) {
    while (selSup.options.length > 1) selSup.remove(1);
    // Primero supervisores con sector fijo, luego reemplazantes
    const fijos      = SUPERVISORES_LISTA.filter(s => !s.reemplazo);
    const reemplazos = SUPERVISORES_LISTA.filter(s =>  s.reemplazo);
    [...fijos, ...reemplazos].forEach(s => {
      const label = s.reemplazo
        ? s.nombre + ' ⚠️ (Reemplazante)'
        : s.nombre + ' — ' + s.sector;
      const opt = new Option(label, s.nombre);
      opt.dataset.dni       = s.dni;
      opt.dataset.correo    = s.correo;
      opt.dataset.empresa   = s.empresa;
      opt.dataset.fundo     = s.sector;
      opt.dataset.reemplazo = s.reemplazo ? 'si' : 'no';
      selSup.appendChild(opt);
    });
  }

  visitasFotos = [];
  document.getElementById('vFotosPreview').innerHTML='';
  document.getElementById('vFotosCount').textContent='0 imagen(es) seleccionada(s)';
  document.getElementById('motivoRetrasoDiv').style.display='none';
  document.getElementById('reemplazoDivVisita').style.display='none';
  document.getElementById('vFechaInforme').value = hoy();
  // Pre-seleccionar empresa según usuario
  const vEmpEl = document.getElementById('vEmp');
  if (vEmpEl && USER.empresa) {
    if (USER.empresa === 'RAPEL') vEmpEl.value = 'RAPEL';
    else if (USER.empresa === 'VERFRUT') vEmpEl.value = 'VERFRUT';
  }
  abrir('mVisita');
}

function autoFillVisita() {
  const sel = document.getElementById('vSup');
  const opt = sel.options[sel.selectedIndex];
  if(!opt || !opt.text || opt.value === '') return;

  document.getElementById('vDNI').value    = opt.dataset.dni    || '';
  document.getElementById('vCorreo').value = opt.dataset.correo || '';

  const esReemplazo = opt.dataset.reemplazo === 'si';
  const divReemplazo = document.getElementById('reemplazoDivVisita');

  if (esReemplazo) {
    // Mostrar panel reasignación - limpiar empresa y fundo
    divReemplazo.style.display = 'block';
    document.getElementById('vEmp').value   = '';
    document.getElementById('vFundo').value = '';
    document.getElementById('vFundoReemplazo').value = '';
    document.getElementById('vSupTitular').value = '';
  } else {
    // Supervisor con sector fijo
    divReemplazo.style.display = 'none';
    document.getElementById('vEmp').value   = opt.dataset.empresa || '';
    document.getElementById('vFundo').value = opt.dataset.fundo   || '';
  }
}

function asignarFundoReemplazo() {
  const fundo = document.getElementById('vFundoReemplazo').value;
  if (!fundo) return;
  document.getElementById('vFundo').value = fundo;
  // Empresa según fundo
  const fundosRapel = ['Planta Rapel Packing','Limones','El Papayo'];
  document.getElementById('vEmp').value = fundosRapel.includes(fundo) ? 'RAPEL' : (window.FUNDOS_OLMOS || []).includes(fundo) ? 'OLMOS' : 'VERFRUT';   /* _EMPRESAS_V1 */
  // CC según fundo
  const ccMap = {
    'Aproa':'hcisneros@verfrut.pe','El Papayo':'ygalindo@verfrut.pe',
    'Limones':'rperez@verfrut.pe','Olivares Bajo':'mtorres@verfrut.pe',
    'Santa Rosa':'galarcon@verfrut.pe','Punta Arenas':'mcorrea@verfrut.pe',
    'Algarrobos':'wvillavicencio@verfrut.pe','San Vicente':'cnavarro@verfrut.pe',
    'Los Olivares':'mtorres@verfrut.pe','Planta Rapel Packing':'rmolero@verfrut.pe'
  };
}

// ── Temporada: baja = Lun-Vie | alta = Lun-Sab ──────────────────
function esTemporadaAlta(fecha) {
  const d   = (fecha instanceof Date) ? fecha : new Date(fecha + 'T00:00:00');
  const mes = d.getMonth() + 1; // 1-12
  const dia = d.getDate();
  // Alta: 27 Jun → 31 Dic
  if (mes > 6) return true;
  if (mes === 6 && dia >= 27) return true;
  // Baja: 5 Ene → 26 Jun
  return false;
}

function esDiaHabil(fecha) {   /* _CALENDARIO_V1 */
  return rlEsLaborable(fecha);
}

function diasHabilesEntre(desde, hasta) {
  let dias = 0;
  let cur  = new Date(desde);
  cur.setDate(cur.getDate() + 1); // desde el día siguiente
  while (cur <= hasta) {
    if (esDiaHabil(cur)) dias++;
    cur.setDate(cur.getDate() + 1);
  }
  return dias;
}

function fechaLimiteInforme(fechaFin) {
  /* _CALENDARIO_V1: el informe de la semana se sube el LUNES siguiente (si el lunes no es laborable,
     el siguiente dia laborable). Antes: 2 dias habiles despues de la fecha fin. */
  let cur = new Date(fechaFin); cur.setHours(0, 0, 0, 0);
  do { cur.setDate(cur.getDate() + 1); } while (cur.getDay() !== 1);
  let g = 0;
  while (!esDiaHabil(cur) && g++ < 30) cur.setDate(cur.getDate() + 1);
  return cur;
}

function calcSemanaVisita() {
  const fi = document.getElementById('vFI').value;
  const ff = document.getElementById('vFF').value;
  if (!ff) return;

  // Semana del año — parsear como hora local para evitar desfase UTC en Peru (UTC-5)
  const d           = new Date(ff + 'T00:00:00');
  const startOfYear = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
  document.getElementById('vSemana').value = week;

  // Calcular plazo y estado
  const hoy      = new Date(); hoy.setHours(0,0,0,0);
  // FIX TZ: parsear como hora local (new Date('yyyy-MM-dd') es UTC y retrocede un día en Perú)
  const ffD      = new Date(ff + 'T00:00:00'); ffD.setHours(0,0,0,0);
  const limite   = fechaLimiteInforme(ffD);
  limite.setHours(0,0,0,0);

  const diasTrans  = diasHabilesEntre(ffD, hoy);
  const diasPerm   = diasHabilesEntre(ffD, limite);            /* _CALENDARIO_V1: dias habiles hasta el lunes limite */
  const diasRetr   = hoy > limite ? diasHabilesEntre(limite, hoy) : 0;
  // ⭐ Escala unificada con Casos: 100 = puntual, −10 pts por día hábil de retraso
  const pctAvance  = calcularAvance(diasRetr);
  const pctRetraso = 100 - pctAvance;
  const estado     = hoy > limite ? 'RETRASADO' : 'EN PLAZO';
  const temporada  = 'Días laborables ' + rlDiasTexto();   /* _CALENDARIO_V1 */

  // Guardar en dataset para usarlos al guardar
  document.getElementById('vFF').dataset.diasTrans  = diasTrans;
  document.getElementById('vFF').dataset.diasPerm   = diasPerm;
  document.getElementById('vFF').dataset.diasRetr   = diasRetr;
  document.getElementById('vFF').dataset.pctAvance  = String(pctAvance);
  document.getElementById('vFF').dataset.pctRetraso = String(pctRetraso);
  document.getElementById('vFF').dataset.estado     = estado;
  document.getElementById('vFF').dataset.temporada  = temporada;

  // Mostrar indicador de plazo
  const fmtLimite = limite.toLocaleDateString('es-PE', {weekday:'long',day:'2-digit',month:'long',year:'numeric'});
  const indDiv = document.getElementById('plazoIndicadorDiv') || (() => {
    const d = document.createElement('div');
    d.id = 'plazoIndicadorDiv';
    d.style.cssText = 'grid-column:1/-1;border-radius:8px;padding:10px 14px;font-size:12px;margin-top:4px';
    document.getElementById('vFF').parentElement.after(d);
    return d;
  })();

  if (estado === 'EN PLAZO') {
    indDiv.style.background = '#f0fdf4';
    indDiv.style.border = '1.5px solid #16a34a';
    indDiv.innerHTML = `✅ <b>EN PLAZO</b> — ${temporada}. Plazo máximo: <b>${fmtLimite}</b>. Días hábiles transcurridos: ${Math.min(diasTrans, diasPerm)}/${diasPerm}. Avance: <b>${pctAvance}%</b>.`;
    document.getElementById('motivoRetrasoDiv').style.display = 'none';
  } else {
    indDiv.style.background = '#fef2f2';
    indDiv.style.border = '1.5px solid #dc2626';
    indDiv.innerHTML = `⚠️ <b>FUERA DE PLAZO</b> — ${temporada}. Plazo venció: <b>${fmtLimite}</b>. Días de retraso: <b>${diasRetr}</b> (Avance: <b>${pctAvance}%</b> · Retraso: <b>${pctRetraso}%</b>). Debes ingresar el motivo para continuar.`;
    document.getElementById('motivoRetrasoDiv').style.display = 'block';
  }
}

function previewFotos(input) {
  const files = Array.from(input.files);
  if(files.length + visitasFotos.length > 6) {
    mostrarToast('❌ Máximo 6 imágenes permitidas.', 'error');
    input.value='';
    return;
  }
  const prev = document.getElementById('vFotosPreview');
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = e => {
      visitasFotos.push({ name: file.name, data: e.target.result });
      const img = document.createElement('div');
      img.style.cssText='position:relative;display:inline-block';
      img.innerHTML=`<img src="${e.target.result}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;border:2px solid #e2e8f0">
        <button onclick="quitarFotoVisita(this.parentElement)" style="position:absolute;top:-6px;right:-6px;background:#ef4444;color:#fff;border:none;border-radius:50%;width:18px;height:18px;font-size:10px;cursor:pointer;line-height:18px;padding:0">✕</button>`;
      prev.appendChild(img);
      document.getElementById('vFotosCount').textContent = visitasFotos.length + ' imagen(es) seleccionada(s)';
    };
    reader.readAsDataURL(file);
  });
}

function quitarFotoVisita(el) {
  const prev = document.getElementById('vFotosPreview');
  const idx = Array.from(prev.children).indexOf(el);
  if (idx === -1) return;
  visitasFotos.splice(idx, 1);
  el.remove();
  document.getElementById('vFotosCount').textContent = visitasFotos.length + ' imagen(es) seleccionada(s)';
}

async function guardarVisitaSheets(datos) {
  // _VISITAS_PDF_AZURE_V1 — Subir fotos + generar y subir PDF EN PARALELO
  const t0 = performance.now();
  let fotosUrls = [];
  let enlacePDF = '';

  const tsLote = Date.now();

  // Iniciar AMBAS operaciones en paralelo: fotos y PDF
  const promFotos = (visitasFotos && visitasFotos.length)
    ? (mostrarToast('⏳ Subiendo ' + visitasFotos.length + ' foto(s) y generando PDF...', 'info'),
       subirFotosVisitaAzure(tsLote).catch(e => { console.error('[fotos]', e); return []; }))
    : Promise.resolve([]);

  const promPDF = _generarYSubirPDFInforme(datos, tsLote)
    .catch(e => { console.error('[pdf]', e); return ''; });

  const [resFotos, resPDF] = await Promise.all([promFotos, promPDF]);
  fotosUrls = resFotos || [];
  enlacePDF = resPDF || '';

  const elapsed = Math.round(performance.now() - t0);
  console.log('[guardarVisitaSheets] paralelo OK: fotos=' + fotosUrls.length + ' pdf=' + (enlacePDF?'sí':'no') + ' en ' + elapsed + 'ms');

  const payload = {
    action:          'saveVisita',
    empresa:         datos.empresa,
    supervisor:      datos.sup,
    dni:             datos.dni,
    correo:          datos.correo,
    fundo:           datos.fundo,
    punto:           datos.punto,
    fecha_inicio:    datos.fi,
    fecha_fin:       datos.ff,
    semana:          datos.semana,
    fecha_informe:   datos.fechaInf,
    para:            datos.paraNombre,
    asunto:          datos.asunto,
    desarrollo:      datos.desarrollo,
    rutas:           datos.rutas,
    acciones:        datos.acciones,
    compromisos:     datos.compromisos,
    observaciones:   datos.observaciones,
    motivo:          datos.motivo,
    fotos:           fotosUrls.join('|'),
    fotos_urls:      fotosUrls,
    enlace_informe:  enlacePDF,
    registrado_por:  USER.nombre || USER.usuario,
    // ⭐ Métricas de plazo calculadas por calcSemanaVisita (antes nunca se enviaban
    //    y las columnas % Avance / % Retraso de la hoja quedaban vacías)
    temporada:           document.getElementById('vFF').dataset.temporada  || '',
    dias_transcurridos:  parseInt(document.getElementById('vFF').dataset.diasTrans) || 0,
    dias_permitidos:     parseInt(document.getElementById('vFF').dataset.diasPerm)  || 2,
    dias_retraso:        parseInt(document.getElementById('vFF').dataset.diasRetr)  || 0,
    pct_avance:          document.getElementById('vFF').dataset.pctAvance  || '100',
    pct_retraso:         document.getElementById('vFF').dataset.pctRetraso || '0'
  };
  const d = await apiPost(payload);
  if (!d.success) throw new Error(d.error || 'Error al guardar');
  // Invalidar cache de visitas
  invalidarCache('visitas');
  return d;
}

async function generarInformeVisita() {
  const btn = document.querySelector('[onclick="generarInformeVisita()"]');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Generando...'; }
  try {
  // Validar campos obligatorios
  // Validar reasignación si es reemplazo
  const supOptV = document.getElementById('vSup').options[document.getElementById('vSup').selectedIndex];
  if (supOptV.dataset.reemplazo === 'si') {
    if (!document.getElementById('vFundoReemplazo').value) {
      mostrarToast('❌ Debe seleccionar el sector al que fue reasignado.', 'error');
      document.getElementById('vFundoReemplazo').focus();
      return;
    }
    if (!document.getElementById('vSupTitular').value.trim()) {
      mostrarToast('❌ Debe indicar el supervisor titular del sector.', 'error');
      document.getElementById('vSupTitular').focus();
      return;
    }
  }
  const campos = [
    ['vSup','Supervisor'],['vEmp','Empresa'],['vFundo','Fundo'],
    ['vPunto','Punto/Zona'],['vFI','Fecha Inicio'],['vFF','Fecha Fin'],
    ['vPara','Para (destinatario)'],['vAsunto','Asunto'],
    ['vDesarrollo','Desarrollo'],['vRutas','Rutas/Áreas'],
    ['vAcciones','Acciones'],['vObservaciones','Observaciones']
  ];
  for(const [id,nombre] of campos) {
    if(!document.getElementById(id).value.trim()) {
      mostrarToast('❌ Complete el campo: ' + nombre, 'error');
      document.getElementById(id).focus();
      return;
    }
  }
  if(visitasFotos.length === 0) {
    mostrarToast('❌ Debe agregar al menos una imagen de evidencia.', 'error');
    return;
  }
  const motivoDiv = document.getElementById('motivoRetrasoDiv');
  if(motivoDiv.style.display !== 'none') {
    const motivo = document.getElementById('vMotivoRetraso').value.trim();
    if(!motivo) {
      mostrarToast('❌ Debe ingresar el motivo del retraso.', 'error');
      document.getElementById('vMotivoRetraso').focus();
      return;
    }
  }

  // Recopilar datos
  const supOpt    = document.getElementById('vSup').options[document.getElementById('vSup').selectedIndex];
  const sup       = supOpt.value || supOpt.text.split(' — ')[0]; // value = s.nombre (nombre limpio sin sector)
  const esReemplazo = supOpt.dataset.reemplazo === 'si';
  const supTitular  = document.getElementById('vSupTitular').value.trim();
  const dni      = document.getElementById('vDNI').value;
  const correo   = document.getElementById('vCorreo').value;
  const empresa  = document.getElementById('vEmp').value;
  const fundo    = document.getElementById('vFundo').value;
  const punto    = document.getElementById('vPunto').value;
  const fi       = document.getElementById('vFI').value;
  const ff       = document.getElementById('vFF').value;
  const semana   = document.getElementById('vSemana').value;
  const fechaInf = document.getElementById('vFechaInforme').value;
  const paraVal  = document.getElementById('vPara').value;
  const [paraNombre, paraCargo] = paraVal.split('|');
  const asunto   = document.getElementById('vAsunto').value;
  const desarrollo  = document.getElementById('vDesarrollo').value;
  const rutas    = document.getElementById('vRutas').value;
  const acciones = document.getElementById('vAcciones').value;
  const compromisos = document.getElementById('vCompromisos').value;
  const observaciones = document.getElementById('vObservaciones').value;
  const motivo   = document.getElementById('vMotivoRetraso').value;
  const logo     = empresa === 'RAPEL' ? LOGO_RAPEL : LOGO_VERFRUT;

  // Asegurar logo Unifrutti cargado antes de generar
  await _cargarLogoBase64();

  // Generar HTML del informe
  const informeHTML = generarHTMLInforme({
    logo, empresa, sup, dni, correo, fundo, punto,
    fi, ff, semana, fechaInf, paraNombre, paraCargo,
    asunto, desarrollo, rutas, acciones, compromisos,
    observaciones, motivo, fotos: visitasFotos
  });

  // Mostrar vista previa
  document.getElementById('informeVistaPrevia').innerHTML = informeHTML;
  // Guardar datos actuales para que "Enviar por Correo" pueda usarlos
  window._currentVisitaEmail = { empresa, supervisor: sup, fundo, semana };
  window._verInformeIdx = undefined;
  cerrar('mVisita');
  abrir('mVerInforme');

  // Guardar / actualizar en Google Sheets
  document.getElementById('informeVistaPrevia').innerHTML +=
    '<div id="guardandoMsg" style="text-align:center;padding:10px;color:#0b1e45;font-weight:600">⏳ Guardando en el sistema...</div>';

  const modoEdicion = window._editandoVisitaIdx !== undefined && window._editandoVisitaIdx !== null;

  let guardadoOK = false;
  try {
    if (modoEdicion) {
      const vOriginal = (window._visitasData||[])[window._editandoVisitaIdx];
      const nro = vOriginal ? vOriginal.nro : null;
      const res = await apiPost({
        action:'updateVisita', nro,
        empresa, supervisor:sup, dni, correo, fundo, punto,
        fecha_inicio:fi, fecha_fin:ff, semana, fecha_informe:fechaInf,
        para:paraNombre, asunto, desarrollo, rutas, acciones,
        compromisos, observaciones, motivo
      });
      if(!res.success) throw new Error(res.error || 'Error al actualizar');
      window._editandoVisitaIdx = null;
      invalidarCache('visitas');
      guardarCacheLS();
      cargarVisitas();
      const msg = document.getElementById('guardandoMsg');
      if(msg) msg.innerHTML = '✅ <b>Visita actualizada correctamente</b>';
      mostrarToast('✅ Visita actualizada correctamente');
      guardadoOK = true;
    } else {
      const res = await guardarVisitaSheets({
        empresa, sup, dni, correo, fundo, punto,
        fi, ff, semana, fechaInf, paraNombre,
        asunto, desarrollo, rutas, acciones,
        compromisos, observaciones, motivo,
        fotos: visitasFotos.length
      });
      guardadoOK = true;
      invalidarCache('visitas');
      guardarCacheLS();
      cargarVisitas(); // refrescar tabla automáticamente
      const msg = document.getElementById('guardandoMsg');
      if(msg) msg.innerHTML = '✅ <b>Guardado correctamente en el sistema</b>';
    }
  } catch(e) {
    const msg = document.getElementById('guardandoMsg');
    if(msg) msg.innerHTML = '⚠️ Error al guardar: ' + e.message;
    mostrarToast('❌ Error: ' + e.message, 'error');
    console.error('Error guardando visita:', e);
  }

  if(modoEdicion) return; // en edición no abrir Outlook

  // Enviar correo con mailto
  const ccFundo  = CC_FUNDO[fundo] || '';
  const ccAdmin  = USER.usuario === 'jtimoteo' ? '' : 'jtimoteo@verfrut.pe';
  const ccFinal  = [ccFundo, ccAdmin, 'jtimoteo@verfrut.pe'].filter(Boolean).join(';');
  const cuerpoEmail = saludoHora() + '.\n\n' +
    'Se adjunta el informe de las visitas realizadas a las áreas/rutas de campo ' +
    'correspondientes al período indicado, para su conocimiento y fines pertinentes.\n\n' +
    'Adj.: Informe de Visitas de Campo';
  const subj = encodeURIComponent('Informe Visita Campo Semana ' + semana + ' - ' + empresa + ' - ' + fundo);
  const para = encodeURIComponent('eduardo.covenas@unifrutti.com;joel.timoteo@unifrutti.com'   /* _DESTINATARIOS_V2 (10-nov): solo Eduardo Coveñas y Joel Timoteo */);
  const cc   = encodeURIComponent(ccFinal);
  const body = encodeURIComponent(cuerpoEmail);
  setTimeout(async () => {
    if(await appConfirm('✅ Informe generado y guardado.\n\n¿Desea abrirlo en Outlook para enviarlo?')) {
      window.location.href = 'mailto:' + para + '?subject=' + subj + '&body=' + body + (cc ? '&cc=' + cc : '');
    }
  }, 500);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '📄 Generar Informe'; }
  }
}

function enviarInformeVisita(idx) {
  console.log('[visita] enviarInformeVisita — idx:', idx,
    '| _visitasData len:', (window._visitasData||[]).length,
    '| _verInformeIdx:', window._verInformeIdx,
    '| _currentVisitaEmail:', window._currentVisitaEmail);
  let v = (window._visitasData||[])[idx];
  // Fallback 1: datos del formulario guardados al abrir el modal
  if(!v) v = window._currentVisitaEmail;
  // Fallback 2: buscar en CACHE.visitas por nro de visita actual
  if(!v && CACHE.visitas && Array.isArray(CACHE.visitas.lista)) {
    const nroActual = window._currentVisitaNro;
    if(nroActual) v = CACHE.visitas.lista.find(x => String(x.nro) === String(nroActual));
    if(!v) v = CACHE.visitas.lista[idx];
  }
  console.log('[visita] datos encontrados:', v);
  if(!v) { mostrarToast('❌ No hay datos de visita','error'); return; }
  const ccFundo = CC_FUNDO[v.fundo||v.sector] || '';
  const ccAdmin = USER.usuario === 'jtimoteo' ? '' : 'jtimoteo@verfrut.pe';
  const ccFinal = [ccFundo, ccAdmin].filter(Boolean).join(';');
  const cuerpo = saludoHora() + '.\n\n' +
    'Se adjunta el informe de las visitas realizadas a las áreas/rutas de campo ' +
    'correspondientes al período indicado, para su conocimiento y fines pertinentes.\n\n' +
    'Adj.: Informe de Visitas de Campo';
  const subj = encodeURIComponent('Informe Visita Campo Semana ' + (v.semana||'') + ' - ' + (v.empresa||'') + ' - ' + (v.fundo||v.sector||''));
  const para = encodeURIComponent('eduardo.covenas@unifrutti.com;joel.timoteo@unifrutti.com'   /* _DESTINATARIOS_V2 (10-nov): solo Eduardo Coveñas y Joel Timoteo */);
  const cc   = encodeURIComponent(ccFinal);
  const body = encodeURIComponent(cuerpo);
  const mailtoUrl = 'mailto:' + para + '?subject=' + subj + '&body=' + body + (ccFinal ? '&cc=' + cc : '');
  console.log('[visita] mailto generado:', mailtoUrl);
  const _link = document.createElement('a');
  _link.href = mailtoUrl;
  _link.target = '_blank';
  document.body.appendChild(_link);
  _link.click();
  document.body.removeChild(_link);
}

function editarVisita(idx) {
  if(idx === undefined || idx === null) return;
  const v = (window._visitasData||[])[idx];
  if(!v) { mostrarToast('❌ No hay datos de visita','error'); return; }
  const esAdmin = ROLES_ADMIN.includes(USER.rol)||ROLES_ADMIN2.includes(USER.rol);
  const miNombre = (USER.nombre||USER.usuario).toLowerCase();
  const puedeEditar = esAdmin ||
    String(v.supervisor||'').toLowerCase().includes(miNombre.split(' ')[0]) ||
    String(v.registrado_por||'').toLowerCase().includes(miNombre.split(' ')[0]);
  if(!puedeEditar){ mostrarToast('❌ No tienes permiso para editar esta visita','error'); return; }
  abrirNuevaVisita();
  window._editandoVisitaIdx = idx;
  setTimeout(() => {
    const sv = id => document.getElementById(id);
    if(sv('vEmp'))           sv('vEmp').value          = v.empresa||'';
    if(sv('vFundo'))         sv('vFundo').value         = v.fundo||v.sector||'';
    if(sv('vPunto'))         sv('vPunto').value         = v.punto||'';
    if(sv('vFI'))            sv('vFI').value            = v.fecha_inicio||v.fi||'';
    if(sv('vFF'))            sv('vFF').value            = v.fecha_fin||v.ff||'';
    if(sv('vSemana'))        sv('vSemana').value        = v.semana||'';
    if(sv('vAsunto'))        sv('vAsunto').value        = v.asunto||'';
    if(sv('vDesarrollo'))    sv('vDesarrollo').value    = v.desarrollo||'';
    if(sv('vRutas'))         sv('vRutas').value         = v.rutas||'';
    if(sv('vAcciones'))      sv('vAcciones').value      = v.acciones||'';
    if(sv('vCompromisos'))   sv('vCompromisos').value   = v.compromisos||'';
    if(sv('vObservaciones')) sv('vObservaciones').value = v.observaciones||'';
    if(sv('vMotivoRetraso')) sv('vMotivoRetraso').value = v.motivo_retraso||'';
    if(sv('vDNI'))           sv('vDNI').value           = v.dni||'';
    if(sv('vCorreo'))        sv('vCorreo').value        = v.correo||'';
    const selSup = document.getElementById('vSup');
    if(selSup && v.supervisor) {
      for(let o=0; o<selSup.options.length; o++) {
        if(selSup.options[o].value===v.supervisor || selSup.options[o].text.includes(v.supervisor.split(' ')[0])) {
          selSup.selectedIndex = o; break;
        }
      }
    }
    // _VISITAS_FIXES_V1 — Cargar fotos previas (si las hay) desde URLs en Azure Blob
    _cargarFotosEnEdicion(v);
  }, 150);
}

// ════════════════════════════════════════════════════════════════
// _VISITAS_FIXES_V1 — Helpers nuevos
// ════════════════════════════════════════════════════════════════

/**
 * _VISITAS_PDF_AZURE_V1
 * Genera el PDF del informe de visita y lo sube a Azure Blob.
 * Devuelve la URL pública del PDF, o '' si falla.
 */
async function _generarYSubirPDFInforme(datos, ts) {
  try {
    if (typeof html2pdf === 'undefined') {
      console.warn('[PDF] html2pdf no cargado, saltando');
      return '';
    }
    await _cargarLogoBase64();

    // _PDF_FOTOS_FIX_V1 — Asegurar que las fotos tengan base64 para html2canvas
    let fotosParaHTML = [];
    if (visitasFotos && visitasFotos.length) {
      console.log('[PDF] preparando ' + visitasFotos.length + ' foto(s) para el informe');
      for (let i = 0; i < visitasFotos.length; i++) {
        const f = visitasFotos[i];
        if (!f) continue;
        // Si ya tiene base64, usar directamente
        if (f.data && f.data.indexOf('data:') === 0) {
          fotosParaHTML.push({ data: f.data });
          console.log('[PDF] foto', i+1, 'usa base64 (nueva)');
        }
        // Si solo tiene URL Azure, hacer fetch para convertir a base64
        else if (f.url) {
          try {
            const resp = await fetch(f.url, { mode: 'cors' });
            const blob = await resp.blob();
            const b64 = await new Promise((res, rej) => {
              const r = new FileReader();
              r.onload  = () => res(r.result);
              r.onerror = rej;
              r.readAsDataURL(blob);
            });
            fotosParaHTML.push({ data: b64 });
            console.log('[PDF] foto', i+1, 'convertida desde URL a base64 OK');
          } catch(eu) {
            console.warn('[PDF] foto', i+1, 'no se pudo fetch desde URL, se intentara con URL directa:', eu.message);
            fotosParaHTML.push({ data: f.url });
          }
        }
      }
    } else {
      console.log('[PDF] visita SIN fotos (visitasFotos vacio o nulo)');
    }
    console.log('[PDF] fotosParaHTML final:', fotosParaHTML.length, 'fotos');

    const logo = datos.empresa === 'RAPEL' ? (typeof LOGO_RAPEL !== 'undefined' ? LOGO_RAPEL : '')
                                            : (typeof LOGO_VERFRUT !== 'undefined' ? LOGO_VERFRUT : '');

    const html = generarHTMLInforme({
      logo: logo,
      empresa: datos.empresa || '',
      sup: datos.sup || '',
      dni: datos.dni || '',
      correo: datos.correo || '',
      fundo: datos.fundo || '',
      punto: datos.punto || '',
      fi: datos.fi || '',
      ff: datos.ff || '',
      semana: datos.semana || '',
      fechaInf: datos.fechaInf || '',
      paraNombre: datos.paraNombre || '',
      paraCargo: datos.paraCargo || '',
      asunto: datos.asunto || '',
      desarrollo: datos.desarrollo || '',
      rutas: datos.rutas || '',
      acciones: datos.acciones || '',
      compromisos: datos.compromisos || '',
      observaciones: datos.observaciones || '',
      motivo: datos.motivo || '',
      fotos: fotosParaHTML
    });

    // _PDF_BLANCO_FIX_V1 — Contenedor visible (opacity:0) para que html2canvas pueda capturarlo
    const cont = document.createElement('div');
    cont.id = '_pdf_temp_' + Date.now();
    cont.style.cssText = 'position:fixed;left:0;top:0;width:794px;background:#fff;z-index:-9999;opacity:0;pointer-events:none;overflow:visible';
    cont.innerHTML = html;
    document.body.appendChild(cont);
    console.log('[PDF] contenedor creado, HTML length:', html.length, 'cont.children:', cont.children.length);

    // Esperar al render del DOM (1 frame + extra)
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise(r => setTimeout(r, 250));

    // Esperar a que TODAS las imagenes carguen (logos + fotos)
    const imgs = Array.from(cont.querySelectorAll('img'));
    console.log('[PDF] imagenes a esperar:', imgs.length);
    if (imgs.length) {
      await Promise.all(imgs.map(img => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise(res => {
          img.onload  = () => res();
          img.onerror = () => { console.warn('[PDF] img falló:', img.src.substring(0,80)); res(); };
          setTimeout(res, 4000); // timeout safety
        });
      }));
      console.log('[PDF] todas las imagenes listas');
    }

    const opt = {
      margin:       10,
      filename:     'informe.pdf',
      image:        { type: 'jpeg', quality: 0.92 },
      html2canvas:  { scale: 2, useCORS: true, allowTaint: true, logging: false, backgroundColor: '#ffffff' },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true }
    };

    // Usar API fluent explicita para evitar problemas con outputPdf
    const worker = html2pdf().set(opt).from(cont);
    await worker.toContainer();
    await worker.toCanvas();
    const canvas = worker.canvas || (worker.prop && worker.prop.canvas);
    console.log('[PDF] canvas generado:', canvas ? (canvas.width + 'x' + canvas.height) : 'NULL');
    const pdfBlob = await worker.toPdf().output('blob');
    console.log('[PDF] blob generado:', pdfBlob ? (pdfBlob.size + ' bytes') : 'NULL');
    document.body.removeChild(cont);

    // Convertir blob a base64
    const base64 = await new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload  = () => res(reader.result.split(',')[1]);
      reader.onerror = rej;
      reader.readAsDataURL(pdfBlob);
    });

    // Subir a Azure
    const nombre = 'informe_visita_' + (datos.empresa||'').replace(/[^a-zA-Z0-9]/g,'') + '_'
                 + (datos.fundo||'').replace(/[^a-zA-Z0-9]/g,'') + '_sem' + (datos.semana||'')
                 + '_' + (ts||Date.now()) + '.pdf';
    const resp = await apiPost({
      action:   'subirArchivoAzure',
      base64:   base64,
      nombre:   nombre,
      mimeType: 'application/pdf',
      carpeta:  'visitas-campo'
    });
    if (resp && resp.success && resp.url) {
      console.log('[PDF] subido OK:', resp.url);
      return resp.url;
    }
    console.warn('[PDF] sin url en respuesta:', resp);
    return '';
  } catch(e) {
    console.error('[PDF] error:', e);
    return '';
  }
}

/**
 * Sube las fotos del array visitasFotos a Azure Blob via GAS.
 * Devuelve array de URLs públicas. PARALELO (mucho más rápido).
 */
async function subirFotosVisitaAzure(nroVisita) {
  if (!visitasFotos || !visitasFotos.length) return [];
  const ts = nroVisita || Date.now();
  // PARALELO: subir todas las fotos al mismo tiempo
  const proms = visitasFotos.map(async (foto, i) => {
    // Foto previa con URL ya en Azure → reutilizar
    if (foto && foto.url) return { idx: i, url: foto.url };
    if (!foto || !foto.data) return { idx: i, url: null };
    try {
      const nombre = 'visita_' + ts + '_' + (i+1) + '.jpg';
      const resp = await apiPost({
        action:   'subirArchivoAzure',
        base64:   foto.data,
        nombre:   nombre,
        mimeType: 'image/jpeg',
        carpeta:  'visitas-campo'
      });
      if (resp && resp.success && resp.url) return { idx: i, url: resp.url };
      console.warn('[subirFotosVisita] foto', i+1, 'sin url:', resp);
      return { idx: i, url: null };
    } catch(e) {
      console.error('[subirFotosVisita] excepcion foto', i+1, e);
      return { idx: i, url: null };
    }
  });
  const results = await Promise.all(proms);
  // Conservar orden y filtrar nulls
  return results.sort((a,b)=>a.idx-b.idx).map(r=>r.url).filter(Boolean);
}

/**
 * Carga las fotos previas de una visita (URLs en Azure Blob) en el preview
 * del formulario para que el usuario las vea al editar.
 */
function _cargarFotosEnEdicion(v) {
  visitasFotos = [];
  const prev = document.getElementById('vFotosPreview');
  const count = document.getElementById('vFotosCount');
  if (!prev) return;
  prev.innerHTML = '';

  // Las URLs vienen en v.fotos_urls (array) o en v.fotos como string separado por |
  let urls = [];
  if (Array.isArray(v.fotos_urls)) urls = v.fotos_urls.filter(Boolean);
  else if (typeof v.fotos === 'string' && v.fotos.indexOf('http') !== -1) {
    urls = v.fotos.split('|').filter(Boolean);
  }

  if (!urls.length) {
    if (count) count.textContent = '0 imagen(es) seleccionada(s)';
    return;
  }

  urls.forEach((url, idx) => {
    // Guardar como objeto con url para reutilizar al re-guardar
    visitasFotos.push({ name: 'foto_previa_' + (idx+1), url: url });
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;display:inline-block';
    wrap.innerHTML = `<img src="${url}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;border:2px solid #1a7f4b" title="Foto previa">
      <button onclick="quitarFotoVisita(this.parentElement)" style="position:absolute;top:-6px;right:-6px;background:#ef4444;color:#fff;border:none;border-radius:50%;width:18px;height:18px;font-size:10px;cursor:pointer;line-height:18px;padding:0">✕</button>
      <span style="position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);background:#1a7f4b;color:#fff;font-size:9px;padding:1px 6px;border-radius:8px;font-weight:700">PREVIA</span>`;
    prev.appendChild(wrap);
  });
  if (count) count.textContent = visitasFotos.length + ' imagen(es) seleccionada(s) — incluyendo previas';
}

/**
 * Descarga el informe de una visita como PDF.
 * Reutiliza el HTML de verInformeGuardado y window.print().
 */
async function descargarPDFVisita(idx) {
  // _FIX_FINAL_V3 — Usar window.print() del navegador (siempre funciona)
  const v = (window._visitasData || [])[idx];
  if (!v) { mostrarToast('❌ No se encontraron datos del informe', 'error'); return; }
  console.log('[descargarPDF] regenerando al vuelo para visita', v.nro || idx);
  mostrarToast('⏳ Generando PDF...', 'info');

  if (!v) { mostrarToast('❌ No se encontraron datos del informe', 'error'); return; }
  console.log('[descargarPDF] generando ventana de impresion para visita', v.nro || idx);
  mostrarToast('⏳ Abriendo ventana de impresion...', 'info');

  try {
    await _cargarLogoBase64();

    // Recopilar URLs de fotos
    let fotosUrls = [];
    if (Array.isArray(v.fotos_urls)) fotosUrls = v.fotos_urls.filter(Boolean);
    else if (typeof v.fotos === 'string' && v.fotos.indexOf('http') !== -1) {
      fotosUrls = v.fotos.split('|').filter(Boolean);
    }
    console.log('[descargarPDF] fotos a incluir:', fotosUrls.length);

    // Las fotos se pasan como URLs directas (el navegador las renderiza al imprimir)
    const fotos = fotosUrls.map(url => ({ data: url }));

    const logo = v.empresa === 'RAPEL' ? LOGO_RAPEL : LOGO_VERFRUT;
    const html = generarHTMLInforme({
      logo,
      empresa: v.empresa || '',
      sup: v.supervisor || '',
      dni: v.dni || '',
      correo: v.correo || '',
      fundo: v.fundo || v.sector || '',
      punto: v.punto || '',
      fi: v.fecha_inicio || '',
      ff: v.fecha_fin || '',
      semana: v.semana || '',
      fechaInf: v.fecha_informe || '',
      paraNombre: v.para || '',
      paraCargo: '',
      asunto: v.asunto || '',
      desarrollo: v.desarrollo || '',
      rutas: v.rutas || '',
      acciones: v.acciones || '',
      compromisos: v.compromisos || '',
      observaciones: v.observaciones || '',
      motivo: v.motivo || v.motivo_retraso || '',
      fotos: fotos
    });

    const titulo = 'Informe_Visita_Sem' + (v.semana||'') + '_' + (v.empresa||'') + '_' + (v.fundo||v.sector||'').replace(/[^a-zA-Z0-9]/g, '_');

    // Abrir ventana nueva con el HTML del informe
    // El usuario usa Ctrl+P o el menu del navegador para guardar como PDF
    const w = window.open('', '_blank', 'width=900,height=900');
    if (!w) {
      mostrarToast('❌ Permití pop-ups en el navegador para ver/descargar el PDF', 'error');
      return;
    }

    // Script que se autoejecuta al cargar la ventana: muestra dialogo de imprimir
    const _scriptPrint = '\x3cscript\x3e' +
      'window.addEventListener("load", function() {' +
      '  setTimeout(function() {' +
      '    var imgs = document.querySelectorAll("img");' +
      '    var pending = imgs.length;' +
      '    if (pending === 0) { window.print(); return; }' +
      '    imgs.forEach(function(img) {' +
      '      if (img.complete) { pending--; if (pending === 0) window.print(); }' +
      '      else {' +
      '        img.onload = img.onerror = function() { pending--; if (pending === 0) window.print(); };' +
      '      }' +
      '    });' +
      '    setTimeout(function() { window.print(); }, 3000);' +
      '  }, 300);' +
      '});' +
      '\x3c/script\x3e';

    w.document.write(
      '<!DOCTYPE html><html><head>' +
      '<title>' + titulo + '</title>' +
      '<meta charset="utf-8">' +
      '<style>' +
      '  @media print { @page { margin: 15mm; size: A4 portrait; } body { margin: 0; } }' +
      '  body { font-family: Tahoma, Arial, sans-serif; font-size: 10pt; padding: 20px; }' +
      '</style>' +
      '</head><body>' + html + _scriptPrint + '</body></html>'
    );
    w.document.close();
    console.log('[descargarPDF] ventana abierta, ' + fotos.length + ' fotos');
    mostrarToast('💡 Usá "Guardar como PDF" en el dialogo de impresion', 'info');
  } catch(e) {
    console.error('[descargarPDF] error:', e);
    mostrarToast('❌ Error: ' + e.message, 'error');
  }
}

/**
 * Reenvía el informe abriendo Outlook con destinatario editable.
 */
function reenviarInformeVisita(idx) {
  const v = (window._visitasData || [])[idx];
  if (!v) { mostrarToast('❌ No se encontraron datos', 'error'); return; }
  window._reenvioVisitaIdx = idx;
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setT('reenvioVisitaInfo', 'Sem ' + (v.semana||'?') + ' — ' + (v.empresa||'') + ' — ' + (v.fundo||v.sector||''));
  // Destinatarios por defecto
  const ccFundo = (typeof CC_FUNDO !== 'undefined' && CC_FUNDO[v.fundo||v.sector]) ? CC_FUNDO[v.fundo||v.sector] : '';
  set('reenvioVisitaPara', 'eduardo.covenas@unifrutti.com;joel.timoteo@unifrutti.com'   /* _DESTINATARIOS_V2 (10-nov): solo Eduardo Coveñas y Joel Timoteo */);
  set('reenvioVisitaCC',   ccFundo);
  set('reenvioVisitaAsunto', 'Informe Visita Campo Semana ' + (v.semana||'') + ' - ' + (v.empresa||'') + ' - ' + (v.fundo||v.sector||''));
  abrir('mReenvioVisita');
}

function ejecutarReenvioVisita() {
  const idx = window._reenvioVisitaIdx;
  const v = (window._visitasData || [])[idx];
  if (!v) return;
  const para = (document.getElementById('reenvioVisitaPara').value || '').trim();
  const cc   = (document.getElementById('reenvioVisitaCC').value   || '').trim();
  const asun = (document.getElementById('reenvioVisitaAsunto').value || '').trim();
  if (!para) { mostrarToast('❌ Ingresá al menos un destinatario', 'error'); return; }
  // _VISITAS_PDF_AZURE_V1 — Incluir link al PDF si existe
  const linkPDF = v.enlace_informe || '';
  const linkLine = linkPDF
    ? '\n\nEnlace al informe (PDF): ' + linkPDF + '\n'
    : '';
  const cuerpo = (typeof saludoHora === 'function' ? saludoHora() : 'Buenas tardes') + '.\n\n' +
    'Se adjunta el informe de las visitas realizadas a las áreas/rutas de campo ' +
    'correspondientes al período indicado, para su conocimiento y fines pertinentes.' +
    linkLine + '\n' +
    'Adj.: Informe de Visitas de Campo';
  const url = 'mailto:' + encodeURIComponent(para) +
    '?subject=' + encodeURIComponent(asun) +
    '&body=' + encodeURIComponent(cuerpo) +
    (cc ? '&cc=' + encodeURIComponent(cc) : '');
  cerrar('mReenvioVisita');
  setTimeout(() => { window.location.href = url; }, 100);
}

// ══════════════════ ELIMINAR VISITA (solo admins) ══════════════════
function eliminarVisitaConfirmada(idx) {
  const usr = String(USER.usuario||'').toLowerCase();
  if (!ADMINS_ELIMINAR_VISITA.includes(usr)) {
    mostrarToast('❌ No tienes permiso para eliminar visitas','error');
    return;
  }
  const v = (window._visitasData||[])[idx];
  if (!v) { mostrarToast('❌ No se encontró la visita','error'); return; }

  window._visitaAEliminarIdx = idx;
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('elimVisitaNro',   v.nro || (idx+1));
  set('elimVisitaSup',   v.supervisor || '—');
  set('elimVisitaEmp',   v.empresa || '—');
  set('elimVisitaFecha', v.fecha_reg || v.fecha || '—');

  const inp = document.getElementById('elimVisitaConfirmTxt');
  const mot = document.getElementById('elimVisitaMotivo');
  if (inp) inp.value = '';
  if (mot) mot.value = '';
  _validarTextoEliminarVisita();
  abrir('mConfirmarEliminarVisita');
  setTimeout(() => { if (inp) inp.focus(); }, 100);
}

function _validarTextoEliminarVisita() {
  const inp = document.getElementById('elimVisitaConfirmTxt');
  const btn = document.getElementById('btnConfirmarEliminarVisita');
  if (!inp || !btn) return;
  const ok = inp.value === 'ELIMINAR';
  btn.disabled = !ok;
  btn.style.opacity = ok ? '1' : '.5';
  btn.style.cursor  = ok ? 'pointer' : 'not-allowed';
}

function _cerrarModalEliminarVisita() {
  cerrar('mConfirmarEliminarVisita');
  window._visitaAEliminarIdx = null;
}

async function _confirmarEliminarVisita() {
  const idx = window._visitaAEliminarIdx;
  if (idx === undefined || idx === null) return;
  const v = (window._visitasData||[])[idx];
  if (!v) { mostrarToast('❌ Visita no encontrada','error'); _cerrarModalEliminarVisita(); return; }
  const inp = document.getElementById('elimVisitaConfirmTxt');
  if (!inp || inp.value !== 'ELIMINAR') return;

  const motivo = String((document.getElementById('elimVisitaMotivo')||{}).value||'').trim();
  const btn = document.getElementById('btnConfirmarEliminarVisita');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Eliminando...'; }

  try {
    const r = await apiPost({
      action:  'eliminarVisita',
      nro:     v.nro,
      usuario: USER.usuario,
      rol:     USER.rol,
      motivo:  motivo
    });
    if (!r.success) {
      mostrarToast('❌ ' + (r.error || 'Error al eliminar'), 'error');
      if (btn) { btn.disabled = false; btn.textContent = '🗑️ Eliminar'; }
      return;
    }
    invalidarCache('visitas');
    guardarCacheLS();
    _cerrarModalEliminarVisita();
    mostrarToast('✅ Visita N° ' + v.nro + ' archivada en Visitas_Eliminadas');
    cargarVisitas();
  } catch(e) {
    mostrarToast('❌ Error de conexión: ' + e.message, 'error');
    if (btn) { btn.disabled = false; btn.textContent = '🗑️ Eliminar'; }
  }
}

function imprimirInforme() {
  const contenido = document.getElementById('informeVistaPrevia').innerHTML;
  const ventana = window.open('', '_blank');
  ventana.document.write(`<!DOCTYPE html><html><head>
    <meta charset="utf-8">
    <title>Informe Visita Campo</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 11pt; margin: 20px; }
      img { max-width: 100%; }
      @media print { body { margin: 10px; } }
    
/* === AUMENTO LEGIBILIDAD 18-may-2026 === */
.av-n{font-size:14px !important;font-weight:700}
.av-r{font-size:11.5px !important}
#wN{font-size:26px !important}
.ni{font-size:14px !important}
body{font-size:15px}
table th{font-size:12.5px !important;letter-spacing:.5px}
table td{font-size:13px !important}
.lbl,label{font-size:12.5px !important}
input,select,textarea{font-size:14px !important}
button{font-size:13.5px !important}
h1{font-size:22px !important}
h2{font-size:18px !important}
h3{font-size:16px !important}
</style>
  </head><body>${contenido}</div></div>
</body></html>`);
  ventana.document.close();
  ventana.focus();
  setTimeout(() => ventana.print(), 400);
}

function saludoHora() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Estimados, buenos días';
  if (h >= 12 && h < 18) return 'Estimados, buenas tardes';
  return 'Estimados, buenas noches';
}

function fechaTexto(f) {
  const meses = ['enero','febrero','marzo','abril','mayo','junio',
    'julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const d = new Date(f + 'T12:00:00');
  return d.getDate() + ' de ' + meses[d.getMonth()] + ' de ' + d.getFullYear();
}

function generarHTMLInforme(d) {
  const fotosHTML = d.fotos.map(f =>
    `<img src="${f.data}" style="width:100%;height:160px;object-fit:cover;border-radius:4px">`
  ).join('');

  const empresaNombre = d.empresa === 'RAPEL'
    ? 'SOCIEDAD AGRICOLA RAPEL S.A.C'
    : d.empresa === 'VERFRUT'
    ? 'SOCIEDAD EXPORTADORA VERFRUT S.A.C'
    : 'SOCIEDAD AGRICOLA RAPEL S.A.C / SOCIEDAD EXPORTADORA VERFRUT S.A.C';

  // Cargo del supervisor que emite el informe (campo DE)
  const _supLower = (d.sup||'').toLowerCase();
  const _ASISTENTES = ['mechato','avendaño','siancas','miranda'];
  const cargoSup = _ASISTENTES.some(k => _supLower.includes(k))
    ? 'Asistente de Relaciones Laborales'
    : (() => {
        const entry = (typeof SUPERVISORES_LISTA !== 'undefined' ? SUPERVISORES_LISTA : [])
          .find(s => _supLower.includes(s.nombre.split(' ')[0].toLowerCase()));
        return entry ? entry.cargo : 'Supervisor de Gestión Humana';
      })();

  // El firmante SIEMPRE es el supervisor que registró la visita (d.sup),
  // no el usuario logueado que está viendo/generando el PDF.
  const cargoFirmante = cargoSup;

  return `
    <div style="display:flex;align-items:flex-start;gap:16px;margin-bottom:10px">
      <div style="flex-shrink:0">
        <img src="${window._logoBase64 || d.logo || ''}" style="max-height:70px;max-width:180px;object-fit:contain" onerror="this.style.display='none'">
        <div style="font-size:8pt;color:#333;margin-top:3px;max-width:180px;line-height:1.3">${empresaNombre}</div>
      </div>
      <div style="flex:1;text-align:center">
        <div style="font-weight:bold;font-size:10pt;margin-bottom:4px;text-align:center">
          "Año de la Esperanza y el Fortalecimiento de la Democracia"
        </div>
        <p style="margin:4px 0;font-weight:bold;text-align:center">Informe Semana ${d.semana} – Empresa ${d.empresa}/DPTO. G.H./ Relaciones Laborales.</p>
      </div>
    </div>
    <table style="border-collapse:collapse;width:100%;margin-bottom:8px;font-size:11pt">
      <tr>
        <td style="padding:3px 0;font-weight:bold;width:70px;vertical-align:top">DE</td>
        <td style="padding:3px 6px;vertical-align:top">:</td>
        <td style="padding:3px 0;vertical-align:top">${d.sup}<br><span style="font-size:10pt">${cargoSup}.</span></td>
      </tr>
      <tr>
        <td style="padding:3px 0;font-weight:bold;vertical-align:top">PARA</td>
        <td style="padding:3px 6px;vertical-align:top">:</td>
        <td style="padding:3px 0;vertical-align:top">${d.paraNombre}<br><span style="font-size:10pt">${d.paraCargo}.</span></td>
      </tr>
      <tr>
        <td style="padding:3px 0;font-weight:bold;vertical-align:top">ASUNTO</td>
        <td style="padding:3px 6px;vertical-align:top">:</td>
        <td style="padding:3px 0;vertical-align:top"><b>${d.asunto}</b></td>
      </tr>
      <tr>
        <td style="padding:3px 0;font-weight:bold;vertical-align:top">FECHA</td>
        <td style="padding:3px 6px;vertical-align:top">:</td>
        <td style="padding:3px 0;vertical-align:top"><b>${fechaTexto(d.fechaInf)}</b></td>
      </tr>
    </table>
    <hr style="margin:10px 0">
    <p style="margin:6px 0"><b>I. DESARROLLO:</b></p>
    <p style="margin:4px 0;white-space:pre-wrap">${d.desarrollo}</p>
    <br>
    <p style="margin:6px 0"><b>II. RUTAS RECORRIDAS:</b></p>
    <p style="margin:4px 0;white-space:pre-wrap">${d.rutas}</p>
    <br>
    <p style="margin:6px 0"><b>III. ACCIONES TOMADAS:</b></p>
    <p style="margin:4px 0;white-space:pre-wrap">${d.acciones}</p>
    <br>
    <p style="margin:6px 0"><b>IV. COMPROMISOS:</b></p>
    <p style="margin:4px 0;white-space:pre-wrap">${d.compromisos}</p>
    <br>
    ${d.observaciones ? `<p style="margin:6px 0"><b>V. OBSERVACIONES:</b></p><p style="margin:4px 0;white-space:pre-wrap">${d.observaciones}</p><br>` : ''}
    ${d.motivo ? `<p style="margin:6px 0"><b>MOTIVO DE RETRASO:</b></p><p style="margin:4px 0">${d.motivo}</p><br>` : ''}
    ${fotosHTML ? `<p style="margin:6px 0"><b>EVIDENCIAS FOTOGRÁFICAS:</b></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px">${fotosHTML}</div>` : ''}
    <br>
    <p style="margin:4px 0">Atentamente,</p>
    <br><br>
    <p style="margin:4px 0">_________________________________</p>
    <p style="margin:4px 0"><b>${d.sup||USER.nombre}</b></p>
    <p style="margin:4px 0">${cargoFirmante}</p>
  `;
}

// ============================================================
// ESTADÍSTICAS POR AÑO - MI DASHBOARD (SUPERVISOR)
// ============================================================
async function filtrarEstadisticasDash() {
  const anio = document.getElementById('dFiltroAnio')?.value || '';
  const est  = document.getElementById('dFiltroEst')?.value || '';
  // ⭐ Si se aplica cualquier filtro y aún no está el historial completo, cargarlo
  //    (el caché del día es parcial y el filtro saldría vacío o engañoso)
  if ((anio || est) && !CACHE.historialAtenciones) {
    try { await cargarHistorialCompleto(); } catch(e) { console.warn('historial filtro:', e); }
  }
  // Si hay año seleccionado y hay historial cargado, usarlo
  let datos = _atMiArea(CACHE.historialAtenciones || CACHE.atenciones || []);   /* _AT_AMBAS_BS_V1 */
  if ((USER.rol || '').toLowerCase() === 'supervisor') {
    const _nm  = String(USER.nombre  || '').toLowerCase();
    const _usr = String(USER.usuario || '').toLowerCase();
    datos = datos.filter(a => { const sv = String(a.supervisor||'').toLowerCase(); return sv === _nm || sv === _usr; });
  }
  if (anio) datos = datos.filter(a => String(a.anio||a.fecha_atencion||'').substring(0,4) === anio);
  if (est)  datos = datos.filter(a => String(a.estado||'').toUpperCase() === est);
  dibujarEstadisticasDash(datos, true);   // esFiltro=true: redibuja SIEMPRE
}

async function cargarHistorialDash() {
  await cargarHistorialCompleto();
  filtrarEstadisticasDash();
}

async function cargarHistorialCompleto() {
  if (CACHE.historialAtenciones) return; // ya cargado
  try {
    const esAdmin = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
    const empresa = esAdmin ? '' : (USER.empresa || '');
    const d = await apiGet({action:'getAtencionesOptimizado', usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol:USER.rol, empresa, historial:true});
    if(d.success) {
      CACHE.historialAtenciones = d.data;
      // Redibujar gráficos del dashboard con historial completo
      dibujarEstadisticasDash(d.data);
    }
  } catch(e) { console.warn('historial error:', e); }
}
function dibujarEstadisticasDash(datos, esFiltro) {
  // GUARD anti-machaque: si es ADMIN y Firebase ya pinto indicadores frescos (por_mes),
  // NO recrear cM/cTendAnual/tabla desde CACHE.atenciones (parcial) -> deja el render bueno de Firebase.
  // Supervisores SI siguen normal (Firebase no tiene su desglose por mes).
  // ⭐ EXCEPCIÓN: si el usuario está FILTRANDO (esFiltro=true), SIEMPRE redibujar,
  //    porque el guard hacía que los filtros de Mi Dashboard parecieran no funcionar.
  try {
    var _esAdminDash = (typeof ROLES_VER_TODO !== 'undefined' && ROLES_VER_TODO.includes(USER.rol)) ||
                       (typeof ROLES_ADMIN   !== 'undefined' && ROLES_ADMIN.includes(USER.rol)) ||
                       (typeof ROLES_ADMIN2  !== 'undefined' && ROLES_ADMIN2.includes(USER.rol));
    var _fbFresco = _fbEstadisticas && _fbEstadisticas.por_mes && Object.keys(_fbEstadisticas.por_mes).length > 0;
    if (_esAdminDash && _fbFresco && !esFiltro) {
      console.log('[GUARD] dibujarEstadisticasDash: admin + Firebase fresco -> no recreo (deja FB)');
      return;
    }
  } catch (e) { /* si falla, seguir normal para no romper supervisores */ }
  const labels=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const anioSel = document.getElementById('dFiltroAnio')?.value || '';
  const porMes={};
  if(anioSel) {
    // Si hay año seleccionado, mostrar los 12 meses de ese año
    for(let i=1;i<=12;i++) porMes[anioSel+'-'+String(i).padStart(2,'0')]=0;
  } else {
    // Si no hay año, mostrar últimos 6 meses
    for(let i=5;i>=0;i--){const d=new Date();d.setMonth(d.getMonth()-i);porMes[d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')]=0;}
  }
  datos.forEach(a=>{const f=String(a.fecha_atencion||'').substring(0,7);if(porMes.hasOwnProperty(f)) porMes[f]++;});
  const lm=Object.keys(porMes).map(k=>labels[parseInt(k.split('-')[1])-1]||k);
  _destroyChart('m');
  const elM=document.getElementById('cM');
  if(elM) charts.m=new Chart(elM,{type:'bar',data:{labels:lm,datasets:[{label:'Atenciones',data:Object.values(porMes),backgroundColor:'#3b82f6',borderRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{maxTicksLimit:8}}}}});
  const pend=datos.filter(a=>String(a.estado||'').toUpperCase()==='EN PROCESO').length;
  const res=datos.filter(a=>String(a.estado||'').toUpperCase()==='FINALIZADO').length;
  const env=datos.filter(a=>String(a.estado||'').toUpperCase()==='ENVIADO').length;   /* _ESTADO_ENVIADO_V1 */
  _destroyChart('e');
  const elE=document.getElementById('cE');
  if(elE) charts.e=new Chart(elE,{type:'doughnut',data:{labels:['En Proceso','Enviado','Finalizado'],datasets:[{data:[pend,env,res],backgroundColor:['#f97316','#3b82f6','#22c55e']}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'}}}});
  const porAnio={};
  datos.forEach(a=>{const y=String(a.anio||a.fecha_atencion||'').substring(0,4);if(/^\d{4}$/.test(y)) porAnio[y]=(porAnio[y]||0)+1;});
  _destroyChart('tendAnual');
  const elT=document.getElementById('cTendAnual');
  if(elT){const anios=Object.keys(porAnio).sort();charts.tendAnual=new Chart(elT,{type:'line',data:{labels:anios,datasets:[{label:'Total anual',data:anios.map(y=>porAnio[y]),borderColor:'#0b1e45',backgroundColor:'rgba(11,30,69,0.1)',tension:0.4,fill:true,pointRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x: { ticks: { autoSkip: false, maxRotation: 0, minRotation: 0, callback: function (v) { return String(this.getLabelForValue(v)); } } }, y:{beginAtZero:true}}}});}
  const tbody=document.getElementById('tbResAnualBody');
  if(tbody){
    const resAnio={};
    datos.forEach(a=>{const y=String(a.anio||a.fecha_atencion||'').substring(0,4);if(!y||y.length!==4) return;if(!resAnio[y]) resAnio[y]={total:0,proc:0,res:0};resAnio[y].total++;const e=String(a.estado||'').toUpperCase();if(e==='EN PROCESO') resAnio[y].proc++;else if(e==='FINALIZADO') resAnio[y].res++;});
    const aniosOrden=Object.keys(resAnio).sort().reverse();
    tbody.innerHTML=aniosOrden.length?aniosOrden.map(y=>`<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:7px 10px;font-weight:700">${y}</td><td style="padding:7px 10px;text-align:center;font-weight:800;color:#0b1e45">${resAnio[y].total}</td><td style="padding:7px 10px;text-align:center;color:#64748b">—</td><td style="padding:7px 10px;text-align:center;color:#64748b">—</td><td style="padding:7px 10px;text-align:center;color:#f97316">${resAnio[y].proc}</td><td style="padding:7px 10px;text-align:center;color:#22c55e">${resAnio[y].res}</td></tr>`).join(''):'<tr><td colspan="6" style="text-align:center;padding:10px;color:#64748b">Sin datos</td></tr>';
  }
}
// ============================================================
// ESTADÍSTICAS POR AÑO - RESUMEN GENERAL (ADMIN)
// ============================================================
function dibujarGraficosResumen(datos) {
  const labels=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const anioSel = v('rAnio') || '';
  const porMes={};
  if(anioSel) {
    for(let i=1;i<=12;i++) porMes[anioSel+'-'+String(i).padStart(2,'0')]=0;
  } else {
    for(let i=5;i>=0;i--){const d=new Date();d.setMonth(d.getMonth()-i);porMes[d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')]=0;}
  }
  datos.forEach(a=>{const f=String(a.fecha_atencion||'').substring(0,7);if(porMes.hasOwnProperty(f)) porMes[f]++;});
  const lm=Object.keys(porMes).map(k=>labels[parseInt(k.split('-')[1])-1]||k);
  _destroyChart('rMes');
  const elRM=document.getElementById('rChartMes');
  if(elRM) charts.rMes=new Chart(elRM,{type:'bar',data:{labels:lm,datasets:[{label:'Atenciones',data:Object.values(porMes),backgroundColor:'#0b1e45',borderRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});
  const pend=datos.filter(a=>String(a.estado||'').toUpperCase()==='EN PROCESO').length;
  const res=datos.filter(a=>String(a.estado||'').toUpperCase()==='FINALIZADO').length;
  const env=datos.filter(a=>String(a.estado||'').toUpperCase()==='ENVIADO').length;   /* _ESTADO_ENVIADO_V1 */
  _destroyChart('rEst');
  const elRE=document.getElementById('rChartEst');
  if(elRE) charts.rEst=new Chart(elRE,{type:'doughnut',data:{labels:['En Proceso','Enviado','Finalizado'],datasets:[{data:[pend,env,res],backgroundColor:['#f97316','#3b82f6','#22c55e']}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'}}}});
  const porAnio={};
  datos.forEach(a=>{const y=String(a.anio||a.fecha_atencion||'').substring(0,4);if(/^\d{4}$/.test(y)) porAnio[y]=(porAnio[y]||0)+1;});
  _destroyChart('rAnual');
  const elRA=document.getElementById('rChartAnual');
  if(elRA){const anios=Object.keys(porAnio).sort();charts.rAnual=new Chart(elRA,{type:'line',data:{labels:anios,datasets:[{label:'Total anual',data:anios.map(y=>porAnio[y]),borderColor:'#d9292b',backgroundColor:'rgba(217,41,43,0.1)',tension:0.4,fill:true,pointRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}});}
  const tbody=document.getElementById('tbResAnualBodyAdmin');
  if(tbody){
    const resAnio={};
    datos.forEach(a=>{const y=String(a.anio||a.fecha_atencion||'').substring(0,4);if(!y||y.length!==4) return;if(!resAnio[y]) resAnio[y]={total:0,proc:0,res:0};resAnio[y].total++;const e=String(a.estado||'').toUpperCase();if(e==='EN PROCESO') resAnio[y].proc++;else if(e==='FINALIZADO') resAnio[y].res++;});
    const aniosOrden=Object.keys(resAnio).sort().reverse();
    tbody.innerHTML=aniosOrden.length?aniosOrden.map(y=>`<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:7px 10px;font-weight:700">${y}</td><td style="padding:7px 10px;text-align:center;font-weight:800;color:#0b1e45">${resAnio[y].total}</td><td style="padding:7px 10px;text-align:center;color:#f97316">${resAnio[y].proc}</td><td style="padding:7px 10px;text-align:center;color:#22c55e">${resAnio[y].res}</td></tr>`).join(''):'<tr><td colspan="4" style="text-align:center;padding:10px;color:#64748b">Sin datos</td></tr>';
  }
}
// ============================================================
// EXPORTAR A EXCEL
// ============================================================
/* _FECHAS_EXPORT_V1 (24-ago-2026) — las fechas salían como fecha y hora
   ANTES: se mandaba el valor tal cual venía del servidor. Cuando venía como
   "2026-08-19T05:00:00.000Z", Excel lo tomaba como TEXTO con hora incluida, y
   no se podía ordenar ni filtrar por fecha.
   AHORA: los campos de fecha se convierten a fecha REAL de Excel (sin hora) y
   se les aplica el formato dd/mm/aaaa. Quedan como fecha de verdad: se ordenan,
   se filtran y se pueden usar en fórmulas. */
function _esColumnaFecha(key, label) {
  var k = String(key || '').toLowerCase();
  var l = String(label || '').toLowerCase();
  if (k.indexOf('hora') >= 0 || l.indexOf('hora') >= 0) return false;   // las horas se dejan igual
  return k.indexOf('fecha') >= 0 || k.indexOf('cumpleanos') >= 0 ||
         l.indexOf('fecha') >= 0 || /^f\.\s/.test(l) || l.indexOf('cumplea') >= 0;
}

function _aFechaExcel(v) {
  if (v === null || v === undefined || v === '') return '';
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return '';
    return new Date(v.getFullYear(), v.getMonth(), v.getDate());
  }
  var s = String(v).trim();
  if (!s) return '';
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);              // 2026-08-19 o ISO con hora
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);                 // 19/08/2026
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  var d = new Date(s);
  if (!isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return s;                                                        // no es fecha: se deja igual
}

/* _COLUMNAS_AT_V1 (27-set-2026): TODAS las columnas de una atencion, en el orden de la hoja
   "BB. DE REGISTROS". Las usan el Excel de Mis Atenciones y la Consulta por DNI (tabla y Excel). */
var COLS_AT_TODAS = [
  {key:'nro',label:'N°'},{key:'fecha_atencion',label:'Fecha Atención'},{key:'hora_inicio',label:'H. Inicio'},{key:'hora_termino',label:'H. Término'},
  {key:'nro_semana',label:'Semana'},{key:'mes',label:'Mes'},{key:'anio',label:'Año'},
  {key:'dni',label:'DNI'},{key:'nombre',label:'Nombre'},{key:'sexo',label:'Sexo'},{key:'fecha_inicio_periodo',label:'F. Inicio Periodo'},{key:'fecha_termino_periodo',label:'F. Término Periodo'},
  {key:'empresa',label:'Empresa'},{key:'fundo',label:'Fundo/Sector'},{key:'cargo',label:'Cargo'},{key:'ruta',label:'Ruta'},{key:'codigo',label:'Código'},
  {key:'fundo_actual',label:'Fundo Actual'},{key:'celular',label:'Celular'},{key:'supervisor',label:'Supervisor'},
  {key:'detalle_documento',label:'Documento'},{key:'tipo_licencia',label:'Tipo de Licencia'},{key:'fecha_inicio_doc',label:'F. Inicio Doc.'},{key:'fecha_termino_doc',label:'F. Fin Doc.'},
  {key:'dias_transcurridos',label:'Días'},{key:'responsable_recepcion',label:'Responsable Recepción'},{key:'observaciones',label:'Observaciones'},
  {key:'estado',label:'Estado'},{key:'fecha_registro',label:'Fecha Registro'},{key:'usuario_sistema',label:'Usuario Sistema'},
  {key:'nro_licencia',label:'N° Licencia'},{key:'parentesco',label:'Parentesco'},{key:'autorizado_por',label:'Autorizado por'},   /* _AT_COLS_V1 (28-set): + F. Término Periodo y Autorizado por */
  {key:'alerta_subsidio',label:'Alerta Subsidio'}   /* _SUBSIDIO_REGISTRO_V1 */
];
var _iCod = COLS_AT_TODAS.findIndex(function (c) { return c.key === 'codigo'; }) + 1;   /* _AT_COLS_V1: Cumpleaños sigue despues de Código */
var COLS_CONSULTA_DNI = COLS_AT_TODAS.slice(0, _iCod).concat([{key:'cumpleanos',label:'Cumpleaños'}], COLS_AT_TODAS.slice(_iCod));

function exportarExcelGen(datos, columnas, nombreArchivo) {
  if(!datos || !datos.length) { mostrarToast('❌ No hay datos para exportar.', 'error'); return; }
  const filas = datos.map(row => {
    const obj = {};
    columnas.forEach(col => {
      var val = row[col.key] !== undefined ? row[col.key] : '';
      if (_esColumnaFecha(col.key, col.label)) val = _aFechaExcel(val);
      obj[col.label] = val;
    });
    return obj;
  });
  const ws = XLSX.utils.json_to_sheet(filas, { cellDates: true });
  try {
    Object.keys(ws).forEach(function (addr) {
      if (addr.charAt(0) === '!') return;
      var celda = ws[addr];
      if (celda && celda.t === 'd') { celda.z = 'dd/mm/yyyy'; }
    });
  } catch (e) { /* si el formato falla, igual sale la fecha */ }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Datos');
  XLSX.writeFile(wb, nombreArchivo + '_' + new Date().toLocaleDateString('es-PE').replace(/\//g,'-') + '.xlsx',
                 { cellDates: true });
}

function exportarAtenciones() {   /* _COLUMNAS_AT_V1: todas las columnas */
  const datos = window._atFiltradas || CACHE.atenciones || [];
  exportarExcelGen(datos, COLS_AT_TODAS, 'Atenciones');
}

function exportarResumen() {
  const datos = window._resFiltradas || CACHE.resumen?.lista || [];
  exportarExcelGen(datos, [
    {key:'nro',label:'N°'},{key:'fecha_atencion',label:'Fecha'},
    {key:'dni',label:'DNI'},{key:'nombre',label:'Nombre'},
    {key:'empresa',label:'Empresa'},{key:'supervisor',label:'Supervisor'},
    {key:'detalle_documento',label:'Documento'},{key:'estado',label:'Estado'},
    {key:'observaciones',label:'Observaciones'}
  ], 'ResumenGeneral');
}

function exportarVisitas() {
  const datos = window._visFiltradas || CACHE.visitas || [];
  exportarExcelGen(datos, [
    {key:'nro',label:'N°'},{key:'fecha_reg',label:'Fecha'},
    {key:'empresa',label:'Empresa'},{key:'supervisor',label:'Supervisor'},
    {key:'fundo',label:'Fundo'},{key:'semana',label:'Semana'},
    {key:'fecha_informe',label:'Fecha Informe'},{key:'estado',label:'Estado'}
  ], 'Visitas');
}

function exportarConsultaDNI() {   /* _COLUMNAS_AT_V1: todas las columnas (igual que la tabla) */
  const datos = window._consultaDNIResultados || [];
  exportarExcelGen(datos, COLS_CONSULTA_DNI, 'ConsultaDNI');
}

function exportarFusiones() {
  const datos = window._fusFiltradas || CACHE.fusiones || [];
  exportarExcelGen(datos, [
    {key:'id',label:'ID'},{key:'fecha',label:'Fecha'},{key:'hora',label:'Hora'},
    {key:'sector',label:'Sector'},{key:'supervisor',label:'Supervisor'},
    {key:'cantBuses',label:'Buses'},{key:'ruta_origen',label:'Ruta Origen'},
    {key:'total_trab',label:'Total Trab.'},{key:'motivo',label:'Motivo'},
    {key:'estado',label:'Estado'}
  ], 'Fusiones');
}

function exportarEstadisticasAdmin() {
  const d = CACHE.estadisticasAdmin;
  if (!d || !d.stats) { mostrarToast('❌ Sin datos. Abre Estadísticas Admin primero.', 'error'); return; }

  const wb = XLSX.utils.book_new();

  // ── Hoja 1: Resumen general ──
  const s = d.stats;
  const h1 = [
    ['Módulo', 'Total', 'Este mes', 'Indicador 1', 'Valor 1', 'Indicador 2', 'Valor 2'],
    ['Atenciones', s.atenciones.total, s.atenciones.esteMes, 'Pendientes', s.atenciones.pendientes, 'Resueltos', s.atenciones.resueltos],
    ['Visitas',    s.visitas.total,    s.visitas.esteMes,    'En plazo',   s.visitas.enPlazo,     'Retrasadas', s.visitas.retrasadas],
    ['Casos',      s.casos.total,      s.casos.esteMes,      'En plazo',   s.casos.enPlazo,       'Retrasados', s.casos.retrasados],
    ['Fusiones',   s.fusiones.total,   s.fusiones.esteMes,   'Pendientes', s.fusiones.pendientes, 'Validados',  s.fusiones.validados]
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(h1), 'Resumen');

  // ── Hoja 2: Por supervisor (ranking) ──
  const sup = Object.values(d.porSupervisor || {})
    .sort((a,b) => (b.atenciones+b.visitas+b.casos+b.fusiones) - (a.atenciones+a.visitas+a.casos+a.fusiones));
  const h2 = [['#','Supervisor','Atenciones','Pendientes','Resueltos','Visitas','V.Retrasadas','Casos','C.Retrasados','Fusiones','TOTAL']];
  sup.forEach((r, i) => h2.push([
    i+1, r.nombre, r.atenciones, r.atPendientes, r.atResueltos,
    r.visitas, r.viRetrasadas, r.casos, r.caRetrasados||0, r.fusiones,
    r.atenciones + r.visitas + r.casos + r.fusiones
  ]));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(h2), 'Por Supervisor');

  // ── Hoja 3: Tendencia últimos 6 meses ──
  const t = d.tendencia || [];
  const h3 = [['Mes','Atenciones','Visitas','Casos','Fusiones']];
  t.forEach(r => h3.push([r.label, r.atenciones, r.visitas, r.casos, r.fusiones]));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(h3), 'Tendencia 6 meses');

  XLSX.writeFile(wb, 'EstadisticasAdmin_' + hoy() + '.xlsx');
  mostrarToast('✅ Excel exportado — 3 hojas');
}

// ── Filtros persistentes en localStorage ──
function _guardarFiltros(modulo, ids) {
  const vals = {};
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) vals[id] = el.value;
  });
  try { localStorage.setItem('rl_filtros_' + modulo, JSON.stringify(vals)); } catch(e) {}
}

function _restaurarFiltros(modulo, ids) {
  try {
    const raw = localStorage.getItem('rl_filtros_' + modulo);
    if (!raw) return;
    const vals = JSON.parse(raw);
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el && vals[id] !== undefined) el.value = vals[id];
    });
  } catch(e) {}
}

function _limpiarFiltros(modulo, ids, recargar) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  try { localStorage.removeItem('rl_filtros_' + modulo); } catch(e) {}
  if (typeof recargar === 'function') recargar();
}

// ── Firebase: manejadores en script principal ──
window._fbOnAlertas = function(alertas) {
  const badge = document.getElementById('badgeFbAlertas');
  if (!alertas.length) {
    if (badge) badge.style.display = 'none';
    _fbRenderLista([]);
    return;
  }
  if (badge) { badge.textContent = alertas.length; badge.style.display = 'inline-block'; }
  _fbRenderLista(alertas);
  // Toast solo para la más reciente que no se haya mostrado aún en esta sesión
  const masReciente = alertas.reduce((a, b) => ((a.fecha || 0) > (b.fecha || 0) ? a : b), {});
  const claveVisto  = '_fb_v_' + (masReciente._fbKey || masReciente.id || '');
  if (masReciente.mensaje && !sessionStorage.getItem(claveVisto)) {
    mostrarToast('⚡ ' + masReciente.mensaje, 'error');
    sessionStorage.setItem(claveVisto, '1');
    if (window.Notification && Notification.permission === 'granted') {
      try {
        new Notification('⚠️ Sistema RL - Caso por vencer', {
          body: masReciente.mensaje,
          icon: '/sistema-rl-verfrut/frontend/images/logo-unifrutti.jpg',
          tag: 'rl-alerta-' + (masReciente._fbKey || masReciente.id || Date.now()),
          requireInteraction: false
        });
      } catch(e) {}
    }
  }
};

function _fbRenderLista(alertas) {
  const el = document.getElementById('listaFbAlertas');
  if (!el) return;
  if (!alertas.length) {
    el.innerHTML = '<div style="padding:24px;text-align:center;color:#94a3b8;font-size:12px">✅ Sin alertas pendientes</div>';
    return;
  }
  const usuarioId = (USER.usuario || USER.nombre || 'user').replace(/[^a-zA-Z0-9]/g, '_');
  el.innerHTML = alertas.map(a => {
    const fbKey = a._fbKey || a.id || '';
    const fecha = a.fecha ? new Date(a.fecha).toLocaleDateString('es-PE', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : '';
    // Severidad por color: usa el campo 'dias' si viene; si no, la infiere del mensaje
    let _sev;
    if (typeof a.dias === 'number') _sev = a.dias <= 0 ? 'vencido' : (a.dias <= 1 ? 'hoy' : 'porvencer');
    else {
      const _m = String(a.mensaje || '').toLowerCase();
      _sev = (_m.includes('venció') || _m.includes('vencido') || _m.includes('retras')) ? 'vencido'
           : (_m.includes('hoy') || _m.includes('mañana')) ? 'hoy' : 'porvencer';
    }
    const _est = {
      vencido:   { bg:'#fef2f2', bd:'#fecaca', tx:'#991b1b', lb:'🔴 Vencido / retrasado' },
      hoy:       { bg:'#fff7ed', bd:'#fed7aa', tx:'#9a3412', lb:'🟠 Vence hoy / mañana' },
      porvencer: { bg:'#fefce8', bd:'#fde68a', tx:'#854d0e', lb:'🟡 Por vencer' }
    }[_sev];
    return `<div style="background:${_est.bg};border:1px solid ${_est.bd};border-radius:10px;padding:12px 14px;margin-bottom:8px">
      <div style="font-size:10px;font-weight:700;color:${_est.tx};margin-bottom:4px;text-transform:uppercase;letter-spacing:.5px">${_est.lb}</div>
      <div style="font-size:12px;color:#0f172a;font-weight:600;margin-bottom:8px">${a.mensaje || ''}</div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:10px;color:#94a3b8">${fecha}</span>
        <button onclick="_fbMarcarLeidaUI('${fbKey}')" style="padding:4px 12px;background:${_est.tx};color:#fff;border:none;border-radius:6px;font-size:10px;font-weight:700;cursor:pointer;transition:opacity .2s" onmouseover="this.style.opacity='.8'" onmouseout="this.style.opacity='1'">✓ Marcar leída</button>
      </div>
    </div>`;
  }).join('');
}

function _fbMarcarLeidaUI(alertaId) {
  if (!alertaId) return;
  const usuarioId = (USER.usuario || USER.nombre || 'user').replace(/[^a-zA-Z0-9]/g, '_');
  if (typeof window._fbMarcarLeida === 'function') window._fbMarcarLeida(alertaId, usuarioId);
}

function togglePanelFbAlertas() {
  const panel = document.getElementById('ovFbAlertas');
  if (panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function _fbSolicitarPermiso() {
  if (!window.Notification) return;
  // Solo pedir una vez — si ya se preguntó, no volver a molestar
  const yaPreg = localStorage.getItem('rl_notif_perm');
  if (yaPreg) return;
  if (Notification.permission === 'granted') {
    localStorage.setItem('rl_notif_perm', 'granted');
    return;
  }
  if (Notification.permission === 'denied') {
    localStorage.setItem('rl_notif_perm', 'denied');
    return;
  }
  // permission === 'default': pedir por primera y única vez
  Notification.requestPermission().then(result => {
    localStorage.setItem('rl_notif_perm', result);
    console.log('[Notificaciones] Permiso:', result);
  }).catch(() => {});
}

function _fbIniciarConRetry(usuarioId, intentos) {
  if (typeof window._fbIniciarEscucha === 'function') {
    window._fbIniciarEscucha(usuarioId);
    _fbSolicitarPermiso();
    console.log('[Firebase] Escucha iniciada para usuario:', usuarioId);
  } else if (intentos > 0) {
    setTimeout(() => _fbIniciarConRetry(usuarioId, intentos - 1), 700);
  } else {
    console.warn('[Firebase] SDK no disponible tras reintentos — verifica CSP y conexión');
  }
}
