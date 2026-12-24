/* _NUCLEO_PARTES_V1 (24-dic-2026): parte 2 de 5 de 04-nucleo-dashboard.js (lineas 2237-4295 del original, sin cambios). Se cargan en el mismo lugar y orden; interruptor localStorage.rl_nucleo_partes='off' vuelve al archivo unico. */
const ARTICULOS_RAPEL = [
  'Art. 24 a) - Abandono injustificado de trabajo',
  'Art. 24 b) - Incumplimiento de obligaciones laborales',
  'Art. 24 c) - Desobediencia a órdenes del empleador',
  'Art. 24 d) - Falta de probidad o conducta inmoral',
  'Art. 24 e) - Actos de violencia o intimidación',
  'Art. 24 f) - Perjuicio material intencional',
  'Art. 24 g) - Ausencias injustificadas',
  'Art. 24 h) - Impuntualidad reiterada',
  'Art. 24 i) - Incumplimiento del Reglamento Interno',
  'Art. 25 - Falta grave',
  'RIT - Infracción al Reglamento Interno de Trabajo',
  'Otros'
];

const ARTICULOS_VERFRUT = [
  'Art. 24 a) - Abandono injustificado de trabajo',
  'Art. 24 b) - Incumplimiento de obligaciones laborales',
  'Art. 24 c) - Desobediencia a órdenes del empleador',
  'Art. 24 d) - Falta de probidad o conducta inmoral',
  'Art. 24 e) - Actos de violencia o intimidación',
  'Art. 24 f) - Perjuicio material intencional',
  'Art. 24 g) - Ausencias injustificadas',
  'Art. 24 h) - Impuntualidad reiterada',
  'Art. 24 i) - Incumplimiento del Reglamento Interno',
  'Art. 25 - Falta grave',
  'RIT - Infracción al Reglamento Interno de Trabajo',
  'Otros'
];

let casosData  = [];
let casosFotos = [];
let _modoCaso  = 'concluido'; // 'investigacion' | 'concluido'
let _editandoCasoNro = null;  // nro del caso en edición, null si es nuevo
let _transicionoAConcluido = false; // true cuando se hace click en "Concluir caso" durante edición

// ── Mapeo usuario → nombre de carpeta en Drive ────────────────
const CASOS_USER_MAP = {
  ptamayo:   'PTAMAYO',   atineo:    'ATINEO',     fpulache:  'FPULACHE',
  yluzon:    'YLUZON',    sviera:    'SVIERA',      ecastro:   'ECASTRO',
  almartinez:'ALMARTINEZ',fzapata:   'FZAPATA',    rmolero:   'RMOLERO',
  ovilela:   'OVILELA',   jchavez:   'JCHAVEZ',    jtimoteo:  'JTIMOTEO',
  mmechato:  'MURIEL MECHATO',       javendano: 'JAVENDANI',
  jsiancas:  'JSIANCAS',  smiranda:  'SMIRANDA',
  mportocarrero: 'MPORTOCARRERO', jfernandez: 'JFERNANDEZ', lcovenas: 'LCOVENAS'
};
const CASOS_MAX_MB = 10; // tamaño máximo de archivos (configurable)

/** Devuelve el nombre de carpeta Drive del usuario actual */
function getCarpetaUsuarioCaso() {
  const u = (USER.usuario || '').toLowerCase().trim();
  return CASOS_USER_MAP[u] || u.toUpperCase();
}

// ── Lógica de temporadas y días hábiles ──────────────────────

/* _CALENDARIO_V1 (27-set-2026): CALENDARIO LABORAL unico para casos, visitas y cumplimiento.
   Dias laborables y feriados los define el administrador en Cumplimiento > Configuracion
   (llegan con el control de cumplimiento y se recuerdan en este navegador). Por defecto LUN-VIE
   y los feriados nacionales. Antes: temporada alta L-V / baja L-Sab y sin feriados. */
var RL_CAL_DEF = { dias: [1, 2, 3, 4, 5], feriados: ["2026-01-01", "2026-04-02", "2026-04-03", "2026-05-01", "2026-06-07", "2026-06-29", "2026-07-23", "2026-07-28", "2026-07-29", "2026-08-06", "2026-08-30", "2026-10-08", "2026-11-01", "2026-12-08", "2026-12-09", "2026-12-25", "2027-01-01", "2027-03-25", "2027-03-26", "2027-05-01", "2027-06-07", "2027-06-29", "2027-07-23", "2027-07-28", "2027-07-29", "2027-08-06", "2027-08-30", "2027-10-08", "2027-11-01", "2027-12-08", "2027-12-09", "2027-12-25"] };
var RL_CAL = (function () {
  try { var c = JSON.parse(localStorage.getItem('rl_calendario') || 'null'); if (c && Array.isArray(c.dias) && c.dias.length && Array.isArray(c.feriados)) return c; } catch (e) {}
  return RL_CAL_DEF;
})();
function rlCalFijar(c) {
  if (!c || !Array.isArray(c.dias) || !c.dias.length) return;
  RL_CAL = { dias: c.dias.map(Number), feriados: (c.feriados || []).map(String) };
  try { localStorage.setItem('rl_calendario', JSON.stringify(RL_CAL)); } catch (e) {}
}
/* _PLAZO_VIGENTE_V1 (28-set-2026): plazos de casos desde la configuracion (Cumplimiento > Configuracion, solo jtimoteo).
   Cada caso usa el plazo vigente el dia en que se REGISTRO: un cambio de plazo no altera los casos anteriores. */
var RL_PLAZOS = (function () {
  try { var p = JSON.parse(localStorage.getItem('rl_plazos') || 'null'); if (p && p.plazo_investigacion) return p; } catch (e) {}
  return { plazo_investigacion: 5, plazo_documentos: 7, plazo_cierre: 10, historial: [] };
})();
function rlPlazosFijar(p) {
  if (!p || !p.plazo_investigacion) return;
  RL_PLAZOS = { plazo_investigacion: +p.plazo_investigacion, plazo_documentos: +p.plazo_documentos, plazo_cierre: +p.plazo_cierre, historial: Array.isArray(p.historial) ? p.historial : [] };
  try { localStorage.setItem('rl_plazos', JSON.stringify(RL_PLAZOS)); } catch (e) {}
}
function rlPlazoEn(clave, fechaRegYmd) {   /* = cumplPlazoEn_ del Apps Script */
  var actual = RL_PLAZOS[clave];
  if (!fechaRegYmd) return actual;
  for (var i = 0; i < RL_PLAZOS.historial.length; i++) { var h = RL_PLAZOS.historial[i]; if (h && h.clave === clave && fechaRegYmd <= String(h.hasta)) { var n = parseInt(h.valor, 10); return isNaN(n) ? actual : n; } }
  return actual;
}
function rlEsLaborable(fecha) {
  var d = (fecha instanceof Date) ? fecha : new Date(fecha + 'T00:00:00');
  if (RL_CAL.dias.indexOf(d.getDay()) < 0) return false;
  var k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  return RL_CAL.feriados.indexOf(k) < 0;
}
function rlDiasTexto() {
  var N = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], o = [1, 2, 3, 4, 5, 6, 0].filter(function (x) { return RL_CAL.dias.indexOf(x) >= 0; });
  var seguidos = o.every(function (x, i) { return i === 0 || x === (o[i - 1] + 1) % 7; });
  return o.length > 2 && seguidos ? N[o[0]] + '-' + N[o[o.length - 1]] : o.map(function (x) { return N[x]; }).join(', ');
}

/**
 * Detecta la temporada de una fecha
 * Baja: 01 Ene – 26 Jun  (Lun-Vie)
 * Alta: 27 Jun – 31 Dic  (Lun-Sáb)
 */
function detectarTemporada(fecha) {
  const d = (fecha instanceof Date) ? fecha : new Date(fecha + 'T00:00:00');
  const mes = d.getMonth() + 1;
  const dia = d.getDate();
  if (mes < 6 || (mes === 6 && dia <= 26)) return 'baja';
  return 'alta';
}

/**
 * Determina si una fecha es día hábil según su temporada
 * Baja: Lun(1)–Vie(5) | Alta: Lun(1)–Sáb(6)  — Domingo nunca hábil
 */
function esDiaHabilCaso(fecha) {   /* _CALENDARIO_V1 */
  return rlEsLaborable(fecha);
}

/**
 * Suma N días hábiles a una fecha (la fecha de inicio no se cuenta)
 */
function sumarDiasHabiles(fechaInicio, cantidad) {
  const d = new Date(fechaInicio); d.setHours(0, 0, 0, 0);
  let contados = 0;
  while (contados < cantidad) {
    d.setDate(d.getDate() + 1);
    if (esDiaHabilCaso(d)) contados++;
  }
  return d;
}

/**
 * Cuenta días hábiles entre dos fechas (inicio no incluido, fin incluido)
 */
function calcularDiasHabilesTranscurridos(fechaInicio, fechaFin) {
  const ini = new Date(fechaInicio); ini.setHours(0, 0, 0, 0);
  const fin = new Date(fechaFin);   fin.setHours(0, 0, 0, 0);
  if (fin <= ini) return 0;
  const cur = new Date(ini); cur.setDate(cur.getDate() + 1);
  let count = 0;
  while (cur <= fin) { if (esDiaHabilCaso(cur)) count++; cur.setDate(cur.getDate() + 1); }
  return count;
}

/**
 * Calcula días hábiles de retraso respecto a fecha límite (0 si no hay retraso)
 */
function calcularRetraso(fechaLimite, fechaActual) {
  const limite = new Date(fechaLimite + 'T00:00:00');
  const hoy = new Date(fechaActual); hoy.setHours(0, 0, 0, 0);
  if (hoy <= limite) return 0;
  return calcularDiasHabilesTranscurridos(limite, hoy);
}

/**
 * Porcentaje de avance: 100% en plazo, decrece 10% por cada día hábil de retraso
 */
function calcularAvance(diasRetraso) {
  return Math.max(0, 100 - (diasRetraso * 10));
}

/** Color semáforo según estado y días restantes */
function _estadoPlazoColor(estadoCaso, diasRestantes) {
  if (!estadoCaso) return '#64748b';
  const _ec = String(estadoCaso||'');
  if (_ec.includes('VENCIDO') || _ec.includes('CON_RETRASO')) return '#dc2626';
  if (diasRestantes <= 1) return '#d97706';
  return '#16a34a';
}

// ── Apertura de modales ───────────────────────────────────────

function abrirNuevoCaso() {
  abrir('mTipoCaso');
}

function abrirCasoInvestigacion() {
  cerrar('mTipoCaso');
  _modoCaso = 'investigacion';
  _editandoCasoNro = null;
  limpiarFormCaso();
  document.getElementById('mCasoTitulo').textContent = '🔍 Caso en Investigación';
  document.getElementById('panelAdjuntosCaso').style.display = 'none';
  const psanc = document.getElementById('panelSancionCaso');
  if (psanc) psanc.style.display = 'none';
  document.getElementById('cEstadoGestion').value = 'EN PROCESO';
  abrir('mCaso');
}

function abrirCasoConcluido() {
  cerrar('mTipoCaso');
  _modoCaso = 'concluido';
  _editandoCasoNro = null;
  limpiarFormCaso();
  document.getElementById('mCasoTitulo').textContent = '✅ Caso Concluido';
  document.getElementById('panelAdjuntosCaso').style.display = 'block';
  const psanc = document.getElementById('panelSancionCaso');
  if (psanc) psanc.style.display = 'block';
  document.getElementById('cEstadoGestion').value = 'CERRADO';
  abrir('mCaso');
}

function concluirCasoDirecto(idx) {
  editarCaso(idx);
  setTimeout(function(){ try { pasarACasoConcluido(); } catch(e){ console.warn('concluir directo:', e); } }, 0);
}

function editarCaso(idx) {
  const c = casosData[idx];
  if (!c) return;
  const esAdmin = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  const miNombre = (USER.nombre || USER.usuario).toLowerCase();
  const esDueño  = String(c.supervisor||'').toLowerCase().includes(miNombre.split(' ')[0]) ||
                   String(c.registrado_por||'').toLowerCase().includes(miNombre.split(' ')[0]);
  if (!esAdmin && !esDueño) { mostrarToast('❌ Sin permiso para editar este caso','error'); return; }

  _editandoCasoNro = c.nro;
  // Detectar modo por estado guardado (compatible con registros antiguos)
  const estadoGuardado = c.estado_caso || c.estado || '';
  _modoCaso = estadoGuardado.startsWith('CONCLUIDO') ? 'concluido' : 'investigacion';
  limpiarFormCaso();
  _editandoCasoNro = c.nro; // limpiarFormCaso lo resetea a null — re-asignar
  document.getElementById('mCasoTitulo').textContent = '✏️ Editar Caso N° ' + c.nro;
  document.getElementById('panelAdjuntosCaso').style.display = _modoCaso === 'concluido' ? 'block' : 'none';
  // Archivos ya subidos: mostrar estado y dejar la re-subida como opcional (no exigir)
  (function(){
    const uInf = c.archivo_informe_url || c.enlace_informe || '';
    const uRep = c.archivo_descargo_url || c.enlace_reporte || '';
    window._casoEditUrls = { informe: uInf, reporte: uRep };
    const cim = document.getElementById('cInformeMsg');
    const crm = document.getElementById('cReporteMsg');
    if (cim) cim.innerHTML = uInf
      ? '✅ Ya subido — <a href="'+uInf+'" target="_blank" style="color:#1462ad;font-weight:600">Ver informe</a> · <span style="color:#94a3b8">reemplazar es opcional</span>'
      : (_modoCaso === 'concluido' ? '<span style="color:#dc2626">Aún sin informe — adjunta el PDF</span>' : '');
    if (crm) crm.innerHTML = uRep
      ? '✅ Ya subido — <a href="'+uRep+'" target="_blank" style="color:#1462ad;font-weight:600">Ver reporte</a> · <span style="color:#94a3b8">reemplazar es opcional</span>'
      : (_modoCaso === 'concluido' ? '<span style="color:#dc2626">Aún sin reporte — adjunta el PDF</span>' : '');
  })();
  // Mostrar botón "Concluir caso" solo si el caso está actualmente en Investigación
  const btnConcluir = document.getElementById('btnPasarConcluido');
  if (btnConcluir) btnConcluir.style.display = _modoCaso === 'investigacion' ? 'inline-block' : 'none';

  // Prefill trabajador
  document.getElementById('mCasoDNI').value  = c.dni     || '';
  document.getElementById('cNombre').value   = c.nombre  || '';
  document.getElementById('cEmpresa').value  = c.empresa || '';
  document.getElementById('cCargo').value    = c.cargo   || '';
  document.getElementById('cSector').value   = c.sector  || '';
  document.getElementById('cIngreso').value = c.ingreso ? String(c.ingreso).split('T')[0] : '';
  document.getElementById('cTermino').value = c.termino ? String(c.termino).split('T')[0] : '';
  document.getElementById('panelDatosCaso').style.display = 'block';
  window._casoTrabajador = { nombre:c.nombre, empresa:c.empresa, cargo:c.cargo };

  // Prefill caso
  (function(){
    const sel = document.getElementById('cSupervisor');
    const val = c.supervisor || '';
    if (val && ![...sel.options].some(o => o.value === val || o.textContent === val)) {
      const o = document.createElement('option'); o.value = o.textContent = val; sel.appendChild(o);
    }
    sel.value = val;
  })();
  document.getElementById('cMotivo').value        = c.motivo         || '';
  mostrarMotivoExtraCaso();
  document.getElementById('cMotivoExtra').value   = c.motivo_extra   || '';
  document.getElementById('cFechaReporte').value = c.fecha_reporte ? String(c.fecha_reporte).split('T')[0] : '';
  if (c.fecha_reporte) calcularFechaLimiteCaso();
  document.getElementById('cRedaccion').value     = c.redaccion      || '';
  document.getElementById('cEstadoGestion').value = (c.estado_gestion && c.estado_gestion !== 'PENDIENTE') ? c.estado_gestion : 'EN PROCESO';
  document.getElementById('cGravedad').value      = c.gravedad       || 'MEDIO';
  document.getElementById('cMotivoRetraso').value = c.motivo_retraso || '';
  // Sanción: visible si modo concluido o estamos editando (el supervisor puede transicionar)
  const psanc = document.getElementById('panelSancionCaso');
  if (psanc) psanc.style.display = _modoCaso === 'concluido' ? 'block' : 'none';
  // Prefill sanción
  const ts = document.getElementById('cTipoSancion');
  const _tsGuardada = String(c.tipo_sancion || '').trim();
  const _tieneMedidaReal = _tsGuardada !== '' && _tsGuardada.toUpperCase() !== 'PENDIENTE';
  // Toggle segun lo guardado: medida real => SI; vacio/PENDIENTE => NO
  const _rSi = document.querySelector('input[name="medidaDisp"][value="SI"]');
  const _rNo = document.querySelector('input[name="medidaDisp"][value="NO"]');
  if (_rSi && _rNo) { _rSi.checked = _tieneMedidaReal; _rNo.checked = !_tieneMedidaReal; }
  if (ts) ts.value = _tieneMedidaReal ? _tsGuardada : '';
  if (typeof toggleMedidaDisponible === 'function') toggleMedidaDisponible();
  const si = document.getElementById('cSancionInicio');
  if (si) si.value = c.sancion_fecha_inicio || '';
  const sf = document.getElementById('cSancionFin');
  if (sf) sf.value = c.sancion_fecha_fin || '';
  const sd = document.getElementById('cSancionDias');
  if (sd) sd.value = c.sancion_dias || '';
  // Mostrar sub-panel suspensión si aplica
  if (typeof mostrarSuspensionCaso === 'function') mostrarSuspensionCaso();
  abrir('mCaso');
  mostrarBotonEliminarCasoSiAplica();
}

// ════════════════════════════════════════════════════════
// ELIMINAR CASO - Botón solo visible para admins autorizados
const ADMINS_ELIMINAR_CASO_FRONT = ['jtimoteo', 'mportocarrero', 'jfernandez', 'lcovenas'];
function _esAdminEliminarCaso() {
  try {const u = String((USER && USER.usuario) || '').trim().toLowerCase();
    return ADMINS_ELIMINAR_CASO_FRONT.includes(u);} catch(e) { return false; }
}

function mostrarBotonEliminarCasoSiAplica() {
  const btn = document.getElementById('btnEliminarCaso');
  if (!btn) return;const enEdicion = !!_editandoCasoNro;
  btn.style.display = (enEdicion && _esAdminEliminarCaso()) ? 'inline-block' : 'none';
}

function abrirModalEliminarCaso() {
  if (!_editandoCasoNro) { mostrarToast('No hay caso en edición'); return; }
  if (!_esAdminEliminarCaso()) { mostrarToast('No tienes permisos para eliminar casos'); return; }
const dni = (document.getElementById('mCasoDNI') || {}).value || '';
  const nombre = (document.getElementById('cNombre') || {}).value || '';const motivo = (document.getElementById('cMotivo') || {}).value || '';
  const resumen = document.getElementById('elimCasoResumen');
  if (resumen) {
resumen.innerHTML = '<strong>N° ' + _editandoCasoNro + '</strong> — ' +
                        (dni ? 'DNI ' + dni + ' · ' : '') +
                        (nombre || '(sin nombre)') +(motivo ? '<br><small style="color:#6b7280">Motivo: ' + motivo + '</small>' : '');
  }
document.getElementById('elimCasoMotivo').value = '';
  document.getElementById('elimCasoConfirmar').checked = false;
  document.getElementById('elimCasoMotivoHint').textContent = '0 / mínimo 10 caracteres';
  document.getElementById('elimCasoMotivoHint').style.color = '#6b7280';
  validarMotivoEliminarCaso();
abrir('mEliminarCaso');
}

function validarMotivoEliminarCaso() {
  const motivo = (document.getElementById('elimCasoMotivo').value || '').trim();
  const confirmado = document.getElementById('elimCasoConfirmar').checked;const hint = document.getElementById('elimCasoMotivoHint');
  const btn = document.getElementById('btnConfirmarEliminarCaso');
  hint.textContent = motivo.length + ' / mínimo 10 caracteres';hint.style.color = motivo.length >= 10 ? '#16a34a' : '#dc2626';
  const valido = motivo.length >= 10 && confirmado;
  btn.disabled = !valido;btn.style.cursor = valido ? 'pointer' : 'not-allowed';
  btn.style.opacity = valido ? '1' : '0.5';
}

async function confirmarEliminarCaso() {
  const motivo = (document.getElementById('elimCasoMotivo').value || '').trim();
  const confirmado = document.getElementById('elimCasoConfirmar').checked;if (motivo.length < 10) { mostrarToast('Motivo debe tener al menos 10 caracteres'); return; }
  if (!confirmado) { mostrarToast('Debes marcar la casilla de confirmación'); return; }
if (!_editandoCasoNro) { mostrarToast('No hay caso en edición'); return; }
  const btn = document.getElementById('btnConfirmarEliminarCaso');
  btn.disabled = true;btn.textContent = '⏳ Eliminando...';
  try {
    const r = await apiPost({action: 'eliminarCaso',
      nro: _editandoCasoNro,
      usuario: (USER && USER.usuario) || '',motivo: motivo
    });if (r && r.success) {
      mostrarToast('✅ ' + (r.mensaje || 'Caso archivado'));
      cerrar('mEliminarCaso');cerrar('mCaso');
      /* _ELIM_CASO_LISTA_V1: quitar el caso de la lista guardada en el navegador (antes seguia visible hasta recargar) */
      try { const _nroE = String(_editandoCasoNro); if (Array.isArray(CACHE.casos)) CACHE.casos = CACHE.casos.filter(c => String(c.nro) !== _nroE); guardarCacheLS(); } catch (eL) {}
      _editandoCasoNro = null;
      if (typeof cargarCasos === 'function') cargarCasos();
      if (typeof cargarCasosSilencioso === 'function') setTimeout(cargarCasosSilencioso, 800);
    } else { mostrarToast('❌ ' + ((r && r.error) || 'Error al eliminar'));
      btn.disabled = false;btn.textContent = '🗑️ Eliminar caso';
    }} catch(e) {
    mostrarToast('❌ Error de red: ' + e.message);
    btn.disabled = false;btn.textContent = '🗑️ Eliminar caso';
  }
}

function pasarACasoConcluido() {
  if (!_editandoCasoNro) return; // solo válido durante edición
  _modoCaso = 'concluido';
  _transicionoAConcluido = true;
  document.getElementById('panelAdjuntosCaso').style.display = 'block';
  const psanc = document.getElementById('panelSancionCaso');
  if (psanc) psanc.style.display = 'block';
  document.getElementById('cEstadoGestion').value = 'CERRADO';
  // Recalcular el estado de plazo como CONCLUIDO_* (lee fecha_limite del form)
  const fl = document.getElementById('cFechaLimite').value;
  if (fl) calcularEstadoCaso(fl);
  // Ajustar título y ocultar el propio botón
  const titulo = document.getElementById('mCasoTitulo');
  if (titulo) titulo.textContent = '✏️ Editar Caso N° ' + _editandoCasoNro + ' — ✅ Concluyendo';
  const btn = document.getElementById('btnPasarConcluido');
  if (btn) btn.style.display = 'none';
  mostrarBotonEliminarCasoSiAplica();
  // Foco en el primer input de archivo
  const ci = document.getElementById('cInforme');
  if (ci) ci.focus();
  mostrarToast('Sube el Informe y el Reporte de Infracción para concluir el caso');
}

function limpiarFormCaso() {
  ['mCasoDNI','cNombre','cEmpresa','cCargo','cSector','cIngreso','cTermino',
   'cFechaReporte','cFechaLimite','cTemporada','cEstadoCaso','cRedaccion',
   'cMotivoExtra','cMotivoRetraso','cBuscarMsg',
   'cSancionInicio','cSancionFin','cSancionDias'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.value !== undefined ? el.value='' : null;
    if(el && (el.tagName==='DIV'||el.tagName==='SPAN')) el.textContent='';
  });
  ['cSupervisor','cMotivo'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.selectedIndex=0;
  });
  const bmsg = document.getElementById('cBuscarMsg');
  if(bmsg) bmsg.textContent='';
  const pd = document.getElementById('panelDatosCaso');
  if(pd) pd.style.display='none';
  const pa = document.getElementById('panelAvanceCaso');
  if(pa) pa.style.display='none';
  const pm = document.getElementById('panelMotivoExtraCaso');
  if(pm) pm.style.display='none';
  const pmc = document.getElementById('panelMotivoCaso');
  if(pmc) pmc.style.display='none';
  const ci = document.getElementById('cInforme');
  if(ci) ci.value='';
  const cr = document.getElementById('cReporte');
  if(cr) cr.value='';
  const cim = document.getElementById('cInformeMsg');
  if(cim) cim.textContent='';
  const crm = document.getElementById('cReporteMsg');
  if(crm) crm.textContent='';
  const cgm = document.getElementById('cGuardarMsg');
  if(cgm) { cgm.textContent=''; cgm.style.display='none'; }
  window._casoTrabajador = null;
  window._casoEditUrls = { informe:'', reporte:'' };
  _editandoCasoNro = null;
  _transicionoAConcluido = false;
  const titulo = document.getElementById('mCasoTitulo');
  if(titulo) titulo.textContent = '⚖️ Registro de Caso';
  const padj = document.getElementById('panelAdjuntosCaso');
  if(padj) padj.style.display = 'block';
  const btnConc = document.getElementById('btnPasarConcluido');
  if(btnConc) btnConc.style.display = 'none';
  // Reset sanción
  const cTipoS = document.getElementById('cTipoSancion');
  if(cTipoS) cTipoS.value = '';
  const psanc = document.getElementById('panelSancionCaso');
  if(psanc) psanc.style.display = 'none';
  const psusp = document.getElementById('panelSuspension');
  if(psusp) psusp.style.display = 'none';
  const btnElim = document.getElementById('btnEliminarCaso');
  if (btnElim) btnElim.style.display = 'none';
}

async function buscarTrabajadorCaso() {
  const dni = document.getElementById('mCasoDNI').value.trim();
  const msg = document.getElementById('cBuscarMsg');
  if(!dni || dni.length < 2) { msg.textContent='⚠️ Ingresa el DNI'; msg.style.color='#dc2626'; return; }
  // Revisar índice local primero (_indiceTrabs preconstruido al cargar)
  const _tcLocal = (window._indiceTrabs && window._indiceTrabs[dni]) || (window._trabajadoresCache && window._trabajadoresCache[dni]);
  if (_tcLocal) {
    const tc = _tcLocal;
    document.getElementById('cNombre').value  = tc.nombre  || '';
    document.getElementById('cEmpresa').value = tc.empresa || '';
    document.getElementById('cCargo').value   = tc.cargo   || '';
    document.getElementById('cSector').value  = tc.fundo_actual || tc.fundo || '';
    document.getElementById('cIngreso').value = tc.fecha_inicio_periodo ? String(tc.fecha_inicio_periodo).split('T')[0] : '';
    document.getElementById('cTermino').value = tc.fecha_termino_periodo ? String(tc.fecha_termino_periodo).split('T')[0] : '';
    document.getElementById('panelDatosCaso').style.display = 'block';
    msg.textContent = '✅ ' + tc.nombre + ' — ' + tc.empresa + ' (caché)';
    msg.style.color = '#16a34a';
    window._casoTrabajador = tc;
    return;
  }
  console.log('[buscarTrabajadorCaso] DNI enviado:', dni, '| empresa: AMBAS (Supabase)');
  msg.textContent='🔍 Buscando...';
  msg.style.color='#64748b';
  try {
    const _azRec = await buscarTrabajadorPorDniAzure(dni, '');
    const t = _mapTrabajadorAzureALegado(_azRec);
    if(t) {
      document.getElementById('cNombre').value  = t.nombre  || '';
      document.getElementById('cEmpresa').value = t.empresa || '';
      document.getElementById('cCargo').value   = t.cargo   || '';
      document.getElementById('cSector').value  = t.fundo_actual || t.fundo || '';
      document.getElementById('cIngreso').value = t.fecha_inicio_periodo
        ? String(t.fecha_inicio_periodo).split('T')[0] : '';
      document.getElementById('cTermino').value = t.fecha_termino_periodo
        ? String(t.fecha_termino_periodo).split('T')[0] : '';
      document.getElementById('panelDatosCaso').style.display = 'block';
      msg.textContent = '✅ Encontrado: ' + t.nombre + ' — ' + t.empresa;
      msg.style.color = '#16a34a';
      window._casoTrabajador = t;
      if(!window._trabajadoresCache) window._trabajadoresCache = {};
      window._trabajadoresCache[dni] = t;
    } else {
      msg.textContent = '⚠️ DNI no encontrado';
      msg.style.color = '#dc2626';
      document.getElementById('panelDatosCaso').style.display = 'none';
    }
  } catch(e) {
    console.error('[buscarTrabajadorCaso] Error:', e);
    msg.textContent = '❌ Error: ' + e.message;
    msg.style.color = '#dc2626';
  }
}

function mostrarMotivoExtraCaso() {
  const motivo = document.getElementById('cMotivo').value;
  document.getElementById('panelMotivoExtraCaso').style.display =
    motivo === 'Otros' ? 'block' : 'none';
}

// ── Cálculo de plazos ─────────────────────────────────────────

/** Actualiza los campos automáticos al seleccionar fecha de reporte */
function calcularFechaLimiteCaso() {
  const fechaStr = document.getElementById('cFechaReporte').value;
  if (!fechaStr) return;
  const fechaRep = new Date(fechaStr + 'T00:00:00');
  const temporada = detectarTemporada(fechaRep);
  document.getElementById('cTemporada').value = temporada === 'baja' ? 'Temporada Baja' : 'Temporada Alta';
  // Plazo: dias habiles desde el dia siguiente al reporte (_PLAZO_VIGENTE_V1: el configurado, vigente el dia del REGISTRO del caso)
  const _h = new Date(); let _fReg = _h.getFullYear() + '-' + ('0' + (_h.getMonth() + 1)).slice(-2) + '-' + ('0' + _h.getDate()).slice(-2);
  try { if (typeof _editandoCasoNro !== 'undefined' && _editandoCasoNro) { const _cc = (casosData || []).find(x => String(x.nro) === String(_editandoCasoNro)); if (_cc && _cc.fecha_reg) _fReg = String(_cc.fecha_reg).slice(0, 10); } } catch (e) {}
  const fechaLimite = sumarDiasHabiles(fechaRep, rlPlazoEn('plazo_investigacion', _fReg) || 5);
  const fl = fechaLimite.toISOString().split('T')[0];
  document.getElementById('cFechaLimite').value = fl;
  calcularEstadoCaso(fl);
}

/**
 * Calcula y muestra el estado automático del caso
 * Estados: EN_PROCESO_DENTRO_PLAZO | EN_PROCESO_VENCIDO |
 *          CONCLUIDO_DENTRO_PLAZO  | CONCLUIDO_CON_RETRASO
 */
function calcularEstadoCaso(fechaLimiteStr) {
  if (!fechaLimiteStr) return;
  const hoy    = new Date(); hoy.setHours(0, 0, 0, 0);
  const limite = new Date(fechaLimiteStr + 'T00:00:00');
  const panel  = document.getElementById('panelAvanceCaso');
  const esConcluido = _modoCaso === 'concluido';
  const diasRetraso = calcularRetraso(fechaLimiteStr, hoy);
  const pct         = calcularAvance(diasRetraso);
  panel.style.display = 'block';

  let estadoPlazo, etiqueta, color, bg, border;

  if (diasRetraso === 0) {
    const diasRestantes = calcularDiasHabilesTranscurridos(hoy, limite);
    estadoPlazo = esConcluido ? 'CONCLUIDO_DENTRO_PLAZO' : 'EN_PROCESO_DENTRO_PLAZO';
    if (!esConcluido && diasRestantes <= 1) {
      // Amarillo: por vencer
      color = '#d97706'; bg = '#fffbeb'; border = '#fde68a';
      etiqueta = '⚠️ EN PROCESO — vence hoy o mañana (' + diasRestantes + ' día(s) restante(s))';
    } else {
      color = '#16a34a'; bg = '#f0fdf4'; border = '#bbf7d0';
      etiqueta = esConcluido ? '✅ CONCLUIDO DENTRO DEL PLAZO' : '✅ EN PROCESO — DENTRO DEL PLAZO';
    }
  } else {
    // Rojo: vencido
    estadoPlazo = esConcluido ? 'CONCLUIDO_CON_RETRASO' : 'EN_PROCESO_VENCIDO';
    color = '#dc2626'; bg = '#fef2f2'; border = '#fecaca';
    etiqueta = (esConcluido ? '⛔ OBSERVADO POR RETRASO' : '🔴 EN PROCESO — VENCIDO') +   /* _PLAZO_VIGENTE_V1: documentos subidos fuera de plazo */
               ' — ' + diasRetraso + ' día(s) hábil(es) de retraso';
  }

  // Actualizar UI
  document.getElementById('cEstadoCaso').value       = estadoPlazo;
  document.getElementById('cEstadoCaso').style.color = color;
  document.getElementById('cEstadoLabel').textContent = etiqueta;
  document.getElementById('cPorcentaje').textContent  = pct + '%';
  document.getElementById('cPorcentaje').style.color  = color;
  document.getElementById('cBarraAvance').style.width      = pct + '%';
  document.getElementById('cBarraAvance').style.background = color;
  panel.style.background  = bg;
  panel.style.borderColor = border;
  document.getElementById('panelMotivoCaso').style.display = diasRetraso > 0 ? 'block' : 'none';

  // Guardar datos para guardarCaso()
  const flEl = document.getElementById('cFechaLimite');
  flEl.dataset.diasRetraso = diasRetraso;
  flEl.dataset.pct         = pct;
  flEl.dataset.estadoPlazo = estadoPlazo;
}

// ── Sanción: mostrar/ocultar panel de suspensión y calcular días ──
function toggleMedidaDisponible() {
  const sel = document.querySelector('input[name="medidaDisp"]:checked');
  const tieneMedida = sel && sel.value === 'SI';
  const wrap = document.getElementById('wrapTipoSancion');
  if (wrap) wrap.style.display = tieneMedida ? 'grid' : 'none';
  if (!tieneMedida) {
    const ts = document.getElementById('cTipoSancion'); if (ts) ts.value = '';
    const ps = document.getElementById('panelSuspension'); if (ps) ps.style.display = 'none';
  }
}

function mostrarSuspensionCaso() {
  const tipo = document.getElementById('cTipoSancion').value;
  const panel = document.getElementById('panelSuspension');
  if (!panel) return;
  if (tipo === 'Suspensión') {
    panel.style.display = 'block';
  } else {
    panel.style.display = 'none';
    // Limpiar campos al cambiar a otra sanción
    const ini = document.getElementById('cSancionInicio'); if (ini) ini.value = '';
    const fin = document.getElementById('cSancionFin');    if (fin) fin.value = '';
    const dia = document.getElementById('cSancionDias');   if (dia) dia.value = '';
  }
}

function calcularDiasSuspension() {
  const ini = document.getElementById('cSancionInicio').value;
  const fin = document.getElementById('cSancionFin').value;
  const out = document.getElementById('cSancionDias');
  if (!ini || !fin) { if (out) out.value = ''; return; }
  const dIni = new Date(ini + 'T00:00:00');
  const dFin = new Date(fin + 'T00:00:00');
  if (dFin < dIni) {
    if (out) out.value = '';
    mostrarToast('❌ La fecha fin no puede ser anterior a la fecha inicio', 'error');
    return;
  }
  const ms = dFin - dIni;
  const dias = Math.round(ms / 86400000) + 1; // calendario, inclusivo
  if (out) out.value = dias;
}

// ── Subida de archivos a Drive ────────────────────────────────

/** Genera nombre normalizado del archivo: {dni}_{tipo}_{yyyymmdd}.pdf */
function nombreArchivoCaso(dni, tipo, fechaReporte) {
  const yyyymmdd = (fechaReporte || '').replace(/-/g, '') ||
                   new Date().toISOString().split('T')[0].replace(/-/g, '');
  return `${dni}_${tipo}_${yyyymmdd}.pdf`;
}


async function guardarCaso() {
  try {
    const _mSel = (document.getElementById('cMotivo')||{}).value || '';
    const _mExtra = (document.getElementById('cMotivoExtra')||{}).value.trim();
    if (_mSel === 'Otros' && _mExtra) _guardarMotivoNuevo(_mExtra);
  } catch(e){}
  const dni         = document.getElementById('mCasoDNI').value.trim();
  const t           = window._casoTrabajador || {};
  const nombre      = t.nombre || '';
  const empresa     = t.empresa || '';
  const cargo       = t.cargo || t.oficio || '';
  const sector      = t.fundo_actual || t.fundo || t.zona || '';
  const ingreso     = t.fecha_inicio_periodo ? String(t.fecha_inicio_periodo).split('T')[0] : '';
  const termino     = t.fecha_termino ? String(t.fecha_termino).split('T')[0] : '';
  const supervisor  = document.getElementById('cSupervisor').value;
  const motivo      = document.getElementById('cMotivo').value;
  const motivoExtra = document.getElementById('cMotivoExtra').value.trim();
  const fechaRep    = document.getElementById('cFechaReporte').value;
  const fechaLim    = document.getElementById('cFechaLimite').value;
  const temporada   = document.getElementById('cTemporada').value;
  const estadoGestion = document.getElementById('cEstadoGestion').value;
  const gravedad    = document.getElementById('cGravedad').value;
  const redaccion   = document.getElementById('cRedaccion').value.trim();
  const motivoRet   = document.getElementById('cMotivoRetraso').value.trim();
  const flEl        = document.getElementById('cFechaLimite');
  const diasRetraso = Number(flEl.dataset.diasRetraso || 0);
  const pct         = Number(flEl.dataset.pct || 100);
  const estadoPlazo = flEl.dataset.estadoPlazo || '';

  // ── Validaciones ─────────────────────────────────────────────
  if (!dni)        { mostrarToast('❌ Busca un trabajador primero','error'); return; }
  if (!supervisor) { mostrarToast('❌ Selecciona un supervisor','error'); return; }
  if (!motivo)     { mostrarToast('❌ Selecciona el motivo','error'); return; }
  if (motivo === 'Otros' && !motivoExtra) { mostrarToast('❌ Especifica el motivo','error'); return; }
  if (!fechaRep)   { mostrarToast('❌ Ingresa la fecha de reporte','error'); return; }
  if (!redaccion)  { mostrarToast('❌ Ingresa la redacción del caso','error'); return; }

  // Motivo de retraso obligatorio cuando el caso está vencido
  const estaVencido = estadoPlazo === 'EN_PROCESO_VENCIDO' || estadoPlazo === 'CONCLUIDO_CON_RETRASO';
  if (estaVencido && !motivoRet) {
    mostrarToast('❌ El caso está vencido: debes ingresar el motivo del retraso','error');
    document.getElementById('panelMotivoCaso').style.display = 'block';
    document.getElementById('cMotivoRetraso').focus();
    return;
  }

  const esConcluido = _modoCaso === 'concluido';
  const informeFile = document.getElementById('cInforme');
  const reporteFile = document.getElementById('cReporte');

  // Adjuntos obligatorios:
  //  - al crear un caso concluido nuevo
  //  - al pasar de Investigación → Concluido durante edición
  const _uEdit = window._casoEditUrls || {};
  const _yaTieneArchivos = !!_uEdit.informe && !!_uEdit.reporte;
  const exigirAdjuntos = esConcluido && (!_editandoCasoNro || _transicionoAConcluido) && !_yaTieneArchivos;
  if (exigirAdjuntos) {
    if (!informeFile.files[0]) { mostrarToast('❌ Adjunta el Informe (PDF)','error'); return; }
    if (!reporteFile.files[0]) { mostrarToast('❌ Adjunta el Reporte de Infracción (PDF)','error'); return; }
  }

  // Sanción: obligatoria al concluir
  const tipoSancion = (document.getElementById('cTipoSancion')?.value || '').trim();
  const sancionInicio = (document.getElementById('cSancionInicio')?.value || '').trim();
  const sancionFin    = (document.getElementById('cSancionFin')?.value || '').trim();
  const sancionDias   = (document.getElementById('cSancionDias')?.value || '').trim();
  // Toggle: ¿ya tiene la medida? Por defecto NO => PENDIENTE
  const _medidaSel = document.querySelector('input[name="medidaDisp"]:checked');
  const _medidaDisponible = _medidaSel && _medidaSel.value === 'SI';
  if (esConcluido && _medidaDisponible) {
    if (!tipoSancion) { mostrarToast('❌ Selecciona el Tipo de Sanción','error'); return; }
    if (tipoSancion === 'Suspensión') {
      if (!sancionInicio) { mostrarToast('❌ Indica la fecha de inicio de la suspensión','error'); return; }
      if (!sancionFin)    { mostrarToast('❌ Indica la fecha de fin de la suspensión','error'); return; }
      if (new Date(sancionFin + 'T00:00:00') < new Date(sancionInicio + 'T00:00:00')) {
        mostrarToast('❌ La fecha fin no puede ser anterior a la fecha inicio','error'); return;
      }
    }
  }

  if (window._savingCaso) return; window._savingCaso = true; const btn = document.querySelector('#mCaso .btn-n:last-child');
  btn.textContent = '⏳ Guardando...'; btn.disabled = true;

  let informe = null, reporte = null;

  if (esConcluido && (informeFile.files[0] || reporteFile.files[0])) {
    btn.textContent = '⏳ Subiendo archivos...';
    const uploads = await Promise.all([
      informeFile.files[0] ? _subirViaBackend(informeFile.files[0], 'casos-rl', {modulo:'casos', usuario:USER.usuario||'', empresa}) : Promise.resolve(null),
      reporteFile.files[0] ? _subirViaBackend(reporteFile.files[0], 'casos-rl', {modulo:'casos', usuario:USER.usuario||'', empresa}) : Promise.resolve(null)
    ]);
    informe = uploads[0]; reporte = uploads[1];
    if ((informeFile.files[0] && !informe) || (reporteFile.files[0] && !reporte)) {
      mostrarToast('❌ Error al subir archivos. Intenta nuevamente.','error');
      btn.textContent = '💾 Guardar Caso'; btn.disabled = false; window._savingCaso = false;
      return;
    }
    btn.textContent = '⏳ Guardando...';
  }

  // Calcular días restantes al momento de guardar
  const hoy    = new Date(); hoy.setHours(0, 0, 0, 0);
  const limite = fechaLim ? new Date(fechaLim + 'T00:00:00') : hoy;
  const diasRestantes = hoy <= limite ? calcularDiasHabilesTranscurridos(hoy, limite) : 0;

  try {
    const payload = {
      dni, nombre, empresa, cargo, sector, ingreso, termino,
      supervisor, motivo, motivo_extra: motivoExtra,
      fecha_reporte:              fechaRep,
      fecha_inicio_plazo:         fechaRep,
      fecha_limite:               fechaLim,
      temporada,
      estado_plazo:               estadoPlazo,
      estado_caso:                estadoPlazo,
      estado_gestion:             estadoGestion,
      gravedad,
      tipo_sancion:               esConcluido ? (_medidaDisponible ? tipoSancion : 'PENDIENTE') : '',
      sancion_fecha_inicio:       (esConcluido && tipoSancion === 'Suspensión') ? sancionInicio : '',
      sancion_fecha_fin:          (esConcluido && tipoSancion === 'Suspensión') ? sancionFin : '',
      sancion_dias:               (esConcluido && tipoSancion === 'Suspensión') ? Number(sancionDias) || 0 : 0,
      redaccion,
      motivo_retraso:             motivoRet,
      dias_habiles_transcurridos: diasRetraso,
      dias_restantes:             diasRestantes,
      porcentaje_avance:          pct,
      fecha_conclusion:           esConcluido ? new Date().toISOString().split('T')[0] : '',
      usuario_registro:           USER.usuario || '',
      registrado_por:             USER.nombre  || USER.usuario || ''
    };
    if (informe) {
      payload.nombre_informe      = informe.nombre;
      payload.archivo_informe_url = informe.url;
      payload.enlace_informe      = informe.url;
    }
    if (reporte) {
      payload.nombre_reporte       = reporte.nombre;
      payload.archivo_descargo_url = reporte.url;
      payload.enlace_reporte       = reporte.url;
    }

    const action = _editandoCasoNro ? 'updateCaso' : 'saveCaso';
    if (_editandoCasoNro) payload.nro = _editandoCasoNro;

    const res = await apiPost({ action, ...payload });
    if (res.success) {
      if (informe) registrarArchivoEnSheets(informe, { casoId: res.nro, modulo: 'casos', empresa });
      if (reporte) registrarArchivoEnSheets(reporte, { casoId: res.nro, modulo: 'casos', empresa });

      // BUG 3: actualizar tabla inmediatamente sin esperar recarga desde API
      const nroCaso = res.nro || _editandoCasoNro;
      const casoLocal = { ...payload, nro: nroCaso };
      if (_editandoCasoNro) {
        if (CACHE.casos) {
          const idx = CACHE.casos.findIndex(c => String(c.nro) === String(_editandoCasoNro));
          if (idx !== -1) CACHE.casos[idx] = Object.assign({}, CACHE.casos[idx], casoLocal);
        }
      } else {
        if (!CACHE.casos) CACHE.casos = [];
        CACHE.casos.unshift(casoLocal);
      }
      casosData = CACHE.casos;
      renderTablaCasos(casosData);

      // BUG 1: NO cerrar el modal — mostrar mensaje de éxito dentro
      const msgEl = document.getElementById('cGuardarMsg');
      const _avisoPend = (esConcluido && !_medidaDisponible)
        ? ' — Medida PENDIENTE: cuando tu jefatura la indique, da Editar y registra la medida.'
        : '';
      const textoOk = (_editandoCasoNro
        ? '✅ Caso actualizado correctamente'
        : '✅ Caso registrado correctamente (N° ' + nroCaso + ')') + _avisoPend;
      if (msgEl) {
        msgEl.textContent = textoOk;
        msgEl.style.display = 'block';
        msgEl.style.background = '#dcfce7';
        msgEl.style.color = '#15803d';
        msgEl.style.border = '1px solid #bbf7d0';
      }
      mostrarToast(textoOk);
      _editandoCasoNro = null;

      // ⭐ Revalidar en SEGUNDO PLANO sin borrar la tabla (antes: invalidarCache +
      //    cargarCasos dejaba "Cargando..." 2-5 seg y podía pisar los informes recién subidos)
      window._casoRecienGuardado = {
        nro: String(nroCaso), ts: Date.now(),
        estado: { estado_caso: payload.estado_caso||payload.estado_plazo||payload.estado||'', estado_gestion: payload.estado_gestion||'', porcentaje: payload.porcentaje, porcentaje_avance: payload.porcentaje_avance, dias_retraso: payload.dias_retraso, fecha_limite: payload.fecha_limite, motivo_retraso: payload.motivo_retraso, tipo_sancion: payload.tipo_sancion, sancion_fecha_inicio: payload.sancion_fecha_inicio, sancion_fecha_fin: payload.sancion_fecha_fin, sancion_dias: payload.sancion_dias },
        urls: {
          archivo_informe_url:  payload.archivo_informe_url  || _uEdit.informe || '',
          enlace_informe:       payload.enlace_informe       || _uEdit.informe || '',
          nombre_informe:       payload.nombre_informe       || '',
          archivo_descargo_url: payload.archivo_descargo_url || _uEdit.reporte || '',
          enlace_reporte:       payload.enlace_reporte       || _uEdit.reporte || '',
          nombre_reporte:       payload.nombre_reporte       || ''
        }
      };
      cargarCasosSilencioso();
      guardarCacheLS();
    } else {
      mostrarToast('❌ Error: ' + res.error, 'error');
    }
  } catch(e) {
    mostrarToast('❌ Error al guardar: ' + e.message, 'error');
  } finally {
    btn.textContent = '💾 Guardar Caso'; btn.disabled = false; window._savingCaso = false;
  }
}

// ── Notificaciones: casos vencidos o por vencer en ≤2 días ──
function verificarCasosPorVencer() {
  let casos = CACHE.casos || [];
  if (!casos.length) return;
  // Alcance: admins ven todos; supervisores solo los casos que registraron
  const _esAdminVC = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  if (!_esAdminVC) {
    const _pnVC = (USER.nombre || USER.usuario || '').toLowerCase().trim().split(' ')[0];
    const _usVC = (USER.usuario || '').toLowerCase().trim();
    casos = casos.filter(c => String(c.supervisor||'').toLowerCase().includes(_pnVC) || String(c.registrado_por||'').toLowerCase().includes(_pnVC) || String(c.usuario_registro||'').toLowerCase().trim() === _usVC);
  }
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const en2dias = new Date(hoy); en2dias.setDate(en2dias.getDate() + 2);

  const alertas = casos.filter(c => {
    const estado = String(c.estado_caso || c.estado || '').toUpperCase();
    if (['RESUELTO', 'FINALIZADO', 'CONCLUIDO', 'CERRADO'].some(s => estado.includes(s))) return false;
    if (!c.fecha_limite) return false;
    const lim = new Date(c.fecha_limite + 'T00:00:00');
    return lim <= en2dias;
  });

  const badge = document.getElementById('badgeCasos');
  if (badge) {
    if (alertas.length) { badge.textContent = alertas.length; badge.style.display = 'inline-block'; }
    else { badge.style.display = 'none'; }
  }

  if (alertas.length) {
    const vencidos  = alertas.filter(c => new Date(c.fecha_limite + 'T00:00:00') < hoy).length;
    const porVencer = alertas.length - vencidos;
    let msg = '⚠️ Casos: ';
    if (vencidos)  msg += vencidos  + ' vencido' + (vencidos  > 1 ? 's' : '');
    if (porVencer) msg += (vencidos ? ', ' : '') + porVencer + ' por vencer (≤2 días)';
    mostrarToast(msg, 'error');

    // Firebase: enviar alerta por cada caso (solo admins, ID determinístico para evitar duplicados)
    const esAdminFb = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
    if (esAdminFb && typeof window._fbEnviarAlerta === 'function') {
      alertas.forEach(c => {
        const lim = new Date(c.fecha_limite + 'T00:00:00');
        const diasRestantes = Math.ceil((lim - hoy) / (1000 * 60 * 60 * 24));
        const cuando = diasRestantes <= 0 ? 'venció' : diasRestantes === 1 ? 'vence mañana' : 'vence en 2 días';
        const nro  = c.nro || '?';
        const trab = c.nombre || c.trabajador || 'sin nombre';
        const fbId = 'caso_' + String(nro).replace(/[^a-zA-Z0-9]/g, '_') + '_' + (c.fecha_limite || '').replace(/-/g, '');
        window._fbEnviarAlerta({
          id: fbId,
          tipo: 'caso_por_vencer',
          mensaje: 'Caso #' + nro + ' — ' + trab + ' ' + cuando,
          fecha: Date.now(),
          caso_nro: nro,
          dias: diasRestantes
        });
      });
    }
  }
}

/* ═══ FASE 2: MOTIVOS DINÁMICOS COMPARTIDOS ═══ */
async function cargarMotivosCasos() {
  _aplicarMotivosAlSelect();
  try {
    const d = await apiGet({ action: 'getMotivosCasos' });
    if (d && d.success && Array.isArray(d.data) && d.data.length) {
      localStorage.setItem('motivosCasos_v1', JSON.stringify(d.data));
      _aplicarMotivosAlSelect();
      if (document.getElementById('cChips')) renderChipsCasos();
    }
  } catch(e) {}
}
function _motivosCasosLista() {
  let lista = MOTIVOS_CASOS_BASE.slice();
  try {
    const cache = JSON.parse(localStorage.getItem('motivosCasos_v1') || '[]');
    if (cache.length) lista = cache.slice();
  } catch(e){}
  lista = lista.filter(m => String(m).toLowerCase() !== 'otros');
  lista.sort((a,b)=>a.localeCompare(b));
  lista.push('Otros');
  return lista;
}
function _aplicarMotivosAlSelect() {
  const sel = document.getElementById('cMotivo');
  if (!sel) return;
  const actual = sel.value;
  const lista = _motivosCasosLista();
  sel.innerHTML = '<option value="">-- Seleccionar --</option>' +
    lista.map(m => '<option>' + String(m) + '</option>').join('');
  if (actual && lista.indexOf(actual) !== -1) sel.value = actual;
}
async function _guardarMotivoNuevo(motivo) {
  motivo = String(motivo || '').trim();
  if (!motivo) return;
  try {
    let cache = JSON.parse(localStorage.getItem('motivosCasos_v1') || '[]');
    if (!cache.some(m => String(m).toLowerCase() === motivo.toLowerCase())) {
      cache.push(motivo);
      localStorage.setItem('motivosCasos_v1', JSON.stringify(cache));
    }
  } catch(e){}
  try { await apiPost({ action: 'addMotivoCaso', motivo: motivo, usuario: USER.usuario }); } catch(e){}
}

/* ═══ FASE 1: BÚSQUEDA TURBO + CHIPS (todo en memoria, 0 llamadas) ═══ */
var _casoFiltroChip = { tipo:'', valor:'' };
var MOTIVOS_CASOS_BASE = ['Hurto','Indisciplina','Trato inadecuado','Incumplimiento de pauta','Incumplimiento de funciones','Faltas injustificadas','Daños a la propiedad de la empresa','Hostigamiento laboral','Otros'];

function _chip(label, tipo, valor, color) {
  const activo = _casoFiltroChip.tipo === tipo && _casoFiltroChip.valor === valor;
  const bg = activo ? color : '#fff';
  const fg = activo ? '#fff' : color;
  return '<span onclick="toggleChipCaso(\''+tipo+'\',\''+String(valor).replace(/'/g,"\\'")+'\')" '+
    'style="cursor:pointer;user-select:none;padding:4px 11px;border-radius:999px;font-size:11px;font-weight:700;'+
    'border:1.5px solid '+color+';background:'+bg+';color:'+fg+';transition:all .12s">'+label+'</span>';
}
function renderChipsCasos() {
  // 1) Desplegable de motivos (incluye los dinámicos)
  const selM = document.getElementById('cChipMotivo');
  if (selM) {
    let motivos = MOTIVOS_CASOS_BASE.slice();
    try { const extra = JSON.parse(localStorage.getItem('motivosCasos_v1')||'[]'); extra.forEach(m=>{ if(m && motivos.indexOf(m)===-1) motivos.push(m); }); } catch(e){}
    motivos = motivos.filter(m => String(m).toLowerCase() !== 'otros');
    motivos.sort((a,b)=>a.localeCompare(b));
    motivos.push('Otros');
    const actual = (_casoFiltroChip.tipo === 'motivo') ? _casoFiltroChip.valor : '';
    selM.innerHTML = '<option value="">Todos los motivos</option>' +
      motivos.map(m => '<option'+(m===actual?' selected':'')+'>'+String(m)+'</option>').join('');
  }
  // 2) Chips de estado/medida (botones)
  const cont = document.getElementById('cChips');
  if (!cont) return;
  let h = '<span style="font-size:11px;color:var(--gr);font-weight:700;margin-right:2px">Estado / Medida:</span>';
  h += _chip('🔴 En investigación', 'estado', 'investigacion', '#d97706');
  h += _chip('✅ Concluidos', 'estado', 'concluido', '#16a34a');
  h += '<span style="width:1px;height:18px;background:var(--bd);margin:0 3px"></span>';
  h += _chip('⛔ Suspensión', 'medida', 'suspension', '#dc2626');
  h += _chip('📄 Memorándum', 'medida', 'memorandum', '#7c3aed');
  h += _chip('🗣️ Llamada de atención', 'medida', 'llamada', '#0891b2');
  cont.innerHTML = h;
}

// Filtrar por motivo desde el desplegable
function filtrarPorMotivoChip(valor) {
  if (valor) _casoFiltroChip = { tipo:'motivo', valor:valor };
  else if (_casoFiltroChip.tipo === 'motivo') _casoFiltroChip = { tipo:'', valor:'' };
  renderChipsCasos();
  aplicarFiltrosCasos();
}

// Botón "← Ver todos": limpia buscador + cualquier filtro y muestra todo
function verTodosLosCasos() {
  _casoFiltroChip = { tipo:'', valor:'' };
  const b = document.getElementById('cBuscar'); if (b) b.value = '';
  const selM = document.getElementById('cChipMotivo'); if (selM) selM.value = '';
  renderChipsCasos();
  aplicarFiltrosCasos();
}
function toggleChipCaso(tipo, valor) {
  if (_casoFiltroChip.tipo === tipo && _casoFiltroChip.valor === valor) _casoFiltroChip = { tipo:'', valor:'' };
  else _casoFiltroChip = { tipo:tipo, valor:valor };
  renderChipsCasos();
  aplicarFiltrosCasos();
}
function _norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim(); }
function aplicarFiltrosCasos() {
  const q = _norm(document.getElementById('cBuscar')?.value);
  const clr = document.getElementById('cBuscarClear');
  if (clr) clr.style.display = q ? 'block' : 'none';
  let lista = (casosData || []).slice();
  if (q) {
    lista = lista.filter(c =>
      _norm(c.nombre).indexOf(q) !== -1 || String(c.dni||'').indexOf(q) !== -1 ||
      _norm(c.motivo).indexOf(q) !== -1 || _norm(c.motivo_extra).indexOf(q) !== -1 ||
      _norm(c.sector).indexOf(q) !== -1 || _norm(c.supervisor).indexOf(q) !== -1);
  }
  const ch = _casoFiltroChip;
  if (ch.tipo === 'motivo') {
    lista = lista.filter(c => _norm(c.motivo) === _norm(ch.valor) || _norm(c.motivo_extra) === _norm(ch.valor));
  } else if (ch.tipo === 'estado') {
    lista = lista.filter(c => {
      const concl = String(c.estado_caso||c.estado||'').toUpperCase().startsWith('CONCLUIDO') ||
        ['CERRADO','CONCLUIDO','RESUELTO','FINALIZADO'].some(s => String(c.estado_gestion||'').toUpperCase().includes(s));
      return ch.valor === 'concluido' ? concl : !concl;
    });
  } else if (ch.tipo === 'medida') {
    lista = lista.filter(c => {
      const t = _norm(c.tipo_sancion);
      if (ch.valor === 'suspension') return t.indexOf('suspension') !== -1;
      if (ch.valor === 'memorandum') return t.indexOf('memorandum') !== -1 || t.indexOf('memorando') !== -1;
      if (ch.valor === 'llamada')    return t.indexOf('llamada') !== -1 || t.indexOf('atencion') !== -1;
      return true;
    });
  }
  // Botón "Ver todos": visible solo si hay búsqueda o filtro activo
  const btnVt = document.getElementById('cBtnVerTodos');
  if (btnVt) btnVt.style.display = (q || _casoFiltroChip.tipo) ? 'inline-block' : 'none';
  renderTablaCasos(lista);
}

async function cargarCasos() {
  _guardarFiltros('casos', ['cFiltroEmp','cFiltroMotivo','cFiltroSup']);
  const esAdmin = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  const empresa = document.getElementById('cFiltroEmp')?.value || '';
  const motivo  = document.getElementById('cFiltroMotivo')?.value || '';
  const sup     = (document.getElementById('cFiltroSup')?.value || '').toLowerCase().trim();
  if (CACHE.casos && CACHE.casos.length > 0) {
    const miNombre  = (USER.nombre || USER.usuario).toLowerCase().trim();
    const miUsuario = (USER.usuario || '').toLowerCase().trim();
    const miPrimerN = miNombre.split(' ')[0];
    casosData = CACHE.casos.filter(c =>
      (!empresa || c.empresa === empresa) &&
      (!motivo  || c.motivo === motivo) &&
      (!sup     || String(c.supervisor||'').toLowerCase().includes(sup)) &&
      (esAdmin  ||
        String(c.supervisor||'').toLowerCase().trim().includes(miPrimerN) ||
        String(c.registrado_por||'').toLowerCase().trim().includes(miPrimerN) ||
        String(c.usuario_registro||'').toLowerCase().trim() === miUsuario)
    );
    renderChipsCasos();
    aplicarFiltrosCasos();
    if(ROLES_ADMIN.includes(USER.rol)) {
      const sc = document.getElementById('statsCasos');
      if(sc) sc.style.display='block';
      setTimeout(() => actualizarStatsCasos(casosData), 0);
    }
    return;
  }
  const tb = document.getElementById('tbCasos');
  if(tb) tb.innerHTML = '<tr><td colspan="16" class="empty">⏳ Cargando...</td></tr>';
  try {
    const params = {action:'getCasos', empresa, motivo, nombre:USER.nombre||USER.usuario, usuario:USER.usuario, rol:USER.rol};
    if(sup) params.supervisor = sup;
    const d = await apiGet(params);
    if (!d.success) {
      if(tb) tb.innerHTML = '<tr><td colspan="16" class="empty">❌ '+( d.error||'Error al cargar casos')+'</td></tr>';
      return;
    }
    if(d.data && d.data.length > 0) console.log('[getCasos] campos:', Object.keys(d.data[0]));
    casosData = d.data || [];
    CACHE.casos = casosData;
    renderChipsCasos();
    aplicarFiltrosCasos();
    if(ROLES_ADMIN.includes(USER.rol)) {
      document.getElementById('statsCasos').style.display='block';
      setTimeout(() => actualizarStatsCasos(casosData), 0);
    }
  } catch(e) {
    const tb2 = document.getElementById('tbCasos');
    if(tb2) tb2.innerHTML='<tr><td colspan="16" class="empty">❌ Error de conexión</td></tr>';
    console.error('cargarCasos error:', e);
  }
}

// ⭐ Revalidación silenciosa: trae datos frescos del servidor SIN tocar la tabla
// visible. Al llegar, re-renderiza con los filtros activos. Si el caso recién
// guardado vuelve del servidor SIN los informes (lag del backend), conserva las
// URLs locales que acaban de subirse a Azure.
async function cargarCasosSilencioso() {
  try {
    const params = { action:'getCasos', empresa:'', motivo:'', nombre:USER.nombre||USER.usuario, usuario:USER.usuario, rol:USER.rol };
    const d = await apiGet(params);
    if (!d || !d.success || !Array.isArray(d.data)) return;
    let lista = d.data;
    const rg = window._casoRecienGuardado;
    if (rg && (Date.now() - rg.ts) < 120000) {
      lista = lista.map(c => {
        if (String(c.nro) !== rg.nro) return c;
        const m = { ...c };
        Object.keys(rg.urls).forEach(k => { if (rg.urls[k] && !m[k]) m[k] = rg.urls[k]; });
        if (rg.estado) Object.keys(rg.estado).forEach(k => { const v = rg.estado[k]; if (v !== undefined && v !== null && v !== '') m[k] = v; });
        return m;
      });
    }
    CACHE.casos = lista;
    guardarCacheLS();
    cargarCasos();   // re-render inmediato con caché fresco (sin "Cargando...")
  } catch(e) { console.warn('[casos] Revalidación silenciosa falló:', e); }
}

function _gravColor(g) {
  const m = {BAJO:'#16a34a',MEDIO:'#d97706',ALTO:'#ea580c',CRÍTICO:'#dc2626'};
  return m[String(g||'').toUpperCase()] || '#64748b';
}

function renderTablaCasos(data) {
  const tb = document.getElementById('tbCasos');
  if (!data || !data.length) { tb.innerHTML='<tr><td colspan="11" class="empty">No hay registros</td></tr>'; return; }
  const esAdmin = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  const miNombreC = (USER.nombre || USER.usuario).toLowerCase();
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  tb.innerHTML = data.map((c,i) => {
      const puedeEditar = esAdmin ||
        String(c.supervisor||'').toLowerCase().includes(miNombreC.split(' ')[0]) ||
        String(c.registrado_por||'').toLowerCase().includes(miNombreC.split(' ')[0]);
      // Estado: compatible con registros nuevos (estado_caso) y antiguos (estado)
      const estadoCaso = String(c.estado_caso || c.estado || '');
      const diasRestantes = c.fecha_limite
        ? (new Date(String(c.fecha_limite).split('T')[0]+'T00:00:00') >= hoy
           ? calcularDiasHabilesTranscurridos(hoy, new Date(String(c.fecha_limite).split('T')[0]+'T00:00:00'))
           : 0)
        : 0;
      // Semáforo: verde / amarillo / rojo
      const concluido = estadoCaso.startsWith('CONCLUIDO') || ['CERRADO','CONCLUIDO','RESUELTO','FINALIZADO'].some(s => String(c.estado_gestion||'').toUpperCase().includes(s)); const _venc = c.fecha_limite ? (new Date(String(c.fecha_limite).split('T')[0]+'T00:00:00') < hoy) : (estadoCaso.includes('VENCIDO') || estadoCaso.includes('CON_RETRASO')); const vencido = _venc && !concluido;
      const porVencer = !vencido && !concluido && !!c.fecha_limite && diasRestantes <= 1;
      const _obsRet  = concluido && estadoCaso === 'CONCLUIDO_CON_RETRASO';   /* _PLAZO_VIGENTE_V1: concluido fuera de plazo = OBSERVADO POR RETRASO */
      const estColor = (vencido || _obsRet) ? '#dc2626' : (porVencer ? '#d97706' : '#16a34a');
      const estBg    = (vencido || _obsRet) ? '#fee2e2' : (porVencer ? '#fef3c7' : '#dcfce7');
      // ⭐ Concluidos: % congelado de la hoja; en proceso: recálculo contra hoy (caso vivo)
      const _pctGuardado = Math.min(100, Math.max(0, Number(c.porcentaje_avance ?? c.porcentaje) || 0));
      const porcentaje = concluido
        ? (_pctGuardado > 0 ? _pctGuardado : ((estadoCaso.includes('RETRASO') || estadoCaso.includes('VENCIDO')) ? _pctGuardado : 100))
        : (c.fecha_limite ? calcularAvance(calcularRetraso(String(c.fecha_limite).split('T')[0], hoy)) : _pctGuardado);
      const estadoLabel = concluido ? (_obsRet ? 'OBSERVADO POR RETRASO' : 'CONCLUIDO') : (vencido ? 'VENCIDO' : (porVencer ? 'POR VENCER' : (c.fecha_limite ? 'EN PLAZO' : '-')));
      const urlInforme  = c.archivo_informe_url  || c.enlace_informe  || '';
      const urlDescargo = c.archivo_descargo_url || c.enlace_reporte  || '';
      if (urlInforme || urlDescargo) console.log('[renderTablaCasos] caso[' + i + ']', c.nombre, '| informe:', urlInforme || '(vacío)', '| descargo:', urlDescargo || '(vacío)');
      return `
      <tr>
        <td>${i+1}</td>
        <td>${fmtF(c.fecha_reporte)}</td>
        <td><span class="tag tag-${c.empresa==='RAPEL'?'az':'ro'}">${c.empresa}</span></td>
        <td style="font-size:11px">${escH(c.nombre)}</td>
        <td style="font-size:11px">${escH(c.motivo)}</td>
        <td style="font-size:11px">${c.supervisor}</td>
        <td><span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:10px;background:${estBg};color:${estColor};white-space:nowrap">${estadoLabel}</span></td>
        <td style="font-weight:700;color:${estColor}">${porcentaje}%</td>
        <td style="font-size:11px;font-weight:600">${(String(c.estado_gestion||'').toUpperCase()==='PENDIENTE'?'EN PROCESO':(c.estado_gestion||'-'))}</td>
        <td><span style="font-size:10px;font-weight:700;color:#fff;background:${_gravColor(c.gravedad)};padding:2px 7px;border-radius:10px">${c.gravedad||'—'}</span></td>
        <td style="display:flex;gap:4px;flex-wrap:wrap">
          <button class="btn-a" style="font-size:10px" onclick="verDetalleCaso(${i})">👁️ Ver</button>
          ${puedeEditar ? `<button style="font-size:10px;padding:4px 8px;background:#d97706;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer" onclick="editarCaso(${i})">✏️ Editar</button>` : ''}${puedeEditar && !(String(c.estado_caso||c.estado||'').toUpperCase().startsWith('CONCLUIDO') || ['CERRADO','CONCLUIDO','RESUELTO','FINALIZADO'].some(s => String(c.estado_gestion||'').toUpperCase().includes(s))) ? `<button style="font-size:10px;padding:4px 8px;background:#16a34a;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;margin-left:4px" onclick="concluirCasoDirecto(${i})">✅ Concluir</button>` : ''}
          ${urlInforme  ? `<button class="btn-n" style="font-size:10px;padding:4px 8px" onclick="abrirUrlCaso(${i},'informe')">📄 Informe</button>`  : `<button class="btn-n" disabled style="font-size:10px;padding:4px 8px;opacity:.4;cursor:not-allowed" title="Sin informe">📄 Informe</button>`}
          ${urlDescargo ? `<button class="btn-s" style="font-size:10px;padding:4px 8px" onclick="abrirUrlCaso(${i},'descargo')">📋 Descargo</button>` : `<button class="btn-s" disabled style="font-size:10px;padding:4px 8px;opacity:.4;cursor:not-allowed" title="Sin descargo">📋 Descargo</button>`}
        </td>
      </tr>
    `;}).join('');
}

// ── Subida de archivos vía backend Apps Script → Azure Blob Storage ──

function _fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload  = e => resolve(e.target.result); // "data:tipo;base64,XXX"
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

// carpeta: 'casos-rl' | 'visitas-campo' | 'documentos'
// meta: { usuario, empresa, casoId, visitaId, modulo }
async function _subirViaBackend(file, carpeta, meta) {
  if (!file) return null;
  meta = meta || {};
  const modulo = meta.modulo || carpeta.split('-')[0];
  console.log('[subirViaBackend] subiendo', file.name, '→ carpeta:', carpeta);
  try {
    const base64 = await _fileToBase64(file);
    const r = await apiPost({
      action:   'subirArchivoAzure',
      base64,
      nombre:   file.name,
      mimeType: file.type || 'application/octet-stream',
      carpeta,
      modulo,
      usuario:  meta.usuario  || USER.usuario || '',
      empresa:  meta.empresa  || USER.empresa  || '',
      casoId:   meta.casoId   || '',
      visitaId: meta.visitaId || ''
    });
    if (!r.success) { console.error('[subirViaBackend] error:', r.error); return null; }
    console.log('[subirViaBackend] OK:', r.url);
    return { url: r.url, nombre: r.nombre || file.name, contenedor: r.contenedor || carpeta, modulo, tipo: file.type, tamaño: file.size, fecha: new Date().toISOString(), usuario: meta.usuario || USER.usuario || '', empresa: meta.empresa || USER.empresa || '' };
  } catch(e) { console.error('[subirViaBackend] excepción:', e); return null; }
}

// Registra en hoja Archivos_Azure (sin resubir — solo log)
async function registrarArchivoEnSheets(datosArchivo, datosFormulario) {
  if (!datosArchivo) return { success: false };
  try {
    return await apiPost({
      action:        'registrarArchivoAzure',
      urlArchivo:    datosArchivo.url,
      nombreArchivo: datosArchivo.nombre,
      tipoArchivo:   datosArchivo.tipo,
      tamanoArchivo: datosArchivo.tamaño,
      contenedor:    datosArchivo.contenedor,
      modulo:        datosArchivo.modulo,
      fechaSubida:   datosArchivo.fecha,
      ...(datosFormulario || {})
    });
  } catch(e) { console.error('[registrarArchivoEnSheets]', e); return { success: false }; }
}

// Convierte URL de Google Drive /file/d/ID/view → descarga directa /uc?export=download&id=ID
// URLs de Azure Blob Storage se devuelven sin cambios
function _resolverUrlDoc(url) {
  if (!url) return '';
  const m = String(url).match(/\/file\/d\/([^\/\?]+)/);
  if (m) return 'https://drive.google.com/uc?export=download&id=' + m[1];
  return String(url);
}

function abrirUrlCaso(idx, tipo) {
  const c = casosData[idx];
  console.log('[abrirUrlCaso] idx:', idx, '| tipo:', tipo, '| caso:', c ? c.nombre : 'NO ENCONTRADO');
  if (!c) { console.error('[abrirUrlCaso] casosData[' + idx + '] es undefined. casosData.length:', casosData.length); return; }
  console.log('[abrirUrlCaso] enlace_informe:', c.enlace_informe, '| archivo_informe_url:', c.archivo_informe_url, '| enlace_reporte:', c.enlace_reporte, '| archivo_descargo_url:', c.archivo_descargo_url);
  const rawUrl = String(tipo === 'informe'
    ? (c.archivo_informe_url || c.enlace_informe  || '')
    : (c.archivo_descargo_url || c.enlace_reporte || '')).trim();
  const url = _resolverUrlDoc(rawUrl);
  console.log('[abrirUrlCaso] URL raw:', rawUrl || '(vacío)', '| URL resuelta:', url || '(vacío)');
  if (url && url !== 'undefined' && url !== 'null') {
    window.open(url, '_blank');
  } else {
    mostrarToast('⚠️ No hay URL disponible para este documento', 'error');
  }
}

function actualizarStatsCasos(data) {
  document.getElementById('cTotalReg').textContent  = data.length;
  document.getElementById('cEnPlazo').textContent   = data.filter(c => {
    const e = String(c.estado_caso || c.estado || '');
    return e.includes('DENTRO_PLAZO') || e === 'EN PLAZO';
  }).length;
  document.getElementById('cRetrasado').textContent = data.filter(c => {
    const e = String(c.estado_caso || c.estado || '');
    return e.includes('VENCIDO') || e.includes('CON_RETRASO') || e === 'RETRASADO';
  }).length;
  const hoy = new Date();
  const inicio = new Date(hoy); inicio.setDate(hoy.getDate() - 7);
  document.getElementById('cEstaSemana').textContent = data.filter(c => {
    if (!c.fecha_reporte) return false;
    const f = new Date(c.fecha_reporte); return f >= inicio && f <= hoy;
  }).length;
}

function verDetalleCaso(idx) {
  const c = casosData[idx];
  if (!c) return;
  const estadoCaso = String(c.estado_caso || c.estado || '');
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const diasRestantes = c.fecha_limite
    ? (new Date(String(c.fecha_limite).split('T')[0]+'T00:00:00') >= hoy
       ? calcularDiasHabilesTranscurridos(hoy, new Date(String(c.fecha_limite).split('T')[0]+'T00:00:00'))
       : 0)
    : 0;
  const estColor   = _estadoPlazoColor(estadoCaso, diasRestantes);
  const porcentaje = c.porcentaje_avance !== undefined ? c.porcentaje_avance : (c.porcentaje || 0);
  const urlInforme  = c.archivo_informe_url  || c.enlace_informe  || '';
  const urlDescargo = c.archivo_descargo_url || c.enlace_reporte  || '';
  console.log('[verDetalleCaso] idx:', idx, '| nombre:', c.nombre, '| enlace_informe:', c.enlace_informe, '| archivo_informe_url:', c.archivo_informe_url, '| enlace_reporte:', c.enlace_reporte, '| urlInforme resuelto:', urlInforme || '(vacío)', '| urlDescargo resuelto:', urlDescargo || '(vacío)');
  document.getElementById('mDetalleCasoBody').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">
      <div><span style="font-size:10px;color:#64748b;display:block">DNI</span><b>${c.dni||'—'}</b></div>
      <div><span style="font-size:10px;color:#64748b;display:block">Empresa</span><b>${c.empresa||'—'}</b></div>
      <div style="grid-column:1/-1"><span style="font-size:10px;color:#64748b;display:block">Trabajador</span><b>${c.nombre||'—'}</b></div>
      <div><span style="font-size:10px;color:#64748b;display:block">Cargo</span>${c.cargo||'—'}</div>
      <div><span style="font-size:10px;color:#64748b;display:block">Sector</span>${c.sector||'—'}</div>
    </div>
    <div style="border-top:1px solid #e2e8f0;padding-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">
      <div style="grid-column:1/-1"><span style="font-size:10px;color:#64748b;display:block">Motivo</span><b>${c.motivo||'—'}${c.motivo_extra?' — '+c.motivo_extra:''}</b></div>
      <div><span style="font-size:10px;color:#64748b;display:block">Supervisor</span>${c.supervisor||'—'}</div>
      <div><span style="font-size:10px;color:#64748b;display:block">Temporada</span>${c.temporada||'—'}</div>
      <div><span style="font-size:10px;color:#64748b;display:block">Fecha Reporte</span>${fmtF(c.fecha_reporte)}</div>
      <div><span style="font-size:10px;color:#64748b;display:block">Fecha Límite</span>${fmtF(c.fecha_limite)}</div>
      <div><span style="font-size:10px;color:#64748b;display:block">Estado</span><b style="color:${estColor}">${estadoCaso.replace(/_/g,' ')||'—'}</b></div>
      <div><span style="font-size:10px;color:#64748b;display:block">% Avance</span><b style="color:${estColor}">${porcentaje}%</b></div>
      <div><span style="font-size:10px;color:#64748b;display:block">Estado Gestión</span><b>${c.estado_gestion||'—'}</b></div>
      <div><span style="font-size:10px;color:#64748b;display:block">Gravedad</span><span style="font-size:11px;font-weight:700;color:#fff;background:${_gravColor(c.gravedad)};padding:2px 8px;border-radius:10px">${c.gravedad||'—'}</span></div>
      ${c.dias_restantes!==undefined&&c.dias_restantes!==''?`<div><span style="font-size:10px;color:#64748b;display:block">Días restantes</span><b>${c.dias_restantes}</b></div>`:''}
      ${c.dias_habiles_transcurridos?`<div><span style="font-size:10px;color:#dc2626;display:block">Días retraso</span><b style="color:#dc2626">${c.dias_habiles_transcurridos}</b></div>`:''}
      ${c.carpeta_drive?`<div style="grid-column:1/-1"><span style="font-size:10px;color:#64748b;display:block">Carpeta Drive</span><code style="font-size:10px">${c.carpeta_drive}</code></div>`:''}
      ${c.motivo_retraso?`<div style="grid-column:1/-1"><span style="font-size:10px;color:#dc2626;display:block">Motivo Retraso</span>${c.motivo_retraso}</div>`:''}
    </div>
    <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-bottom:14px">
      <span style="font-size:10px;color:#64748b;display:block;margin-bottom:4px">Descripción del caso</span>
      <div style="background:#f8fafc;border-radius:7px;padding:10px;font-size:12px;line-height:1.6">${c.redaccion||'—'}</div>
    </div>
    <div style="border-top:1px solid #e2e8f0;padding-top:12px">
      <div style="font-size:11px;font-weight:700;color:#0b1e45;margin-bottom:8px">📎 Documentos Adjuntos</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${urlInforme
          ? `<button class="btn-n" style="font-size:12px" onclick="abrirUrlCaso(${idx},'informe')">📄 Ver Informe</button>`
          : `<span style="font-size:12px;color:#94a3b8;padding:6px 10px;border:1px dashed #cbd5e1;border-radius:6px">📄 Sin informe</span>`}
        ${urlDescargo
          ? `<button class="btn-s" style="font-size:12px" onclick="abrirUrlCaso(${idx},'descargo')">📋 Ver Descargo</button>`
          : `<span style="font-size:12px;color:#94a3b8;padding:6px 10px;border:1px dashed #cbd5e1;border-radius:6px">📋 Sin descargo</span>`}
      </div>
    </div>`;
  abrir('mDetalleCaso');
}

function exportarCasosExcel() {
  if (!casosData.length) { mostrarToast('❌ No hay datos para exportar', 'error'); return; }
  const headers = ['N°','Fecha Reporte','Empresa','DNI','Trabajador','Cargo','Sector',
                   'Supervisor','Motivo','Fecha Límite','Temporada',
                   'Estado Caso','% Avance','Estado Gestión','Gravedad',
                   'Días Retraso','Días Restantes','Motivo Retraso',
                   'Fecha Conclusión','Carpeta Drive','Registrado Por'];
  const rows = casosData.map((c,i) => [
    i+1, c.fecha_reporte, c.empresa, c.dni, c.nombre, c.cargo, c.sector,
    c.supervisor, c.motivo + (c.motivo_extra ? ' - '+c.motivo_extra : ''),
    c.fecha_limite, c.temporada,
    (c.estado_caso||c.estado||'').replace(/_/g,' '),
    (c.porcentaje_avance||c.porcentaje||'')+'%',
    c.estado_gestion, c.gravedad,
    c.dias_habiles_transcurridos||0, c.dias_restantes||0,
    c.motivo_retraso||'', c.fecha_conclusion||'',
    c.carpeta_drive||'', c.registrado_por||''
  ]);
  let csv = [headers, ...rows].map(r => r.map(v => '"'+(v||'').toString().replace(/"/g,'""')+'"').join(',')).join('\n');
  const blob = new Blob(['\uFEFF'+csv], {type:'text/csv;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'Casos_RL_' + new Date().toISOString().split('T')[0] + '.csv';
  a.click();
}

function previewFotosCaso(input) {
  const files = Array.from(input.files);
  if(files.length + casosFotos.length > 6) {
    mostrarToast('❌ Máximo 6 imágenes permitidas.', 'error');
    input.value='';
    return;
  }
  const prev = document.getElementById('cFotosPreview');
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = e => {
      casosFotos.push({ name: file.name, data: e.target.result });
      const div = document.createElement('div');
      div.style.cssText='position:relative;display:inline-block';
      div.innerHTML = `
        <img src="${e.target.result}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;border:2px solid #e2e8f0">
        <button onclick="quitarFotoCaso(this.parentNode)"
          style="position:absolute;top:-6px;right:-6px;background:#dc2626;color:#fff;border:none;
                 border-radius:50%;width:18px;height:18px;font-size:10px;cursor:pointer;line-height:18px">✕</button>`;
      prev.appendChild(div);
      document.getElementById('cFotosCount').textContent = casosFotos.length + ' imagen(es) seleccionada(s)';
    };
    reader.readAsDataURL(file);
  });
}

function quitarFotoCaso(div) {
  const prev = document.getElementById('cFotosPreview');
  const idx = Array.from(prev.children).indexOf(div);
  if (idx === -1) return;
  casosFotos.splice(idx, 1);
  div.remove();
  document.getElementById('cFotosCount').textContent = casosFotos.length + ' imagen(es) seleccionada(s)';
}

// STATS
// ══════════════════ CACHE PERSISTENTE (localStorage) ══════════════════
/* _SEDE_CACHE_V1 (25-nov-2026): la copia local guarda las atenciones de hoy. Con una sede elegida (selector de sede) se usa una
   clave aparte por sede: antes, al pasar de Piura/Ambas a Olmos, la pantalla pintaba la copia guardada (atenciones de Piura)
   y no la sede elegida (caso real del 25-nov). Sin sede elegida la clave es la de siempre. */
function _lsCacheKey() { var _v = ''; try { _v = (window.RLSedeVista && window.RLSedeVista.get()) || ''; } catch (e) {} return 'rl_cache_' + USER.usuario + (_v ? '__' + _v : ''); }

function guardarCacheLS() {
  try {
    // Excluir atenciones e historial del localStorage: son grandes y se cargan lazy
    const {atenciones: _a, historialAtenciones: _h, ...datosReducidos} = CACHE;
    const _hoyLS = (typeof hoy === 'function') ? hoy() : ''; const _atHoy = Array.isArray(_a) ? _a.filter(a => a.fecha_atencion === _hoyLS).slice(0, 2000) : []; const payload = JSON.stringify({data: datosReducidos, atHoy: _atHoy, ts: CACHE_TS});
    localStorage.setItem(_lsCacheKey(), payload);
  } catch(e) {
    // Cuota excedida: liberar la clave propia y reintentar
    try {
      localStorage.removeItem(_lsCacheKey());
      const {atenciones: _a, historialAtenciones: _h, ...datosReducidos} = CACHE;
      localStorage.setItem(_lsCacheKey(), JSON.stringify({data: datosReducidos, ts: CACHE_TS}));
    } catch(e2) {
      mostrarToast('⚠️ Almacenamiento local lleno. Los datos no se guardarán localmente hasta reiniciar sesión.', 'error');
      console.warn('localStorage lleno:', e2);
    }
  }
}

function cargarCacheLS() {
  try {
    const raw = localStorage.getItem(_lsCacheKey());
    if(!raw) return false;
    const stored = JSON.parse(raw);
    if(!stored || !stored.data) return false;
    /* _HOY_STALE_V1: cache guardada OTRO dia -> no mostrar sus cifras de "hoy" (eran de ese dia) */
    const _diaCache = stored.ts ? new Date(Number(stored.ts) - 5 * 3600e3).toISOString().slice(0, 10) : '';
    const _cacheOtroDia = !_diaCache || _diaCache !== hoy();
    CACHE    = stored.data; if (!_cacheOtroDia && Array.isArray(stored.atHoy) && stored.atHoy.length) CACHE.atenciones = stored.atHoy;
    if (_cacheOtroDia && CACHE.stats && typeof CACHE.stats === 'object') {
      if ('hoy' in CACHE.stats) CACHE.stats.hoy = 0;
      if (_diaCache.slice(0, 7) !== hoy().slice(0, 7) && 'mes' in CACHE.stats) CACHE.stats.mes = 0;
    }
    CACHE_TS = stored.ts;
    return true;
  } catch(e) { return false; }
}
// ══════════════════ PRELOAD - CARGA INICIAL ══════════════════
// Usa getPreload (misma acción que refrescarEnBackground) para una sola llamada.
// Para admins: getPreload devuelve atenciones:[] y stats calculadas (evita cargar miles de registros).
// Para supervisores: getPreload devuelve atenciones completas.
async function preloadData() {
  const _tPL0=performance.now();
  console.time('[preload] TOTAL');
  const ind = document.getElementById('preloadIndicator');
  if(ind) ind.style.display='block';
  const esAdmin = ROLES_VER_TODO.includes(USER.rol);
  const empresa = esAdmin ? '' : (USER.empresa || '');

  /* _PRELOAD_LIVIANO_V1 (25-set-2026): el supervisor trae sus atenciones de Azure
     (en paralelo) y la hoja ya no las lee en el login, que era lo mas lento. */
  const _atAzPre = String(USER.rol || '') === 'supervisor' && typeof window._azAtencionesSup === 'function';
  const _promAtAz = _atAzPre ? window._azAtencionesSup(30).catch(function () { return null; }) : null;
  try {
    console.time('[preload] getPreload-API');
    const _cvAzPre = typeof window._cvCompletar === 'function';   /* _CV_AZURE_V1 */
    const d = await apiGet(Object.assign({action:'getPreloadOptimizado', usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol:USER.rol, empresa}, _atAzPre ? {atAzure:'1'} : {}, _cvAzPre ? {cvAzure:'1'} : {}));
    if (_cvAzPre && d && d.success && d.data) await window._cvCompletar(d.data, {usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol:USER.rol, empresa});
    console.timeEnd('[preload] getPreload-API');
    console.log('[preload] API: '+Math.round(performance.now()-_tPL0)+'ms | fromCache:'+(d.data&&d.data.fromCache||false)+' | atenciones:'+(d.data&&d.data.atenciones&&d.data.atenciones.length||0)+' | fuente_stats:'+(d.data&&d.data.fuente_atenciones||'?')+' | stats_ms:'+(d.data&&d.data.tiempo_atenciones_ms||0));
    if (d.success && d.data) {
      const data = d.data;
      CACHE.stats      = data.stats      || {};
      CACHE.visitas    = data.visitas    || [];
      CACHE.casos      = data.casos      || [];
      CACHE.fusiones   = data.fusiones   || [];
      // Admins: atenciones vacías (lazy al abrir módulo); supervisores: cargadas aquí
      CACHE.atenciones = data.atenciones || [];
      if (_atAzPre) {   /* _PRELOAD_LIVIANO_V1 */
        let _atAz = await _promAtAz;
        if (!_atAz) {
          try {
            const _g = await apiGet({action:'getAtencionesOptimizado', usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol:USER.rol, empresa});
            if (_g && _g.success && Array.isArray(_g.data)) _atAz = _g.data;
          } catch (_eG) {}
        }
        if (_atAz) CACHE.atenciones = _atAz;
        console.log('[preload] atenciones del supervisor:', (CACHE.atenciones || []).length, _atAz ? '' : '(sin datos)');
      }
      if (data.solicitudes) CACHE.solicitudes  = data.solicitudes;
      if (data.usuarios)    CACHE.usuarios     = data.usuarios;
      if (data.supervisores) CACHE.supervisores = data.supervisores;

      // FIX BIENESTAR/SUPERVISOR: sobrescribir CACHE.stats con datos filtrados de Azure
      if (!esAdmin && (USER.nombre || USER.usuario)) {
        try {
          const _sup = encodeURIComponent(USER.nombre || USER.usuario);
          const _r = await fetch(AZURE_FN_BASE + '/atenciones/stats?supervisor=' + _sup);
          if (_r.ok) {
            const _j = await _r.json();
            if (_j.success && _j.resumen_global) {
              const _rg = _j.resumen_global;
              CACHE.stats = {
                hoy: _rg.hoy || 0,
                mes: _rg.este_mes || 0,
                anio: _rg.este_anio || 0,
                enProceso: _rg.en_proceso || 0,
                finalizados: _rg.finalizados || 0,
                total: _rg.total || 0
              };
              console.log('[preload-fix] stats filtradas por supervisor:', CACHE.stats);
            }
          }
        } catch(_eFix) {
          console.warn('[preload-fix] No se pudo filtrar stats por supervisor:', _eFix);
        }
      }

      // Inicializar variables locales usadas por otros módulos
      atTodas       = CACHE.atenciones.filter(a => a.fecha_atencion === hoy());
      casosData     = CACHE.casos;
      _fusionesData = CACHE.fusiones;
      if (casosData.length) verificarCasosPorVencer();
    } else {
      console.error('[preload] getPreload falló:', d.error);
    }
  } catch(e) {
    console.error('[preload] Error de red:', e);
  }

  // Safety: si getPreload falló y CACHE.stats quedó undefined,
  // asignar objeto vacío para que cargarStats() no caiga al fallback de getAtenciones.
  if (!CACHE.stats) CACHE.stats = {};

  CACHE_TS = Date.now();
  CACHE._loaded = true;
  cargarStats();
  guardarCacheLS();
  if(ind) ind.style.display='none';

  const _aniosData = [...new Set((CACHE.atenciones||[]).map(a=>String(a.fecha_atencion||'').substring(0,4)).filter(y=>y.length===4))].sort();
  console.timeEnd('[preload] TOTAL');
  console.log('[preload] TOTAL: '+Math.round(performance.now()-_tPL0)+'ms | rol:'+USER.rol+' | empresa:'+(esAdmin?'TODAS':(USER.empresa||'—'))+' | atenciones:'+(CACHE.atenciones||[]).length+' | visitas:'+(CACHE.visitas||[]).length+' | casos:'+(CACHE.casos||[]).length+' | años:'+(_aniosData.join(',')||'(sin datos)'));
  try { window._rlPreloadMs = Math.round(performance.now()); window.dispatchEvent(new CustomEvent('rl-preload-listo', { detail: { ms: window._rlPreloadMs } })); } catch (eTI) {}   /* _TIEMPO_INGRESO_V1 */

  // Construir índice local de trabajadores para búsquedas instantáneas
  console.time('[preload] _construirIndiceTrabs');
  _construirIndiceTrabs();
  console.timeEnd('[preload] _construirIndiceTrabs');

  if(esAdmin && !CACHE.estadisticasAdmin) {
    setTimeout(() => cargarEstadisticasAdmin(), 500);
  }
}

// Invalida el cache de un módulo (llamar después de guardar/editar)
function invalidarCache(modulo) {
  if (modulo === 'atenciones') { delete CACHE.atenciones; delete CACHE.stats; delete CACHE.estadisticasAdmin; }
  if (modulo === 'visitas')    { delete CACHE.visitas;    delete CACHE.estadisticasAdmin; }
  if (modulo === 'casos')      { delete CACHE.casos;      delete CACHE.estadisticasAdmin; }
  if (modulo === 'fusiones')   { delete CACHE.fusiones;   delete CACHE.estadisticasAdmin; }
  if (modulo === 'solicitudes'){ delete CACHE.solicitudes; }
  if (modulo === 'todos')      { CACHE = {}; }
}

// Recarga completa en segundo plano (sin bloquear UI)
async function forzarActualizacionDash() {
  const btn = document.getElementById('btnActualizarDash');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Actualizando...'; }
  CACHE_TS = 0;
  CACHE.atenciones = null;
  CACHE.stats = null;
  try {
    await refrescarEnBackground();
    cargarStats();
    if (typeof cargarAtenciones === 'function') cargarAtenciones();
    mostrarToast('✅ Datos actualizados correctamente');
  } catch(e) {
    mostrarToast('❌ Error al actualizar: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔄 Actualizar'; }
  }
}

async function refrescarEnBackground() {
  const rol     = USER.rol;
  const empresa = (ROLES_ADMIN.includes(rol) || ROLES_ADMIN2.includes(rol)) ? '' : (USER.empresa || '');
  try {
    const _atAzBg = String(rol || '') === 'supervisor' && typeof window._azAtencionesSup === 'function';   /* _PRELOAD_LIVIANO_V1 */
    const _cvAzBg = typeof window._cvCompletar === 'function';   /* _CV_AZURE_V1 */
    const d = await apiGet(Object.assign({ action:'getPreloadOptimizado', usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol, empresa }, _atAzBg ? {atAzure:'1'} : {}, _cvAzBg ? {cvAzure:'1'} : {}));
    if (_cvAzBg && d && d.success && d.data) await window._cvCompletar(d.data, {usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol, empresa});
    if (d.success) {
      // Preservar registros guardados en memoria que aún no llegaron al servidor
      const _prevAts = Array.isArray(CACHE.atenciones) ? [...CACHE.atenciones] : [];
      CACHE = d.data;
      CACHE_TS = Date.now();
      CACHE._loaded = true;
      if (_prevAts.length > 0) {
        if (Array.isArray(CACHE.atenciones)) {
          // Supervisor: re-insertar los que no devolvió el API (race condition con Sheets)
          const _nrosApi = new Set(CACHE.atenciones.map(a => String(a.nro)));
          const _pendientes = _prevAts.filter(a => a.nro && !_nrosApi.has(String(a.nro)));
          if (_pendientes.length) {
            console.log('[refrescar] Re-insertando', _pendientes.length, 'registro(s) nuevo(s) aún no confirmados por servidor');
            CACHE.atenciones = [...CACHE.atenciones, ..._pendientes];
          }
        } else {
          // Admin: getPreload devuelve atenciones vacío — conservar los que teníamos en memoria
          CACHE.atenciones = _prevAts;
        }
      }
      guardarCacheLS();
      // Actualizar índice de trabajadores con datos frescos
      _construirIndiceTrabs();
      // Señalizar si Firebase tiene datos frescos para que el .then() no llame cargarStats
      const _fbFresco = window._fbEstadisticas && window._fbEstadisticas.resumen_global &&
        (Date.now() - (window._fbEstadisticas.resumen_global.ultima_actualizacion || 0)) < 15 * 60 * 1000;
      if (_fbFresco) console.log('[refrescarEnBackground] Firebase fresco — se omitirá cargarStats tras refresh');
      return _fbFresco;
    }
  } catch(e){ console.error('refrescarEnBackground:', e); }
}

// ── Animación count-up 0→valor en 800ms con ease-out cúbico ──
function countUp(id, target, duration) {
  duration = duration || 800;
  const el = document.getElementById(id);
  if (!el) return;
  const startVal = parseInt(el.textContent) || 0;
  const start = performance.now();
  function step(now) {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(startVal + (target - startVal) * eased);
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── Computa porMes desde raw atenciones (o usa CACHE.stats.porMes si existe) ──
function _getPorMes() {
  // Admins: ignorar CACHE.stats.porMes (solo 6 meses) y calcular desde raw para comparativa multianual
  const _isAdminPM = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol) ||
                     ['coordinador','Coordinador','jefa_rl','Jefa_rl'].includes(USER.rol);
  if (!_isAdminPM && CACHE.stats && CACHE.stats.porMes) return CACHE.stats.porMes;
  const porMes = {};
  const toFS = fa => String(fa||'').substring(0, 10).replace(/T.*/, '');
  _atMiArea(CACHE.historialAtenciones || CACHE.atenciones || []).forEach(   /* _AT_AMBAS_BS_V1 */a => {
    const m = toFS(a.fecha_atencion).slice(0, 7);
    if (m) porMes[m] = (porMes[m] || 0) + 1;
  });
  return porMes;
}

// ── Indicadores: flechas ↑↓ y barras de progreso en las 4 tarjetas ──
function actualizarIndicadoresDash(stats) {
  const porMes = _getPorMes();
  const h = hoy(); // "2026-04-10"
  const mesActual = h.slice(0, 7); // "2026-04"
  const anioN = parseInt(mesActual.slice(0, 4));
  const mesN  = parseInt(mesActual.slice(5, 7));

  // Mes anterior
  const dAnt  = new Date(anioN, mesN - 2, 1);
  const mesAnt = dAnt.getFullYear() + '-' + String(dAnt.getMonth() + 1).padStart(2, '0');
  const valMesAct = porMes[mesActual] || 0;
  const valMesAnt = porMes[mesAnt]    || 0;

  // Promedio últimos 3 meses completos
  let sum3 = 0;
  for (let i = 1; i <= 3; i++) {
    const d = new Date(anioN, mesN - 1 - i, 1);
    sum3 += porMes[d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')] || 0;
  }
  const avg3 = sum3 / 3 || 1;

  function setArr(id, cur, prev) {
    const el = document.getElementById(id);
    if (!el) return;
    if (cur > prev) { el.textContent = '↑'; el.style.color = '#16a34a'; }
    else if (cur < prev) { el.textContent = '↓'; el.style.color = '#dc2626'; }
    else { el.textContent = ''; }
  }
  function setProg(id, pct) {
    const el = document.getElementById(id);
    if (el) setTimeout(() => { el.style.width = Math.min(pct, 100) + '%'; }, 120);
  }

  // HOY — comparar vs promedio diario del mes anterior
  const diasMesAnt = new Date(anioN, mesN - 1, 0).getDate();
  const avgDiario  = valMesAnt / diasMesAnt || 0;
  setArr('sH-arr', stats.hoy, avgDiario);
  setProg('sH-prog', avgDiario > 0 ? (stats.hoy / avgDiario) * 100 : 0);

  // ESTE MES — comparar vs mes anterior
  setArr('sM-arr', valMesAct, valMesAnt);
  setProg('sM-prog', (valMesAct / avg3) * 100);

  // TOTAL AÑO — comparar vs año anterior
  const anioActStr = String(anioN);
  const anioAntStr = String(anioN - 1);
  const sumAct = Object.entries(porMes).filter(([k]) => k.startsWith(anioActStr)).reduce((s,[,v]) => s + v, 0);
  const sumAnt = Object.entries(porMes).filter(([k]) => k.startsWith(anioAntStr)).reduce((s,[,v]) => s + v, 0);
  if (sumAnt > 0) { setArr('sA-arr', sumAct, sumAnt); setProg('sA-prog', (sumAct / sumAnt) * 100); }

  // PENDIENTES — % de pendientes sobre total del mes (barra de riesgo, sin flecha)
  const pctP = stats.mes > 0 ? (stats.enProceso / stats.mes) * 100 : 0;
  setProg('sP-prog', pctP);
  const progP = document.getElementById('sP-prog');
  if (progP) setTimeout(() => { progP.style.background = pctP > 30 ? '#dc2626' : '#f97316'; }, 120);
}

// ── Comparativa mes actual vs anterior ──
function actualizarComparativaDash(stats) {
  const wrap = document.getElementById('dashComparativa');
  if (!wrap) return;
  const porMes = _getPorMes();
  const h = hoy();
  const [anioN, mesN] = h.slice(0,7).split('-').map(Number);
  const dAnt   = new Date(anioN, mesN - 2, 1);
  const mesAct = h.slice(0, 7);
  const mesAnt = dAnt.getFullYear() + '-' + String(dAnt.getMonth() + 1).padStart(2, '0');
  const vAct   = porMes[mesAct] || 0;
  const vAnt   = porMes[mesAnt] || 0;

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
      <div style="font-size:22px;font-weight:900;color:${col};line-height:1.1;margin-top:4px">${up?'▲':'▼'} ${Math.abs(pct)}%</div>
      <div style="font-size:10px;color:var(--gr);margin-top:2px">${anterior} → ${actual}</div>`;
  }

  // HOY vs promedio diario del mes anterior
  const diasAnt = new Date(anioN, mesN - 1, 0).getDate();
  const promAnt = vAnt / diasAnt;
  const hoyN    = stats.hoy || 0;
  const elH = document.getElementById('dcH');
  if (elH) {
    if (promAnt > 0) {
      const pct = Math.round(((hoyN - promAnt) / promAnt) * 100);
      const up  = pct >= 0;
      elH.innerHTML = `<div style="font-size:9px;color:#94a3b8;font-weight:700;letter-spacing:.5px;text-transform:uppercase">HOY vs prom. diario ant.</div>
        <div style="font-size:22px;font-weight:900;color:${up?'#16a34a':'#dc2626'};line-height:1.1;margin-top:4px">${up?'▲':'▼'} ${Math.abs(pct)}%</div>
        <div style="font-size:10px;color:var(--gr);margin-top:2px">prom: ${promAnt.toFixed(1)}/día</div>`;
    } else {
      elH.innerHTML = `<div style="font-size:9px;color:#94a3b8;font-weight:700;letter-spacing:.5px;text-transform:uppercase">HOY vs prom. diario ant.</div><div style="font-size:12px;color:#94a3b8;margin-top:6px">Sin datos anteriores</div>`;
    }
  }

  // MES vs mes anterior
  _ind('dcM', 'MES vs mes anterior', vAct, vAnt || null);

  // AÑO vs año anterior
  const anioActStr = String(anioN), anioAntStr = String(anioN - 1);
  const sumAct2 = Object.entries(porMes).filter(([k]) => k.startsWith(anioActStr)).reduce((s,[,v])=>s+v,0);
  const sumAnt2 = Object.entries(porMes).filter(([k]) => k.startsWith(anioAntStr)).reduce((s,[,v])=>s+v,0);
  _ind('dcA', `AÑO ${anioN} vs ${anioN-1}`, sumAct2, sumAnt2 || null);

  // PENDIENTES — ratio sobre total del mes
  const dpEl = document.getElementById('dcP');
  if (dpEl) {
    const total = stats.mes || 1;
    const pct   = Math.round(((stats.enProceso||0) / total) * 100);
    const col   = pct > 30 ? '#dc2626' : pct > 15 ? '#f97316' : '#16a34a';
    dpEl.innerHTML = `<div style="font-size:9px;color:#94a3b8;font-weight:700;letter-spacing:.5px;text-transform:uppercase">EN PROCESO / MES ACTUAL</div>
      <div style="font-size:22px;font-weight:900;color:${col};line-height:1.1;margin-top:4px">${pct}%</div>
      <div style="font-size:10px;color:var(--gr);margin-top:2px">${stats.enProceso||0} de ${stats.mes||0} atenciones</div>`;
  }

  wrap.style.display = 'grid';
}

// ── Aplica las stats al DOM — SIEMPRE prioriza Firebase si tiene datos ──
function _aplicarStats(s) {
  // Para supervisores: usar SIEMPRE los datos filtrados (s), nunca Firebase global
  const _esSupervisor = !ROLES_VER_TODO.includes(USER.rol) && (USER.rol || '').toLowerCase() === 'supervisor';
  // SIEMPRE usar Firebase si tiene datos válidos — excepto para supervisores (Firebase tiene datos globales)
  if (!_esSupervisor && window._fbEstadisticas && window._fbEstadisticas.resumen_global &&
      window._fbEstadisticas.resumen_global.total > 0) {
    console.log('[_aplicarStats] Firebase válido (total=' + window._fbEstadisticas.resumen_global.total + ') — usando Firebase, ignorando API');
    _fbAplicarEstadisticasFirebase(window._fbEstadisticas);
    return;
  }
  if (_esSupervisor) console.log('[_aplicarStats] supervisor — usando datos filtrados. hoy:', s.hoy, 'mes:', s.mes, 'año:', s.anio);
  // Solo si Firebase no tiene datos, escribir valores de la API directamente al DOM
  console.log('[_aplicarStats] sin Firebase — escribiendo API → #sH:', s.hoy || 0, '#sM:', s.mes || 0, '#sP:', s.enProceso || 0);
  const sH = document.getElementById('sH');
  const sM = document.getElementById('sM');
  const sP = document.getElementById('sP');
  const sF = document.getElementById('sF');
  const sA = document.getElementById('sA');
  if (sH) sH.textContent = s.hoy        || 0;
  if (sM) sM.textContent = s.mes        || 0;
  if (sP) sP.textContent = s.enProceso  || s.pendientes  || 0;
  if (sF) sF.textContent = s.finalizados || 0;
  if (sA) sA.textContent = s.anio       || s.total       || 0;
}

async function cargarStats() {
  try {
    // Para supervisores: NUNCA usar el early-return de Firebase (tiene datos globales)
    const _esSupervisorStats = !ROLES_VER_TODO.includes(USER.rol) && (USER.rol || '').toLowerCase() === 'supervisor';
    // FIREBASE PRIMERO: si hay datos frescos (< 15 min) Y del día actual, skip sobreescritura DOM
    // Si Firebase es del día anterior, dejar que el cálculo local refresque sH desde CACHE.atenciones.
    if (!_esSupervisorStats && _fbEstadisticas && _fbEstadisticas.resumen_global) {
      const edad = Date.now() - (_fbEstadisticas.resumen_global.ultima_actualizacion || 0);
      const fechaFb = _fbEstadisticas.resumen_global.fecha_ultima_actualizacion || '';
      const hoyStr = hoy();
      if (edad < 15 * 60 * 1000 && fechaFb === hoyStr) {
        console.log('[cargarStats] Firebase fresco (' + Math.round(edad/1000) + 's) y del día actual — skip sobreescritura DOM');
        return;
      }
      if (fechaFb && fechaFb !== hoyStr) {
        console.log('[cargarStats] Firebase de día anterior (' + fechaFb + '), recalcular localmente');
      }
    }
    const h   = hoy();
    const set = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val ?? 0; };
    // BUG 2b: normalización robusta de fecha (maneja "2026-04-09T05:00:00" y Date objects)
    const toFS = fa => String(fa||'').substring(0, 10).replace(/T.*/, '');
    // Admin = ROLES_VER_TODO (incluye coordinador/jefa_rl); supervisor filtra por nombre/usuario
    const esAdmin = ROLES_VER_TODO.includes(USER.rol);
    const _esSup  = !esAdmin && (USER.rol || '').toLowerCase() === 'supervisor';
    const _supNm  = String(USER.nombre  || '').toLowerCase();
    const _supUsr = String(USER.usuario || '').toLowerCase();
    const _filtSup = arr => _esSup ? arr.filter(a => { const sv = String(a.supervisor||'').toLowerCase(); return sv === _supNm || sv === _supUsr; }) : arr;
    const ats = _filtSup(_atMiArea(CACHE.historialAtenciones || CACHE.atenciones || []));   /* _AT_AMBAS_BS_V1 */

    if (ats.length > 0) {
      // BUG 2a+2b: calcular hoy siempre desde datos locales (evita valor stale del preload)
      const stats = {
        hoy:        ats.filter(a => toFS(a.fecha_atencion) === h).length,
        mes:        ats.filter(a => toFS(a.fecha_atencion).startsWith(h.slice(0, 7))).length,
        anio:       ats.filter(a => toFS(a.fecha_atencion).startsWith(h.slice(0, 4))).length,
        enProceso: ats.filter(a => (a.estado||'').toUpperCase() === 'EN PROCESO').length
      };
      CACHE.stats = stats;
      _aplicarStats(stats);
      dibujar(stats);
      return;
    }
    // Fallback CACHE.stats (datos del preload — puede tener hoy stale)
    const s = CACHE.stats;
    if (s && _esSup) {   /* _STATS_SUP_V1: sin atenciones propias = ceros, nunca el total global guardado */
      _aplicarStats({ hoy: 0, mes: 0, anio: 0, enProceso: 0, finalizados: 0 });
      return;
    }
    if (s) {
      // BUG 2a: recalcular hoy desde atenciones si hay alguna disponible
      _aplicarStats(s);
      dibujar(s);
      return;
    }
    // Último fallback: cargar atenciones raw y calcular desde ahí
    const empresa = esAdmin ? '' : (USER.empresa || '');
    console.log('[cargarStats] fallback → getAtencionesOptimizado, rol:', USER.rol, '| empresa:', empresa||'todas');
    const d = await apiGet({action:'getAtencionesOptimizado', usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol:USER.rol, empresa});
    if (!d.success) { console.error('[cargarStats] getAtencionesOptimizado error:', d.error); return; }
    if (d.fuente) console.log('[cargarStats] fuente:', d.fuente, '|', d.tiempo, 'ms');
    CACHE.atenciones = d.data;
    const atsF = _filtSup(d.data || []);
    if (atsF.length > 0) {
      const toFS2 = fa => String(fa||'').substring(0, 10).replace(/T.*/,'');
      const sf = {
        hoy:        atsF.filter(a => toFS2(a.fecha_atencion) === h).length,
        mes:        atsF.filter(a => toFS2(a.fecha_atencion).startsWith(h.slice(0,7))).length,
        anio:       atsF.filter(a => toFS2(a.fecha_atencion).startsWith(h.slice(0,4))).length,
        enProceso: atsF.filter(a => (a.estado||'').toUpperCase() === 'EN PROCESO').length
      };
      CACHE.stats = sf;
      _aplicarStats(sf);
      dibujar(sf);
    }
  } catch(e){ console.error('cargarStats excepción:', e); }
}
function dibujar(s) {
  let datosParaGraficar = _atMiArea(CACHE.historialAtenciones || CACHE.atenciones || []);   /* _AT_AMBAS_BS_V1 */
  if ((USER.rol || '').toLowerCase() === 'supervisor') {
    const _nm  = String(USER.nombre  || '').toLowerCase();
    const _usr = String(USER.usuario || '').toLowerCase();
    datosParaGraficar = datosParaGraficar.filter(a => { const sv = String(a.supervisor||'').toLowerCase(); return sv === _nm || sv === _usr; });
  }
  if (datosParaGraficar.length) {
    // Diferir para no bloquear; dibujarEstadisticasDash recrea charts.m y charts.e
    setTimeout(() => dibujarEstadisticasDash(datosParaGraficar), 0);
    return; // evita crear los charts dos veces
  }
  // Fallback: sin datos en cache, usar estadísticas básicas del preload
  // BUG2: preferir Firebase por_mes si está disponible (API devuelve 0 en todos los meses)
  // BUG3: preferir Firebase resumen_global para en_proceso/finalizados
  ['m','e'].forEach(k => _destroyChart(k));

  const elM = document.getElementById('cM');
  const elE = document.getElementById('cE');
  if (!elM || !elE) return;

  // BUG2: construir porMes desde Firebase si hay datos
  let porMesObj = {};
  const fbEst = window._fbEstadisticas;
  if (fbEst && fbEst.por_mes) {
    // Normalizar claves "2026_04" → "2026-04" y tomar últimos 6 meses explícitamente
    const hoyD = new Date();
    const ultimos6 = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(hoyD.getFullYear(), hoyD.getMonth() - i, 1);
      ultimos6.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
    }
    const porMesNorm = {};
    Object.entries(fbEst.por_mes).forEach(([k, v]) => {
      const nk = k.replace(/_/g, '-');
      porMesNorm[nk] = (v && typeof v.total === 'number') ? v.total : (typeof v === 'number' ? v : 0);
    });
    ultimos6.forEach(k => { porMesObj[k] = porMesNorm[k] || 0; });
  } else {
    porMesObj = s.porMes || {};
  }

  const mks = Object.keys(porMesObj);
  const lbs = ['','Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const lm  = mks.map(k => lbs[parseInt(k.split('-')[1])] || k);

  charts.m = new Chart(elM, {
    type: 'bar',
    data: {
      labels: lm,
      datasets: [{ label:'Atenciones', data: Object.values(porMesObj), backgroundColor:'#3b82f6', borderRadius:5 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales:  { y: { beginAtZero: true, ticks: { maxTicksLimit: 10 } } }
    }
  });

  // BUG3: usar Firebase resumen_global para en_proceso y finalizados si están disponibles
  let enProceso = s.porEstado?.['EN PROCESO'] || 0;
  let finalizados = s.porEstado?.['FINALIZADO'] || 0;
  let enviados = s.porEstado?.['ENVIADO'] || (fbEst && fbEst.por_estado && Number(fbEst.por_estado['ENVIADO'] || 0)) || 0;   /* _ESTADO_ENVIADO_V1 */
  if (fbEst && fbEst.resumen_global) {
    enProceso  = fbEst.resumen_global.en_proceso  ?? enProceso;
    finalizados = fbEst.resumen_global.finalizados ?? finalizados;
  }

  charts.e = new Chart(elE, {
    type: 'doughnut',
    data: {
      labels: ['En Proceso','Enviado','Finalizado'],
      datasets: [{ data: [enProceso, enviados, finalizados], backgroundColor: ['#f97316','#3b82f6','#22c55e'] }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  });
}

// ATENCIONES
async function cargarAtenciones(historial=false) {
  if (!historial && CACHE.atenciones && CACHE.atenciones.length > 0) {
    atTodas = CACHE.atenciones.filter(a => a.fecha_atencion === hoy());
    renderAt(atTodas);
    return;
  }
  const tb = document.getElementById('tbAt');
  if (tb) tb.innerHTML = '<tr><td colspan="22" class="empty">Cargando atenciones...</td></tr>';

  const _esAdminAt = ROLES_VER_TODO.includes(USER.rol);

  // 1) Admin -> Azure (rapido). Supervisor -> salta a GAS (filtra por rol server-side).
  if (_esAdminAt) {
    try {
      const dias = historial ? 365 : 2;
      const _t0 = Date.now();
      /* ATENCIONES_RANGO_V1 (25-ago-2026)
         ANTES: '/atenciones?dias=' + dias
         El endpoint de Azure NO conoce el parametro "dias": lo ignoraba y
         devolvia solo los primeros 100 registros (su tope por defecto). Por eso
         el historial de 365 dias en realidad mostraba 100 atenciones.
         AHORA se le manda un rango de fechas real (desde/hasta) y se piden
         todas las paginas que haga falta. */
      const _datos = await _azAtencionesRango(_azHaceDias(dias));
      if (_datos && _datos.length) {
        const _fld = ['fecha_atencion','fecha_inicio_periodo','fecha_termino_periodo','fecha_inicio_doc','fecha_termino_doc','fecha_registro','fecha_creacion'];
        _datos.forEach(a => _fld.forEach(c => { if (a[c]) a[c] = String(a[c]).slice(0,10); }));
        CACHE.atenciones = _datos;
        atTodas = _datos.filter(a => a.fecha_atencion === hoy());
        renderAt(atTodas);
        console.log('[cargarAtenciones] Supabase (admin):', _datos.length, '| hoy:', atTodas.length, '|', (Date.now() - _t0) + 'ms');
        return;
      }
      console.warn('[cargarAtenciones] Supabase sin datos - fallback a GAS');
    } catch (e) {
      console.warn('[cargarAtenciones] Supabase error:', e.message, '- fallback a GAS');
    }
  }

  // 1b) _AT_SUP_AZURE_V1 (24-set): supervisor -> Azure (rapido). Si Azure falla, sigue a la hoja.
  if (!_esAdminAt && typeof window._azAtencionesSup === 'function') {
    try {
      const _t0s = Date.now();
      const _datosS = await window._azAtencionesSup(historial ? 365 : 2);
      if (_datosS) {
        CACHE.atenciones = _datosS;
        atTodas = _datosS.filter(a => a.fecha_atencion === hoy());
        renderAt(atTodas);
        console.log('[cargarAtenciones] Supabase (supervisor):', _datosS.length, '| hoy:', atTodas.length, '|', (Date.now() - _t0s) + 'ms');
        return;
      }
    } catch (e) { console.warn('[cargarAtenciones] Supabase supervisor error:', e.message, '- fallback a la hoja'); }
  }

  // 2) GAS (fallback de admin o de supervisor)
  try {
    const _emp = _esAdminAt ? '' : (USER.empresa || '');
    const d = await apiGet({action:'getAtencionesOptimizado', usuario:USER.usuario, nombre:USER.nombre||USER.usuario, rol:USER.rol, empresa:_emp});
    if (d.success) {
      CACHE.atenciones = d.data;
      atTodas = d.data.filter(a => a.fecha_atencion === hoy());
      renderAt(atTodas);
    } else {
      if (tb) tb.innerHTML = '<tr><td colspan="22" class="empty">' + (d.error||'Error al cargar atenciones') + '</td></tr>';
    }
  } catch (e) {
    if (tb) tb.innerHTML = '<tr><td colspan="22" class="empty">Error de conexion</td></tr>';
    console.error('cargarAtenciones (GAS):', e);
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   REFRESCO_AT_V1 (19-set-2026) — refresco LIVIANO de "Mis Atenciones"

   POR QUE EXISTE
   · cargarAtenciones() sin argumentos NO vuelve a pedir nada si ya hay cache:
     re-dibuja lo que tenia en memoria y listo. Por eso "llamarla despues de
     guardar" no traia lo nuevo.
   · cargarAtenciones(true) (la que dispara Firebase) pide 365 dias a Azure y
     ademas Azure guarda esa respuesta 3 minutos: durante ese tiempo devuelve
     lo mismo aunque ya haya registros nuevos.

   QUE HACE
   · Pide SOLO los ultimos 2 dias (admin -> Azure sin cache; supervisor -> hoja)
     y los FUSIONA con lo que ya hay en memoria (por N°), sin borrar los
     registros locales que el servidor todavia no confirmo.
   · Re-dibuja la tabla respetando los filtros que tenga puestos el usuario.
   · Nunca pisa la tabla con "Cargando..." ni muestra errores: si falla, se
     queda como estaba y lo intenta en la siguiente vuelta.
   ══════════════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════════════
   _AT_CAMBIOS_V1 (01-oct-2026) — el refresco de "Mis Atenciones" pide SOLO lo que
   cambio desde la vez anterior (Azure: /atenciones?cambiosDesde=...), no los 2 dias.
   · La 1ra vez (o cada 30 min) se hace la carga completa de 2 dias, como siempre,
     y se toma la hora de Azure ANTES de cargar (asi no se pierde nada entre medio).
   · Si Azure no sabe responder, hay mas de 1000 cambios o algo falla -> carga completa.
   · Se piden 2 min de margen hacia atras (lo repetido se fusiona sin duplicar).
   ═══════════════════════════════════════════════════════════════════════════ */
