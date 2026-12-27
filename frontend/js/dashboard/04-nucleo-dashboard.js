/* _SEG_XSS_V1 (08-nov-2026): escape HTML para texto libre (observaciones, motivos, nombres) en las tablas del panel. */
function escH(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
/* _EMPRESAS_V1 (26-oct-2026): catalogo de empresas del grupo (espejo de azure/functions/shared/empresas.js) */
window.EMPRESAS_RL = ['RAPEL', 'VERFRUT', 'OLMOS'];
window.FUNDOS_OLMOS = ['BOMAREA', 'PIRONA', 'MOSQUETA', 'HEFEI', 'LEFKADA'];
/* dashboard.html · bloque 4 (antes en la linea 1327) · extraido el 24-oct-2026 sin cambios (_MODULAR_V1) */

let USER={}, API='https://script.google.com/macros/s/AKfycbxZP3UGad-XwRl7sCYmTxeex57b1hEfmqslhe5x0IOzzvpbEbM4VYFR2d52b_YMB1lyyA/exec', atTodas=[], resData=[], detNro='', modoEdicion=false;
let CACHE = {};            // Cache global - datos precargados al login
let CACHE_TS = 0;          // Timestamp del último preload
const CACHE_TTL = 10 * 60 * 1000; // 10 minutos antes de considerar stale
let charts={};
function _destroyChart(key){ if(charts[key]){ charts[key].destroy(); delete charts[key]; } }

// Declaración anticipada — versión completa más abajo
async function forzarActualizacionDash() {
  await refrescarEnBackground();
  cargarStats();
  mostrarToast('✅ Dashboard actualizado', 'success');
}

function mostrarToast(msg, tipo='ok') {
  let t = document.getElementById('_toast');
  if(!t) {
    t = document.createElement('div');
    t.id = '_toast';
    t.style.cssText = 'position:fixed;bottom:24px;right:24px;padding:12px 20px;border-radius:10px;font-size:13px;font-weight:600;z-index:9999;transition:opacity .4s;box-shadow:0 4px 16px rgba(0,0,0,.15)';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.background = tipo === 'error' ? '#fee2e2' : '#dcfce7';
  t.style.color = tipo === 'error' ? '#991b1b' : '#166534';
  t.style.opacity = '1';
  clearTimeout(t._to);
  t._to = setTimeout(() => t.style.opacity = '0', 3000);
}

let _fusionesData=[], solicitudesData=[];
let _atSavedState = { q:'', e:'', emp:'', m:'', scroll:0 }; // BUG1: estado guardado de atenciones
let _fbEstadisticas = null; // datos en tiempo real desde Firebase /estadisticas

// ══════════════════ MÓDULO FUSIONES DE BUSES ══════════════════

const SUPERVISORES_SECTOR = {
  'El Papayo':         'Paul Tamayo Rodríguez',
  'Limones':           'Paul Tamayo Rodríguez',
  'Olivares Bajo':     'Alex Tineo Ramos',
  'Olivares':          'Flor Pulache Viera',
  'Santa Rosa':        'Luigi Quezada Palacios',   /* _LISTAS_V2 (10-nov-2026): antes 'Yhanelly Luzón Venegas' */
  'Aproa':             'Alex Zapata Suárez',
  'Punta Arenas':      'Alexander Martínez Juárez',
  'Algarrobos':        'Sergio Viera Girón',
  'San Vicente':       'Elberth Castro Bayona',
  'Planta Rapel Packing': 'Roberto Molero Abad'
};

/* _SUP_SIN_DNI_CODIGO_V1 (28-nov-2026): esta lista de respaldo ya NO lleva DNI ni correo (el codigo del navegador es publico).
   El DNI y el correo salen de la lista administrable (hoja BD_Supervisores, con sesion) y del Padron de personas; los completa
   34-sup-admin-v1.js. Aqui solo queda nombre, cargo, sector y empresa para que el formulario nunca quede vacio. */
const SUPERVISORES_LISTA = [
  { dni:'', nombre:'Elberth Castro Bayona',          cargo:'Supervisor de Gestión Humana',        sector:'San Vicente',         empresa:'RAPEL',   correo:'',    reemplazo: false },
  { dni:'', nombre:'Yhanelly Luzón Venegas',         cargo:'Supervisor de Gestión Humana',        sector:'Santa Rosa',          empresa:'VERFRUT', correo:'',   reemplazo: false },
  /* _LISTAS_V2 (10-nov-2026): Luigi reemplaza a Yhanelly en Santa Rosa. Ella se conserva arriba para lo antiguo. Correo aun sin confirmar. */
  { dni:'', nombre:'Luigi Quezada Palacios',         cargo:'Supervisor de Gestión Humana',        sector:'Santa Rosa',          empresa:'VERFRUT', correo:'', reemplazo: false },
  { dni:'', nombre:'Socorro Miranda Pasapera',       cargo:'Asistente de Relaciones Laborales',   sector:'Campo A',             empresa:'RAPEL',   correo:'',   reemplazo: false  },
  { dni:'', nombre:'Jaime Siancas Viera',            cargo:'Asistente de Relaciones Laborales',   sector:'Fundos Varios',       empresa:'',        correo:'',   reemplazo: true  },
  { dni:'', nombre:'Pool Tamayo Rodríguez',          cargo:'Supervisor de Gestión Humana',        sector:'Limones / El Papayo', empresa:'RAPEL',   correo:'',    reemplazo: false },
  { dni:'', nombre:'Alexander Tineo Ramos',          cargo:'Supervisor de Gestión Humana',        sector:'Olivares Bajo',       empresa:'VERFRUT', correo:'',   reemplazo: false },
  { dni:'', nombre:'Sergio Viera Girón',             cargo:'Supervisor de Gestión Humana',        sector:'Algarrobos',          empresa:'RAPEL',   correo:'',     reemplazo: false },
  { dni:'', nombre:'Alex Zapata Suárez',             cargo:'Supervisor de Gestión Humana',        sector:'Aproa',               empresa:'RAPEL',   correo:'',    reemplazo: false },
  { dni:'', nombre:'Jhonny Avendaño Granda',         cargo:'Digitador',                           sector:'Fundos Varios',       empresa:'',        correo:'',  reemplazo: true  },
  { dni:'', nombre:'Alexander Martínez Juárez',      cargo:'Supervisor de Gestión Humana',        sector:'Punta Arenas',        empresa:'VERFRUT', correo:'',reemplazo: false },
  { dni:'', nombre:'Flor Pulache Viera',             cargo:'Supervisor de Gestión Humana',        sector:'Los Olivares',        empresa:'RAPEL',   correo:'',   reemplazo: false },
  { dni:'', nombre:'Muriel Mechato Navarro',         cargo:'Asistente de Relaciones Laborales',   sector:'Fundos Varios',       empresa:'',        correo:'',   reemplazo: true  },
  { dni:'', nombre:'Roberto Molero Abad',            cargo:'Supervisor de Gestión Humana',        sector:'Planta Packing Rapel',empresa:'RAPEL',   correo:'',    reemplazo: false },
  { dni:'', nombre:'Deysi Quispe Juárez',            cargo:'Digitadora',                          sector:'Fundos Varios',       empresa:'',        correo:'',    reemplazo: true  },
];

function autoSupervisor() {
  const sector = document.getElementById('fSector').value;
  document.getElementById('fSupervisorAuto').value = SUPERVISORES_SECTOR[sector] || '';
}

function toggleReemplazo() {
  const val = document.querySelector('input[name="fReemplazo"]:checked')?.value;
  document.getElementById('panelReemplazo').style.display = val === 'Sí' ? 'block' : 'none';
}

function toggleMotivoOtro() {
  const val = document.getElementById('fMotivo').value;
  document.getElementById('panelMotivoOtro').style.display = val === 'Otro' ? 'block' : 'none';
}

function agregarRuta() {
  const cont = document.getElementById('contenedorRutas');
  const filas = cont.querySelectorAll('.fila-ruta');
  if(filas.length >= 3) { mostrarToast('❌ Máximo 3 rutas destino', 'error'); return; }
  const div = document.createElement('div');
  div.className = 'fila-ruta';
  div.style.cssText = 'display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:8px;margin-bottom:8px;align-items:end';
  div.innerHTML = `
    <div><input class="rNombre" placeholder="Nombre ruta" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px" oninput="validarDistribucion()"></div>
    <div><input class="rCodigo" placeholder="Código" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px"></div>
    <div><input class="rPersonal" type="number" min="0" placeholder="0" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px" oninput="validarDistribucion()"></div>
    <div><button onclick="quitarRuta(this)" style="background:#fee2e2;border:none;border-radius:6px;padding:7px 10px;cursor:pointer;font-size:13px">✕</button></div>`;
  cont.appendChild(div);
}

function quitarRuta(btn) {
  const filas = document.querySelectorAll('#contenedorRutas .fila-ruta');
  if(filas.length <= 1) { mostrarToast('❌ Debe haber al menos 1 ruta destino', 'error'); return; }
  btn.closest('.fila-ruta').remove();
  validarDistribucion();
}

function validarDistribucion() {
  const total = parseInt(document.getElementById('fTotalTrab').value) || 0;
  const personales = document.querySelectorAll('#contenedorRutas .rPersonal');
  let suma = 0;
  personales.forEach(p => suma += parseInt(p.value) || 0);
  const div = document.getElementById('fValidacionRutas');
  if(total === 0 || suma === 0) { div.textContent = ''; return; }
  if(suma === total) {
    div.textContent = '✅ Distribución correcta: ' + suma + ' / ' + total + ' trabajadores';
    div.style.color = '#16a34a';
  } else {
    div.textContent = '⚠️ La distribución del personal no coincide: ' + suma + ' / ' + total;
    div.style.color = '#dc2626';
  }
}

function previsualizarFoto(input, prevId) {
  const file = input.files[0];
  const prev = document.getElementById(prevId);
  if(file) {
    const url = URL.createObjectURL(file);
    prev.src = url;
    prev.style.display = 'block';
  } else {
    prev.style.display = 'none';
  }
}

let _fusionEditandoId = null;
let _fusionEditandoFotos = ['','',''];

// Helper: asignar valor a un input/select por id (usado por editarFusion)
function _svf(id, val) { const el = document.getElementById(id); if (el) el.value = val; }

function generarRutasOrigen(valores) {
  const cont = document.getElementById('contenedorRutasOrigen');
  if (!cont) return;
  const n = parseInt(document.getElementById('fCantRutasOrigen').value) || 1;
  const prev = [...cont.querySelectorAll('.fila-origen')].map(f => ({
    nombre: f.querySelector('.roNombre')?.value || '',
    codigo: f.querySelector('.roCodigo')?.value || ''
  }));
  const vals = valores || prev;
  let html = '';
  for (let i = 0; i < n; i++) {
    html += `
      <div class="fila-origen" style="display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-bottom:8px;align-items:end">
        <div><label class="lbl" style="font-size:10px">Ruta origen ${i+1} *</label><input class="roNombre" placeholder="Ej: Ruta Angostura" value="${(vals[i]?.nombre||'').replace(/"/g,'&quot;')}" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px"></div>
        <div><label class="lbl" style="font-size:10px">Código *</label><input class="roCodigo" placeholder="Ej: 70" value="${(vals[i]?.codigo||'').replace(/"/g,'&quot;')}" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px"></div>
      </div>`;
  }
  cont.innerHTML = html;
}

function abrirNuevaFusion() {
  limpiarFormFusion();
  abrir('mFusion');
}

function limpiarFormFusion() {
  ['fSector','fCantBuses','fMotivo','fReemplazante','fReemplazado'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.selectedIndex = 0;
  });
  ['fSupervisorAuto','fMotivoOtro','fObservaciones'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.value = '';
  });
  _fusionEditandoId = null;
  _fusionEditandoFotos = ['','',''];
  const cro = document.getElementById('fCantRutasOrigen');
  if (cro) { cro.value = '1'; generarRutasOrigen([]); }
  const titF = document.querySelector('#mFusion .modal > div:first-child span:first-child');
  if (titF) titF.textContent = '🚌 Registro de Fusión de Buses';
  const btnF = document.getElementById('btnGuardarFusion');
  if (btnF) btnF.textContent = '💾 Guardar Registro';
  const tt = document.getElementById('fTotalTrab');
  if(tt) tt.value = '';
  document.getElementById('panelReemplazo').style.display = 'none';
  document.getElementById('panelMotivoOtro').style.display = 'none';
  document.getElementById('fValidacionRutas').textContent = '';
  ['fFoto1','fFoto2','fFoto3'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.value = '';
  });
  ['prev1','prev2','prev3'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.style.display = 'none';
  });
  ['fFoto1Msg','fFoto2Msg','fFoto3Msg'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.textContent = '';
  });
  // Restablecer radio a "No"
  const radioNo = document.querySelector('input[name="fReemplazo"][value="No"]');
  if(radioNo) radioNo.checked = true;
  // Restablecer rutas destino a 2
  const cont = document.getElementById('contenedorRutas');
  if(cont) {
    cont.innerHTML = `
      <div class="fila-ruta" style="display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:8px;margin-bottom:8px;align-items:end">
        <div><label class="lbl" style="font-size:10px">Nombre ruta</label><input class="rNombre" placeholder="Ej: Ruta Rita" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px" oninput="validarDistribucion()"></div>
        <div><label class="lbl" style="font-size:10px">Código</label><input class="rCodigo" placeholder="20" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px"></div>
        <div><label class="lbl" style="font-size:10px">Trabajadores</label><input class="rPersonal" type="number" min="0" placeholder="0" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px" oninput="validarDistribucion()"></div>
        <div style="padding-bottom:2px"><button onclick="quitarRuta(this)" style="background:#fee2e2;border:none;border-radius:6px;padding:7px 10px;cursor:pointer;font-size:13px">✕</button></div>
      </div>
      <div class="fila-ruta" style="display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:8px;margin-bottom:8px;align-items:end">
        <div><input class="rNombre" placeholder="Ej: Ruta Santa Ana" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px" oninput="validarDistribucion()"></div>
        <div><input class="rCodigo" placeholder="10" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px"></div>
        <div><input class="rPersonal" type="number" min="0" placeholder="0" style="width:100%;padding:7px 9px;border:2px solid #e2e8f0;border-radius:6px;font-size:12px" oninput="validarDistribucion()"></div>
        <div><button onclick="quitarRuta(this)" style="background:#fee2e2;border:none;border-radius:6px;padding:7px 10px;cursor:pointer;font-size:13px">✕</button></div>
      </div>`;
  }
}

// Subir foto a Drive via Apps Script
async function subirFotoFusion(file, sector, ruta, idx) {
  if (!file) return '';
  return new Promise((resolve) => {
    const img = new Image();
    const reader0 = new FileReader();
    reader0.onload = (ev) => {
      img.onload = async () => {
        const MAX = 1024;
        let w = img.width, h = img.height;
        if (w > MAX || h > MAX) {
          if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
          else       { w = Math.round(w * MAX / h); h = MAX; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(async (blob) => {
          const fecha = new Date();
          const ts = fecha.getFullYear().toString() +
            String(fecha.getMonth()+1).padStart(2,'0') +
            String(fecha.getDate()).padStart(2,'0') + '_' +
            String(fecha.getHours()).padStart(2,'0') +
            String(fecha.getMinutes()).padStart(2,'0');
          const nombre = ('FUSION_' + sector + '_' + ruta + '_' + ts + '_' + idx + '.jpg')
            .replace(/[^a-zA-Z0-9_.-]/g, '_').toUpperCase();
          const azureFile = new File([blob], nombre, { type: 'image/jpeg' });
          const result = await _subirViaBackend(azureFile, 'casos-rl',
            { modulo: 'fusiones', usuario: typeof USER !== 'undefined' ? USER.usuario || '' : '' });
          resolve(result ? result.url : '');
        }, 'image/jpeg', 0.7);
      };
      img.src = ev.target.result;
    };
    reader0.readAsDataURL(file);
  });
}

async function guardarFusion() {
  const sector    = document.getElementById('fSector').value;
  const supervisor= document.getElementById('fSupervisorAuto').value;
  const cantBuses = document.getElementById('fCantBuses').value;
  // ⭐ Rutas de origen (múltiples): se concatenan con " | " en las columnas existentes
  const filasOrig = [...document.querySelectorAll('#contenedorRutasOrigen .fila-origen')];
  const rutasOrig = filasOrig.map(f => ({
    nombre: f.querySelector('.roNombre')?.value.trim() || '',
    codigo: f.querySelector('.roCodigo')?.value.trim() || ''
  }));
  const origIncompleta = rutasOrig.some(r => !r.nombre || !r.codigo);
  const rutaOrigen = rutasOrig.map(r => r.nombre).join(' | ');
  const codOrigen  = rutasOrig.map(r => r.codigo).join(' | ');
  const totalTrab = document.getElementById('fTotalTrab').value;
  const motivo    = document.getElementById('fMotivo').value;
  const motiOtro  = document.getElementById('fMotivoOtro').value.trim();
  const obs       = document.getElementById('fObservaciones').value.trim();
  const reemplazo = document.querySelector('input[name="fReemplazo"]:checked')?.value || 'No';
  const reemplazante = document.getElementById('fReemplazante').value;
  const reemplazado  = document.getElementById('fReemplazado').value;

  // Validaciones
  if(!sector)      { mostrarToast('❌ Selecciona el sector', 'error'); return; }
  if(!cantBuses)   { mostrarToast('❌ Selecciona cantidad de buses fusionados', 'error'); return; }
  if(!rutasOrig.length || origIncompleta) { mostrarToast('❌ Completa ruta y código de TODAS las rutas de origen', 'error'); return; }
  if(!totalTrab)   { mostrarToast('❌ Ingresa el total de trabajadores afectados', 'error'); return; }
  if(!motivo)      { mostrarToast('❌ Selecciona el motivo de la fusión', 'error'); return; }
  if(motivo==='Otro' && !motiOtro) { mostrarToast('❌ Especifica el motivo', 'error'); return; }

  // Validar distribución
  const total = parseInt(totalTrab);
  const personales = document.querySelectorAll('#contenedorRutas .rPersonal');
  let suma = 0;
  personales.forEach(p => suma += parseInt(p.value)||0);
  if(suma !== total) {
    mostrarToast('❌ Distribución incorrecta: ' + suma + ' vs ' + total + ' trabajadores', 'error');
    return;
  }

  // Recoger rutas destino
  const filas = document.querySelectorAll('#contenedorRutas .fila-ruta');
  const rutas = [];
  filas.forEach(f => {
    rutas.push({
      nombre:   f.querySelector('.rNombre')?.value.trim() || '',
      codigo:   f.querySelector('.rCodigo')?.value.trim() || '',
      personal: f.querySelector('.rPersonal')?.value || '0'
    });
  });

  const btn = document.getElementById('btnGuardarFusion');
  btn.disabled = true;
  btn.textContent = '⏳ Guardando...';

  // Subir fotos
  const sectorLimpio = sector.replace(/\s/g,'');
  const rutaLimpia   = (rutasOrig[0]?.nombre || 'RUTA').replace(/\s/g,'');
  const foto1file = document.getElementById('fFoto1').files[0];
  const foto2file = document.getElementById('fFoto2').files[0];
  const foto3file = document.getElementById('fFoto3').files[0];
  if(foto1file) { document.getElementById('fFoto1Msg').textContent='⏳ Subiendo foto 1...'; }
  if(foto2file) { document.getElementById('fFoto2Msg').textContent='⏳ Subiendo foto 2...'; }
  if(foto3file) { document.getElementById('fFoto3Msg').textContent='⏳ Subiendo foto 3...'; }

  const [link1, link2, link3] = await Promise.all([
    subirFotoFusion(foto1file, sectorLimpio, rutaLimpia, 1),
    subirFotoFusion(foto2file, sectorLimpio, rutaLimpia, 2),
    subirFotoFusion(foto3file, sectorLimpio, rutaLimpia, 3)
  ]);
  if(foto1file) document.getElementById('fFoto1Msg').textContent = link1 ? '✅ Subida' : '⚠️ No subida';
  if(foto2file) document.getElementById('fFoto2Msg').textContent = link2 ? '✅ Subida' : '⚠️ No subida';
  if(foto3file) document.getElementById('fFoto3Msg').textContent = link3 ? '✅ Subida' : '⚠️ No subida';

  const ahora = new Date();
  const payload = {
    action: _fusionEditandoId ? 'updateFusion' : 'saveFusion',
    id:     _fusionEditandoId || '',
    fecha:  ahora.toLocaleDateString('es-PE'),
    hora:   ahora.toLocaleTimeString('es-PE', {hour:'2-digit',minute:'2-digit'}),
    usuario: USER.nombre || USER.email || '',
    sector, supervisor, reemplazo, reemplazante, reemplazado,
    cantBuses, rutaOrigen, codOrigen, totalTrab,
    ruta1:     rutas[0]?.nombre||'', codigo1: rutas[0]?.codigo||'', personal1: rutas[0]?.personal||'',
    ruta2:     rutas[1]?.nombre||'', codigo2: rutas[1]?.codigo||'', personal2: rutas[1]?.personal||'',
    ruta3:     rutas[2]?.nombre||'', codigo3: rutas[2]?.codigo||'', personal3: rutas[2]?.personal||'',
    motivo: motivo==='Otro' ? motiOtro : motivo,
    observaciones: obs,
    foto1: link1 || _fusionEditandoFotos[0] || '',
    foto2: link2 || _fusionEditandoFotos[1] || '',
    foto3: link3 || _fusionEditandoFotos[2] || '',
    estado: 'Pendiente'
  };

  try {
    const d = await apiPost(payload);
    if(d.success) {
      cerrar('mFusion');
      invalidarCache('fusiones');
      delete CACHE.estadisticasAdmin;
      await cargarFusiones(true);
      cargarStats();
      guardarCacheLS();
      mostrarToast(_fusionEditandoId
        ? '✅ Fusión ' + _fusionEditandoId + ' actualizada correctamente.'
        : '✅ Fusión de ruta(s) ' + rutaOrigen + ' registrada. El administrador validará este registro.');
      _fusionEditandoId = null;
    } else {
      mostrarToast('❌ Error al guardar: ' + (d.error || d.message || 'Error desconocido'), 'error');
    }
  } catch(e) {
    mostrarToast('❌ Error: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '💾 Guardar Registro';
  }
}

// Cargar tabla de fusiones

// ══════════════════ ESTADÍSTICAS ADMIN ══════════════════

let _estTimer = null;
async function cargarEstadisticasAdmin() {
  // Debounce: evita múltiples renders al cambiar filtros rápido
  clearTimeout(_estTimer);
  await new Promise(r => { _estTimer = setTimeout(r, 200); });
  if (!document.getElementById('sec-estadisticas')?.classList.contains('on')) { console.log('[EST] abortado: sec-estadisticas no está activa'); return; }
  const esAdmin = ROLES_VER_TODO.includes(USER.rol);
  if (!esAdmin) { console.log('[EST] abortado: rol sin acceso →', USER.rol); return; }

  const empresa = (document.getElementById('estFiltroEmp')?.value || '').toUpperCase();
  const mes     = parseInt(document.getElementById('estFiltroMes')?.value || '0');
  const sup     = (document.getElementById('estFiltroSup')?.value || '').toLowerCase().trim();
  const anio    = document.getElementById('estFiltroAnio')?.value || '';

  // Empresa/mes/año requieren datos agregados desde el backend — forzar API si están activos
  if (empresa || mes || anio) delete CACHE.estadisticasAdmin;

  // Si hay cache, filtrar directo en frontend sin llamar al backend
  if (CACHE.estadisticasAdmin && typeof CACHE.estadisticasAdmin === 'object') {
    const data = CACHE.estadisticasAdmin;
    console.log('[EST] usando cache. stats:', !!data.stats, '| porSupervisor:', Object.keys(data.porSupervisor||{}).length, 'supervisores | tendencia:', !!data.tendencia);
    // Aplicar filtros al porSupervisor del cache
    let porSupFiltrado = Object.assign({}, data.porSupervisor);
    if (sup) {
      porSupFiltrado = Object.fromEntries(
        Object.entries(porSupFiltrado).filter(([k]) => k.toLowerCase().includes(sup))
      );
    }
    renderEstadisticasAdmin({ stats: data.stats, porSupervisor: porSupFiltrado, tendencia: data.tendencia });
    return;
  }

  const tb = document.getElementById('tbEstSupervisores');
  if(tb) tb.innerHTML = '<tr><td colspan="10" class="empty">⏳ Cargando datos...</td></tr>';

  try {
    const d = await apiGet({ action:'getEstadisticasAdmin', empresa, mes: mes||'', supervisor: sup, rol: USER.rol });
    console.log('[EST] respuesta API success:', d.success, '| data.stats:', !!d.data?.stats, '| tendencia:', !!d.data?.tendencia, '| porSupervisor:', Object.keys(d.data?.porSupervisor||{}).length);
    if (!d.success) {
      if(tb) tb.innerHTML = '<tr><td colspan="10" class="empty">❌ ' + (d.error||'Error al cargar') + '</td></tr>';
      return;
    }
    CACHE.estadisticasAdmin = d.data;
    renderEstadisticasAdmin(d.data);
  } catch(e) {
    if(tb) tb.innerHTML = '<tr><td colspan="10" class="empty">❌ Error de conexión: ' + (window.rlMsgError?rlMsgError(e):e.message) + '</td></tr>';
  }
}

function renderEstadisticasAdmin(data) {
  console.log('[RENDER-EST] llamado con data:', data ? 'ok' : 'null/undefined');
  if (!data) return;
  const { stats, porSupervisor } = data;
  const tendencia = data.tendencia || (CACHE.estadisticasAdmin && CACHE.estadisticasAdmin.tendencia) || [];
  console.log('[RENDER-EST] stats:', !!stats, '| porSupervisor:', !!porSupervisor, Object.keys(porSupervisor||{}).length, 'entradas | tendencia:', tendencia.length, 'meses');
  if (!stats || !porSupervisor) { console.error('[RENDER-EST] ❌ retorno por datos incompletos — stats:', !!stats, '| porSupervisor:', !!porSupervisor); return; }
  const tb = document.getElementById('tbEstSupervisores');

  // ── Cards globales ──
  const set = (id, val) => { const el=document.getElementById(id); if(el) el.textContent=val; };
  set('eAtTotal', stats.atenciones.total);
  set('eAtPend',  stats.atenciones.pendientes);
  set('eAtProc',  stats.atenciones.enProceso);
  set('eAtRes',   stats.atenciones.resueltos);
  set('eAtMes',   stats.atenciones.esteMes);

  set('eVisTotal',  stats.visitas.total);
  set('eVisPlazo',  stats.visitas.enPlazo);
  set('eVisRetras', stats.visitas.retrasadas);
  set('eVisMes',    stats.visitas.esteMes);

  set('eCasTotal',  stats.casos.total);
  set('eCasPlazo',  stats.casos.enPlazo);
  set('eCasRetras', stats.casos.retrasados);
  set('eCasMes',    stats.casos.esteMes);

  set('eFusTotal', stats.fusiones.total);
  set('eFusPend',  stats.fusiones.pendientes);
  set('eFusValid', stats.fusiones.validados);
  set('eFusMes',   stats.fusiones.esteMes);
  set('eFusTrab',  stats.fusiones.trabajadores);

  // ── Gráfico tendencia ──
  const ctxT = document.getElementById('chartTendencia');
  if(ctxT) {
    _destroyChart('tendencia');
    charts['tendencia'] = new Chart(ctxT, {
      type: 'line',
      data: {
        labels: tendencia.map(t => t.label),
        datasets: [
          { label:'Atenciones', data: tendencia.map(t=>t.atenciones), borderColor:'#0b1e45', backgroundColor:'rgba(11,30,69,.08)', tension:.4, fill:true },
          { label:'Visitas',    data: tendencia.map(t=>t.visitas),    borderColor:'#7c3aed', backgroundColor:'rgba(124,58,237,.08)', tension:.4, fill:true },
          { label:'Casos',      data: tendencia.map(t=>t.casos),      borderColor:'#d9292b', backgroundColor:'rgba(217,41,43,.08)', tension:.4, fill:true },
          { label:'Fusiones',   data: tendencia.map(t=>t.fusiones),   borderColor:'#f59e0b', backgroundColor:'rgba(245,158,11,.08)', tension:.4, fill:true }
        ]
      },
      options: {
        maintainAspectRatio: false, responsive:true, plugins:{ legend:{ position:'bottom', labels:{ font:{size:10} } } }, scales:{ y:{ beginAtZero:true } } }
    });
  }

  // ── Gráfico módulos (barras) ──
  const ctxM = document.getElementById('chartModulos');
  if(ctxM) {
    _destroyChart('modulos');
    charts['modulos'] = new Chart(ctxM, {
      type: 'bar',
      data: {
        labels: ['Atenciones','Visitas','Casos','Fusiones'],
        datasets: [{
          label: 'Total registros',
          data: [stats.atenciones.total, stats.visitas.total, stats.casos.total, stats.fusiones.total],
          backgroundColor: ['#0b1e45','#7c3aed','#d9292b','#f59e0b'],
          borderRadius: 8
        }]
      },
      options: {
        maintainAspectRatio: false, responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true } } }
    });
  }

  // ── Tabla por supervisor ──
  if(!tb) { console.error('[RENDER-EST] ❌ retorno: #tbEstSupervisores no existe en el DOM'); return; }
  const filas = Object.values(porSupervisor)
    .sort((a,b) => (b.atenciones+b.visitas+b.casos+b.fusiones) - (a.atenciones+a.visitas+a.casos+a.fusiones));
  console.log('[RENDER-EST] filas de supervisores:', filas.length);

  if(filas.length === 0) {
    tb.innerHTML = '<tr><td colspan="10" class="empty">Sin datos para mostrar</td></tr>';
    console.log('[RENDER-EST] tabla vacía, continuando con ranking y chart');
  } else {
  tb.innerHTML = filas.map((s,i) => {
    const total = s.atenciones + s.visitas + s.casos + s.fusiones;
    // Evitar mostrar fechas como nombre de supervisor
    const nombreSup = (s.nombre && !s.nombre.includes('GMT') && !s.nombre.match(/^\d{4}-/)) ? s.nombre : '— sin nombre —';
    const bg = i % 2 === 0 ? '' : 'background:#f8fafc';
    return `<tr style="${bg}">
      <td style="font-weight:700;color:#0b1e45">${nombreSup}</td>
      <td style="text-align:center;font-weight:700;color:#3730a3">${s.atenciones}</td>
      <td style="text-align:center;color:#f97316">${s.atPendientes}</td>
      <td style="text-align:center;color:#16a34a">${s.atResueltos}</td>
      <td style="text-align:center;font-weight:700;color:#7c3aed">${s.visitas}</td>
      <td style="text-align:center;color:#dc2626">${s.viRetrasadas}</td>
      <td style="text-align:center;font-weight:700;color:#d9292b">${s.casos}</td>
      <td style="text-align:center;color:#dc2626">${s.caRetrasados}</td>
      <td style="text-align:center;font-weight:700;color:#f59e0b">${s.fusiones}</td>
      <td style="text-align:center;font-weight:900;color:#16a34a;font-size:15px">${total}</td>
    </tr>`;
  }).join('');
  } // end else filas.length > 0

  // ── MEJORA 1: Ranking supervisores ──
  console.log('[RENDER-EST] ▶ iniciando ranking con', filas.length, 'supervisores');
  const rankEl = document.getElementById('estRankingBody');
  console.log('[RENDER-EST] #estRankingBody encontrado:', !!rankEl);
  /* _RANKING_SIN_BS_V1: sin el personal de Bienestar Social (la tabla de arriba los sigue mostrando) */
  const filasRank = Object.entries(porSupervisor || {}).filter(([k, sv]) => !_rlFueraRanking(k, sv)).map(([, sv]) => sv)
    .sort((a,b) => (b.atenciones+b.visitas+b.casos+b.fusiones) - (a.atenciones+a.visitas+a.casos+a.fusiones));
  if (rankEl && filasRank.length) {
    const medallas = ['🥇','🥈','🥉'];
    const maxTotal = Math.max(...filasRank.map(s => s.atenciones + s.visitas + s.casos));
    rankEl.innerHTML = filasRank.map((s, i) => {
      const total = s.atenciones + s.visitas + s.casos;
      const pct = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
      const nombre = (s.nombre && !s.nombre.includes('GMT') && !s.nombre.match(/^\d{4}-/)) ? s.nombre : '—';
      const medalla = i < 3 ? medallas[i] : `<span style="font-weight:700;color:#94a3b8;font-size:11px">#${i+1}</span>`;
      return `<div style="margin-bottom:10px">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
          <span style="min-width:22px;text-align:center">${medalla}</span>
          <span style="font-weight:600;color:#0b1e45;font-size:12px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${nombre}">${nombre}</span>
          <span style="font-size:11px;color:#64748b">${s.atenciones} at · ${s.visitas} vis · ${s.casos} cas</span>
          <span style="font-weight:800;color:#16a34a;font-size:13px;min-width:28px;text-align:right">${total}</span>
        </div>
        <div style="height:5px;background:#e2e8f0;border-radius:3px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:${i===0?'#f59e0b':i===1?'#94a3b8':i===2?'#c97c38':'#3b82f6'};border-radius:3px;transition:width .6s ease"></div>
        </div>
      </div>`;
    }).join('');
  }

  // ── MEJORA 2: Gráfico RAPEL vs VERFRUT (mes actual desde CACHE) ──
  console.log('[RENDER-EST] ▶ iniciando gráfico empresa. CACHE.atenciones:', (CACHE.atenciones||[]).length, '| CACHE.visitas:', (CACHE.visitas||[]).length, '| CACHE.casos:', (CACHE.casos||[]).length);
  const ctxEmp = document.getElementById('chartEmpresa');
  console.log('[RENDER-EST] #chartEmpresa encontrado:', !!ctxEmp);
  if (ctxEmp) {
    _destroyChart('empresa');
    const mesActual = new Date().getMonth() + 1;
    const anioActual = new Date().getFullYear();
    const _delMes = (arr, campo) => (arr||[]).filter(r => {
      const f = new Date(String(r[campo]||'').substring(0,10));
      return f.getMonth()+1 === mesActual && f.getFullYear() === anioActual;
    });
    const atMes  = _delMes(_atMiArea(CACHE.atenciones), 'fecha_atencion');   /* _AT_AMBAS_BS_V1 */
    const visMes = _delMes(CACHE.visitas,    'fecha_reg');
    const casMes = _delMes(CACHE.casos,      'fecha_reporte');
    const dat = (arr, emp) => arr.filter(r => String(r.empresa||'').toUpperCase() === emp).length;
    charts['empresa'] = new Chart(ctxEmp, {
      type: 'bar',
      data: {
        labels: ['Atenciones', 'Visitas', 'Casos'],
        datasets: [
          { label:'RAPEL',   data:[dat(atMes,'RAPEL'),  dat(visMes,'RAPEL'),  dat(casMes,'RAPEL')],  backgroundColor:'#0b1e45', borderRadius:6 },
          { label:'VERFRUT', data:[dat(atMes,'VERFRUT'),dat(visMes,'VERFRUT'),dat(casMes,'VERFRUT')], backgroundColor:'#3b82f6', borderRadius:6 }
        ]
      },
      options: {
        maintainAspectRatio: false, responsive: true,
        plugins: { legend: { position:'bottom', labels:{ font:{size:10} } } },
        scales:  { y: { beginAtZero:true, ticks:{ maxTicksLimit:10 } } }
      }
    });
  }

}

// ══════════════════ MÓDULO VISITAS DE CAMPO ══════════════════

async function cargarVisitas() {
  _guardarFiltros('visitas', ['vFiltroEmp','vFiltroMes','vFiltroSup']);
  const esAdmin = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  console.log('[cargarVisitas] CACHE.visitas:', CACHE.visitas ? CACHE.visitas.length + ' registros' : 'vacío');
  if (CACHE.visitas && CACHE.visitas.length > 0) {
    const empF  = (document.getElementById('vFiltroEmp')?.value  || '').trim();
    const mesF  = (document.getElementById('vFiltroMes')?.value  || '').trim();
    const supF  = (document.getElementById('vFiltroSup')?.value  || '').toLowerCase().trim();
    const _normV = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
    const miLogin  = _normV(USER.usuario);
    const miPrimer = _normV(USER.nombre||USER.usuario).split(' ')[0];
    let lista = esAdmin ? CACHE.visitas : CACHE.visitas.filter(v => {
      const sup = _normV(v.supervisor);
      const reg = _normV(v.registrado_por);
      return sup === miLogin || sup.includes(miPrimer) ||
             reg === miLogin || reg.includes(miPrimer);
    });
    if (empF) lista = lista.filter(v => v.empresa === empF);
    if (mesF) lista = lista.filter(v => {
      const f = v.fecha_reg || v.fecha || '';
      if (!f) return false;
      const m = new Date(f).getMonth() + 1;
      return String(m) === mesF;
    });
    if (supF) lista = lista.filter(v => String(v.supervisor||'').toLowerCase().includes(supF));
    renderVisitas(lista);
    return;
  }
  const tb = document.getElementById('tbVisitas');
  if(tb) tb.innerHTML = '<tr><td colspan="8" class="empty">⏳ Cargando...</td></tr>';

  const empresa  = document.getElementById('vFiltroEmp')?.value  || '';
  const mes      = document.getElementById('vFiltroMes')?.value  || '';
  const supFiltro= document.getElementById('vFiltroSup')?.value  || '';

  try {
    const params = { action:'getVisitas', empresa, mes };
    if (!esAdmin) params.supervisor = USER.nombre || USER.usuario;
    if (supFiltro) params.supervisor = supFiltro;

    const d = await apiGet(params);
    if (d.success && d.data) {
      visitasData = d.data;
      CACHE.visitas = d.data;
      renderVisitas(visitasData);
      // Stats solo admin
      const statsEl = document.getElementById('statsVisitas');
      if (esAdmin && statsEl) {
        statsEl.style.display = 'block';
        actualizarStatsVisitas(visitasData);
      }
    } else {
      if(tb) tb.innerHTML = '<tr><td colspan="8" class="empty">❌ Error al cargar</td></tr>';
    }
  } catch(e) {
    if(tb) tb.innerHTML = '<tr><td colspan="8" class="empty">❌ Error de conexión</td></tr>';
  }
}

function renderVisitas(data) {
  window._visFiltradas = data;
  const tb = document.getElementById('tbVisitas');
  if(!tb) return;
  if(!data || data.length === 0) {
    tb.innerHTML = '<tr><td colspan="9" class="empty">Sin registros de visitas</td></tr>';
    return;
  }
  const esAdmin = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  const thead = document.querySelector('#sec-visitas .tbl thead tr');
  if(thead) {
    if(esAdmin && thead.children.length === 8) {
      const th = document.createElement('th');
      th.textContent = 'Supervisor';
      thead.insertBefore(th, thead.children[3]);
    } else if(!esAdmin && thead.children.length === 9) {
      thead.children[3].remove();
    }
  }
  tb.innerHTML = '<tr><td colspan="8" class="empty">⏳ Cargando tabla...</td></tr>';
  setTimeout(() => {
    window._visitasData = data;
    const miNombreR = (USER.nombre||USER.usuario).toLowerCase();
    tb.innerHTML = data.map((v, i) => {
      const estado = (v.estado || 'EN PLAZO').toUpperCase();
      const colorEstado = estado.includes('RETRAS') ? '#dc2626' : estado.includes('PLAZO') ? '#16a34a' : '#64748b';
      const puedeEditar = esAdmin ||
        String(v.supervisor||'').toLowerCase().includes(miNombreR.split(' ')[0]) ||
        String(v.registrado_por||'').toLowerCase().includes(miNombreR.split(' ')[0]);
      // ⭐ % CONGELADO al momento del registro del informe (no se degrada con el tiempo)
      let _pctAv = 100;
      const _dRetrG = parseInt(v.dias_retraso) || 0;
      if (_dRetrG > 0) {
        // Visitas con métricas guardadas: usar los días de retraso del registro
        _pctAv = calcularAvance(_dRetrG);
      } else if (v.fecha_fin) {
        // Antiguas o sin dato: retraso entre el plazo y la FECHA DE REGISTRO del informe (no hoy)
        const _ff = new Date(String(v.fecha_fin).split('T')[0] + 'T00:00:00');
        if (!isNaN(_ff)) {
          const _lim = fechaLimiteInforme(_ff);
          const _limStr = _lim.getFullYear() + '-' + String(_lim.getMonth()+1).padStart(2,'0') + '-' + String(_lim.getDate()).padStart(2,'0');
          const _regStr = String(v.fecha_reg || '').substring(0, 10);
          const _refD = /^\d{4}-\d{2}-\d{2}/.test(_regStr) ? new Date(_regStr + 'T00:00:00') : new Date();
          _refD.setHours(0,0,0,0);
          _pctAv = calcularAvance(calcularRetraso(_limStr, _refD));
        }
      }
      const _pctColor = _pctAv >= 100 ? '#16a34a' : (_pctAv >= 50 ? '#d97706' : '#dc2626');
      const btnVer      = `<button onclick="verInformeGuardado(${i})" style="background:#0a2463;color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">📄 Ver</button>`;
      const btnPDF      = `<button onclick="descargarPDFVisita(${i})" style="background:#1a7f4b;color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer" title="Descargar PDF">📥 PDF</button>`;
      const btnReenviar = `<button onclick="reenviarInformeVisita(${i})" style="background:#7c3aed;color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer" title="Reenviar por correo">📧 Reenviar</button>`;
      const btnEditar   = puedeEditar ? `<button onclick="editarVisita(${i})" style="background:#d97706;color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">✏️ Editar</button>` : '';
      const puedeEliminar = ADMINS_ELIMINAR_VISITA.includes(String(USER.usuario||'').toLowerCase());
      const btnEliminar = puedeEliminar ? `<button onclick="eliminarVisitaConfirmada(${i})" style="background:#dc2626;color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">🗑️ Eliminar</button>` : '';
      const escT = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      const supCol = esAdmin ? `<td>${escT(v.supervisor||'—')}</td>` : '';
      return `<tr>
        <td>${i+1}</td>
        <td>${v.fecha_reg||v.fecha||'—'}</td>
        <td><span style="font-size:10px;background:${v.empresa==='RAPEL'?'#dbeafe':'#fce7f3'};padding:2px 7px;border-radius:10px">${escT(v.empresa||'—')}</span></td>
        ${supCol}
        <td>${escT(v.sector||v.fundo||'—')}</td>
        <td>${escT(v.semana||'—')}</td>
        <td><span style="font-size:10px;font-weight:700;color:${colorEstado}">${estado}</span></td>
        <td style="font-weight:700;color:${_pctColor}">${_pctAv}%</td>
        <td style="display:flex;gap:4px;flex-wrap:wrap">${btnVer}${btnPDF}${btnReenviar}${btnEditar}${btnEliminar}</td>
      </tr>`;
    }).join('');
  }, 0);
}

function actualizarStatsVisitas(data) {
  const hoy = new Date();
  const inicioSemana = new Date(hoy);
  inicioSemana.setDate(hoy.getDate() - hoy.getDay());

  const total     = data.length;
  const enPlazo   = data.filter(v => !(v.estado||'').toUpperCase().includes('RETRAS')).length;
  const retrasado = data.filter(v => (v.estado||'').toUpperCase().includes('RETRAS')).length;
  const estaSemana= data.filter(v => {
    const f = new Date(v.fecha_reg);
    return f >= inicioSemana && f <= hoy;
  }).length;

  const set = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };
  set('vTotalReg',  total);
  set('vEnPlazo',   enPlazo);
  set('vRetrasado', retrasado);
  set('vSemActual', estaSemana);
}

// ══════════════════ MÓDULO SOLICITUDES DE EDICIÓN ══════════════════

async function cargarSolicitudes() {
  if (CACHE.solicitudes) {
    renderSolicitudes(CACHE.solicitudes);
    return;
  }
  const esAdmin = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  const tb = document.getElementById('tbSolicitudes');
  if(tb) tb.innerHTML = '<tr><td colspan="7" class="empty">⏳ Cargando...</td></tr>';

  try {
    const params = { action:'getSolicitudes' };
    // Admin ve todas; supervisor solo las suyas
    if (!esAdmin) params.supervisor = USER.nombre || USER.usuario;

    const d = await apiGet(params);
    if (d.success && d.data) {
      let lista = d.data;
      if (!esAdmin) {
        lista = lista.filter(s =>
          (s.supervisor||'').toLowerCase().includes((USER.nombre||USER.usuario||'').toLowerCase())
        );
      }
      CACHE.solicitudes = lista;
      renderSolicitudes(lista);
    } else {
      if(tb) tb.innerHTML = '<tr><td colspan="7" class="empty">❌ Error al cargar</td></tr>';
    }
  } catch(e) {
    if(tb) tb.innerHTML = '<tr><td colspan="7" class="empty">❌ Error de conexión</td></tr>';
  }
}

function renderSolicitudes(data) {
  const tb = document.getElementById('tbSolicitudes');
  if(!tb) return;
  const esAdmin = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);

  if(!data || data.length === 0) {
    tb.innerHTML = '<tr><td colspan="7" class="empty">Sin solicitudes pendientes</td></tr>';
    return;
  }

  tb.innerHTML = data.map(s => {
    const estado = s.estado || 'EN PROCESO';
    const colorEst = estado === 'APROBADA' ? '#16a34a' : estado === 'RECHAZADA' ? '#dc2626' : '#f59e0b';
    const accion = esAdmin
      ? `<div style="display:flex;gap:5px">
           <button onclick="resolverSolicitud(${s.fila},'APROBADA')"
             style="padding:4px 10px;background:#dcfce7;border:none;border-radius:5px;font-size:11px;cursor:pointer;font-weight:700;color:#166534">✅ Aprobar</button>
           <button onclick="resolverSolicitud(${s.fila},'RECHAZADA')"
             style="padding:4px 10px;background:#fee2e2;border:none;border-radius:5px;font-size:11px;cursor:pointer;font-weight:700;color:#991b1b">❌ Rechazar</button>
         </div>`
      : `<span style="font-size:10px;color:#64748b">—</span>`;

    return `<tr>
      <td>${s.fecha||'—'}</td>
      <td>${s.supervisor||'—'}</td>
      <td>${s.fundo||'—'}</td>
      <td>${s.semana||'—'}</td>
      <td style="max-width:180px;font-size:11px">${s.motivo||'—'}</td>
      <td><span style="font-size:10px;font-weight:700;color:${colorEst}">${estado}</span></td>
      <td>${accion}</td>
    </tr>`;
  }).join('');
}

async function resolverSolicitud(fila, decision) {
  const motivo = decision === 'RECHAZADA'
    ? await appPrompt('Motivo del rechazo:')
    : '';
  if (decision === 'RECHAZADA' && !motivo) return;

  try {
    const d = await apiPost({
      action:        'resolverSolicitud',
      fila,
      decision,
      estado:        decision,   // backend lee d.estado
      motivo_rechazo: motivo || '',
      resuelto_por:  USER.nombre || USER.usuario
    });
    if (d.success) {
      mostrarToast(decision === 'APROBADA' ? '✅ Solicitud aprobada' : '❌ Solicitud rechazada');
      cargarSolicitudes();
    } else {
      mostrarToast('❌ Error: ' + (d.error||''), 'error');
    }
  } catch(e) {
    mostrarToast('❌ Error de conexión', 'error');
  }
}

// ══════════════════ MÓDULO ACCESOS TEMPORALES ══════════════════

let _accesosTempData = [];
let _accesosTempInterval = null;

function switchTabSolicitudes(tab) {
  const esEdicion = tab === 'edicion';
  document.getElementById('tabEdicion').style.display = esEdicion ? '' : 'none';
  document.getElementById('tabAcceso').style.display  = esEdicion ? 'none' : '';
  document.getElementById('tabBtnEdicion').style.borderBottomColor = esEdicion ? '#0b1e45' : 'transparent';
  document.getElementById('tabBtnEdicion').style.color = esEdicion ? '#0b1e45' : '#64748b';
  document.getElementById('tabBtnAcceso').style.borderBottomColor = esEdicion ? 'transparent' : '#0b1e45';
  document.getElementById('tabBtnAcceso').style.color = esEdicion ? '#64748b' : '#0b1e45';
  if (esEdicion) cargarSolicitudes();
  else cargarAccesosTem();
}

async function cargarAccesosTem(forzar = false) {
  if (!forzar && _accesosTempData.length) { renderAccesosTem(_accesosTempData); return; }
  const tb = document.getElementById('tbAccesosTem');
  if (tb) tb.innerHTML = '<tr><td colspan="7" class="empty">⏳ Cargando...</td></tr>';
  try {
    const d = await apiGet({ action: 'getSolicitudesAcceso' });
    console.log('[AccesosTem] data recibida:', d);
    if (d.success && d.data) {
      _accesosTempData = d.data;
      renderAccesosTem(_accesosTempData);
      actualizarBadgeSolicitudes();
    } else {
      if (tb) tb.innerHTML = '<tr><td colspan="7" class="empty">❌ Error al cargar</td></tr>';
    }
  } catch(e) {
    if (tb) tb.innerHTML = '<tr><td colspan="7" class="empty">❌ Error de conexión</td></tr>';
  }
}

function filtrarAccesosTem() {
  const est = document.getElementById('filtroAccesoEst').value;
  const datos = est ? _accesosTempData.filter(s => s.estado === est) : _accesosTempData;
  renderAccesosTem(datos);
}

function renderAccesosTem(data) {
  const tb = document.getElementById('tbAccesosTem');
  if (!tb) return;
  if (!data || !data.length) {
    tb.innerHTML = '<tr><td colspan="7" class="empty">Sin solicitudes de acceso</td></tr>';
    return;
  }
  if (data[0]) console.log('[DEBUG AccesosTem] Primera solicitud:', JSON.stringify(data[0], null, 2));
  tb.innerHTML = data.map(s => {
    const est = (s.estado || 'PENDIENTE').trim().toUpperCase();
    const colorEst = est === 'APROBADO' ? '#16a34a' : est === 'RECHAZADO' ? '#dc2626' : '#f59e0b';
    const bgEst    = est === 'APROBADO' ? '#f0fdf4'  : est === 'RECHAZADO' ? '#fef2f2'  : '#fffbeb';
    let accionHtml;
    if (est === 'PENDIENTE') {
      const hDef = s.horas_solicitadas || 2;
      accionHtml = `<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
        <select id="horasAcc_${s.fila}" style="padding:3px 6px;border:1.5px solid #cbd5e1;border-radius:5px;font-size:11px">
          <option value="1"${hDef==1?' selected':''}>1h</option>
          <option value="2"${hDef==2?' selected':''}>2h</option>
          <option value="4"${hDef==4?' selected':''}>4h</option>
          <option value="6"${hDef==6?' selected':''}>6h</option>
          <option value="8"${hDef==8?' selected':''}>8h</option>
        </select>
        <button data-fila="${s.fila}" data-dec="APROBADO"
          onclick="aprobarAccesoTemporal(${s.fila},'APROBADO','${s.usuario}',document.getElementById('horasAcc_${s.fila}').value)"
          style="padding:4px 10px;background:#dcfce7;border:none;border-radius:5px;font-size:11px;cursor:pointer;font-weight:700;color:#166534">✅ Aprobar</button>
        <button data-fila="${s.fila}" data-dec="RECHAZADO"
          onclick="aprobarAccesoTemporal(${s.fila},'RECHAZADO','${s.usuario}')"
          style="padding:4px 10px;background:#fee2e2;border:none;border-radius:5px;font-size:11px;cursor:pointer;font-weight:700;color:#991b1b">❌ Rechazar</button>
      </div>`;
    } else if (est === 'APROBADO' && s.hora_fin) {
      accionHtml = `<span style="font-size:11px;color:#16a34a;font-weight:700">✅ Hasta ${s.hora_fin}</span>`;
    } else {
      accionHtml = `<span style="font-size:10px;color:#64748b">—</span>`;
    }
    return `<tr style="background:${bgEst}">
      <td style="font-size:11px">${s.fecha||'—'}</td>
      <td style="font-weight:700">${s.usuario||'—'}</td>
      <td>${s.nombre||'—'}</td>
      <td style="max-width:200px;font-size:11px">${s.motivo||'—'}</td>
      <td style="text-align:center">${s.horas_solicitadas > 0 ? s.horas_solicitadas + 'h' : (s.horas_solicitadas || '—')}</td>
      <td><span style="font-size:10px;font-weight:700;color:${colorEst}">${est}</span></td>
      <td>${accionHtml}</td>
    </tr>`;
  }).join('');
}

async function aprobarAccesoTemporal(fila, decision, usuario, horas) {
  if (decision === 'RECHAZADO' && !await appConfirm(`¿Rechazar la solicitud de acceso de ${usuario}?`)) return;
  const btn = document.querySelector(`button[data-fila="${fila}"][data-dec="${decision}"]`);
  if (btn) { btn.disabled = true; btn.textContent = '⏳...'; }
  try {
    const body = { action: 'resolverAccesoTemporal', fila, usuario, decision, aprobado_por: USER.usuario };
    if (horas) body.horas = horas;
    const d = await apiPost(body);
    if (d.success) {
      const msg = decision === 'APROBADO'
        ? '✅ Acceso otorgado' + ((d.hora_fin || d.hastaHora) ? ' hasta las ' + (d.hora_fin || d.hastaHora) : '')
        : '❌ Acceso rechazado';
      mostrarToast(msg);
      _accesosTempData = [];
      await cargarAccesosTem(true);
    } else {
      mostrarToast('❌ Error: ' + (d.error||''), 'error');
      if (btn) { btn.disabled = false; btn.textContent = decision === 'APROBADO' ? '✅ Aprobar' : '❌ Rechazar'; }
    }
  } catch(e) {
    mostrarToast('❌ Error de conexión', 'error');
    if (btn) { btn.disabled = false; btn.textContent = decision === 'APROBADO' ? '✅ Aprobar' : '❌ Rechazar'; }
  }
}

async function cargarBadgeSolicitudes() {
  try {
    const [dEdit, dAcc] = await Promise.all([
      apiGet({ action: 'getSolicitudes', estado: 'PENDIENTE' }),
      apiGet({ action: 'getSolicitudesAcceso', estado: 'PENDIENTE' })
    ]);
    const nEdit = (dEdit.success && dEdit.data) ? dEdit.data.length : 0;
    const nAcc  = (dAcc.success  && dAcc.data)  ? dAcc.data.length  : 0;
    const total = nEdit + nAcc;
    // Badge principal en el nav
    const badgeNav = document.getElementById('badgeSol');
    if (badgeNav) { badgeNav.textContent = total; badgeNav.style.display = total > 0 ? '' : 'none'; }
    // Badges por pestaña
    const bEdit = document.getElementById('badgeSolEdicion');
    if (bEdit) { bEdit.textContent = nEdit; bEdit.style.display = nEdit > 0 ? '' : 'none'; }
    const bAcc = document.getElementById('badgeSolAcceso');
    if (bAcc) { bAcc.textContent = nAcc; bAcc.style.display = nAcc > 0 ? '' : 'none'; }
    cargarBadgeMantenimiento();
  } catch(e) {}
}

async function cargarBadgeMantenimiento(){
  try{
    var _u = JSON.parse(sessionStorage.getItem('user')||'{}');
    var _esAdm = ['administrador','admin','Administrador','ADMINISTRADOR'].indexOf(_u.rol) >= 0;
    if(!_esAdm) return;
    var d = await apiGet({ action: 'listarSolicitudesMantenimiento' });
    var arr = (d && d.data) ? d.data : [];
    var pend = arr.filter(function(s){ return String(s.estado||'PENDIENTE').toUpperCase()==='PENDIENTE'; }).length;
    var badge = document.getElementById('badgeMant');
    if(badge){ badge.textContent = pend; badge.style.display = pend > 0 ? '' : 'none'; }
  }catch(e){}
}

function actualizarBadgeSolicitudes() {
  const nAcc = _accesosTempData.filter(s => s.estado === 'PENDIENTE').length;
  const bAcc = document.getElementById('badgeSolAcceso');
  if (bAcc) { bAcc.textContent = nAcc; bAcc.style.display = nAcc > 0 ? '' : 'none'; }
    cargarBadgeMantenimiento();
}

// Exponer en scope global para onclick inline en HTML dinámico
window.switchTabSolicitudes   = switchTabSolicitudes;
window.cargarAccesosTem       = cargarAccesosTem;
window.filtrarAccesosTem      = filtrarAccesosTem;
window.renderAccesosTem       = renderAccesosTem;
window.aprobarAccesoTemporal  = aprobarAccesoTemporal;

async function cargarFusiones(forzar=false) {
  if (!forzar && CACHE.fusiones) {
    _fusionesData = CACHE.fusiones;
    renderFusiones(_fusionesData);
    setTimeout(() => {
      poblarSupFusiones(_fusionesData);
      actualizarStatsFusiones(_fusionesData);
    }, 0);
    return;
  }
  document.getElementById('tbFusiones').innerHTML = '<tr><td colspan="9" class="empty">⏳ Cargando...</td></tr>';
  try {
    const d = await apiGet({action:'getFusiones', usuario: ROLES_ADMIN.includes(USER.rol)||ROLES_ADMIN2.includes(USER.rol)?'TODOS':USER.nombre||USER.email});
    if(d.success && d.data) {
      _fusionesData = d.data;
      CACHE.fusiones = d.data;
      renderFusiones(_fusionesData);
      setTimeout(() => {
        poblarSupFusiones(_fusionesData);
        actualizarStatsFusiones(_fusionesData);
      }, 0);
    } else {
      document.getElementById('tbFusiones').innerHTML = '<tr><td colspan="9" class="empty">❌ ' + (d.error || 'Error al cargar fusiones') + '</td></tr>';
    }
  } catch(e) {
    document.getElementById('tbFusiones').innerHTML = '<tr><td colspan="9" class="empty">❌ Error de conexión</td></tr>';
    console.error('cargarFusiones:', e);
  }
}

function poblarSupFusiones(data) {
  const sel = document.getElementById('fFusionSup');
  if(!sel) return;
  const sups = [...new Set(data.map(r=>r.supervisor).filter(Boolean))].sort();
  while(sel.options.length > 1) sel.remove(1);
  sups.forEach(s => { const o=document.createElement('option'); o.value=s; o.textContent=s; sel.appendChild(o); });
}

function renderFusiones(data) {
  window._fusFiltradas = data;
  const tb = document.getElementById('tbFusiones');
  if(!data || !data.length){ tb.innerHTML='<tr><td colspan="9" class="empty">Sin registros</td></tr>'; return; }
  const esAdminF = ROLES_ADMIN.includes(USER.rol) || ROLES_ADMIN2.includes(USER.rol);
  const miNombreF = String(USER.nombre || USER.usuario || '').toLowerCase();
  tb.innerHTML = data.map((r,i) => {
    const estColor = r.estado==='Validado'?'#16a34a':r.estado==='Observado'?'#dc2626':'#f59e0b';
    const fotos = [r.foto1,r.foto2,r.foto3].filter(Boolean);
    const rNoms = String(r.ruta_origen||'').split('|').map(s=>s.trim()).filter(Boolean);
    const rCods = String(r.codigo_origen||'').split('|').map(s=>s.trim());
    const rutasHtml = rNoms.length
      ? rNoms.map((n,j)=>`${n} <span style="font-size:10px;color:#94a3b8">cod.${rCods[j]||''}</span>`).join('<br>')
      : '—';
    const puedeEditarF = esAdminF || String(r.usuario||'').toLowerCase().includes(miNombreF.split(' ')[0]);
    return `<tr>
      <td>${i+1}</td>
      <td>${r.fecha||''}</td>
      <td>${r.sector||''}</td>
      <td style="font-size:11px">${r.supervisor||''}</td>
      <td style="font-size:11px">${rutasHtml}</td>
      <td style="text-align:center;font-weight:700">${r.total_trab||''}</td>
      <td style="font-size:11px">${escH(r.motivo)}</td>
      <td><span style="background:${estColor}20;color:${estColor};padding:3px 8px;border-radius:20px;font-size:11px;font-weight:700">${r.estado||'Pendiente'}</span></td>
      <td style="display:flex;gap:4px;flex-wrap:wrap">
        <button onclick="verFusion(${i})" style="background:#0a2463;color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">👁️ Ver${fotos.length?' 📷'+fotos.length:''}</button>
        ${puedeEditarF ? `<button onclick="editarFusion(${i})" style="background:#d97706;color:#fff;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">✏️ Editar</button>` : ''}
      </td>
    </tr>`;
  }).join('');
}

function actualizarStatsFusiones(data) {
  document.getElementById('sfTotal').textContent       = data.length;
  document.getElementById('sfEnProceso').textContent   = data.filter(r=>['Pendiente','EN PROCESO'].includes(r.estado)).length;
  document.getElementById('sfTrabajadores').textContent= data.reduce((a,r)=>a+(parseInt(r.total_trab)||0),0);
  const sectores = new Set(data.map(r=>r.sector).filter(Boolean));
  document.getElementById('sfSectores').textContent    = sectores.size;
}

function filtrarFusiones() {
  const sup      = document.getElementById('fFusionSup')?.value || '';
  const est      = document.getElementById('fFusionEstado')?.value || '';
  const desde    = document.getElementById('fFusionFechaDesde')?.value || '';
  const hasta    = document.getElementById('fFusionFechaHasta')?.value || '';
  const fil = _fusionesData.filter(r => {
    if(sup  && String(r.supervisor||'') !== sup) return false;
    if(est  && r.estado !== est) return false;
    if(desde || hasta) {
      // Normalizar fecha del registro (puede venir como Date o string)
      let fStr = '';
      if(r.fecha instanceof Date) {
        fStr = r.fecha.toISOString().substring(0,10);
      } else {
        fStr = String(r.fecha||'').substring(0,10);
      }
      if(desde && fStr < desde) return false;
      if(hasta && fStr > hasta) return false;
    }
    return true;
  });
  window._fusFiltradas = fil;
  actualizarStatsFusiones(fil);
  renderFusiones(fil);
}

function verFotosFusion(idx) {
  const r = (window._fusFiltradas || _fusionesData)[idx];
  const fotos = [r.foto1,r.foto2,r.foto3].filter(Boolean);
  fotos.forEach((url,i) => window.open(url,'_blank'));
}

// ⭐ Modal "Ver": descripción completa + galería de imágenes desde Azure
function verFusion(idx) {
  const r = (window._fusFiltradas || _fusionesData)[idx];
  if (!r) return;
  const esc = s => String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const estColor = r.estado==='Validado'?'#16a34a':r.estado==='Observado'?'#dc2626':'#f59e0b';

  const oNoms = String(r.ruta_origen||'').split('|').map(s=>s.trim()).filter(Boolean);
  const oCods = String(r.codigo_origen||'').split('|').map(s=>s.trim());
  const origenHtml = oNoms.length
    ? oNoms.map((n,j)=>`<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:7px;padding:7px 10px;margin-bottom:5px;font-size:12px">🚌 <b>${esc(n)}</b> — Código: <b>${esc(oCods[j]||'—')}</b></div>`).join('')
    : '<span style="color:#94a3b8">—</span>';

  const dests = [1,2,3].map(n => ({
    ruta: r['ruta'+n] ?? r['ruta_destino'+n] ?? '',
    cod:  r['codigo'+n] ?? r['codigo_destino'+n] ?? '',
    per:  r['personal'+n] ?? r['personal_destino'+n] ?? ''
  })).filter(d => String(d.ruta).trim());
  const destinoHtml = dests.length
    ? dests.map(d=>`<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:7px;padding:7px 10px;margin-bottom:5px;font-size:12px">🔀 <b>${esc(d.ruta)}</b> — Código: <b>${esc(d.cod||'—')}</b> — Personal: <b>${esc(d.per||'0')}</b></div>`).join('')
    : '<span style="color:#94a3b8">—</span>';

  const campo = (l,v) => `<div style="background:#f8fafc;border-radius:7px;padding:7px 10px"><div style="font-size:10px;color:#64748b;font-weight:700">${l}</div><div style="font-size:12.5px;font-weight:600;color:#0b1e45">${esc(v)||'—'}</div></div>`;

  const fotos = [r.foto1,r.foto2,r.foto3].filter(Boolean);
  const fotosHtml = fotos.length
    ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">` +
      fotos.map((u,j)=>`<a href="${u}" target="_blank" title="Abrir foto ${j+1} en tamaño completo"><img src="${u}" alt="Evidencia ${j+1}" style="width:100%;height:130px;object-fit:cover;border-radius:8px;border:2px solid #e2e8f0;cursor:zoom-in" loading="lazy" onerror="this.parentElement.innerHTML='<div style=&quot;padding:20px;font-size:11px;color:#94a3b8;text-align:center&quot;>⚠️ No se pudo cargar</div>'"></a>`).join('') +
      `</div>`
    : '<div style="color:#94a3b8;font-size:12px">Sin fotos de evidencia</div>';

  document.getElementById('vfusBody').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <div style="font-size:13px;font-weight:800;color:#0b1e45">${esc(r.id||'')} — ${esc(r.fecha||'')} ${esc(r.hora||'')}</div>
      <span style="background:${estColor}20;color:${estColor};padding:4px 12px;border-radius:20px;font-size:12px;font-weight:800">${esc(r.estado||'Pendiente')}</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
      ${campo('Sector', r.sector)}
      ${campo('Supervisor responsable', r.supervisor)}
      ${campo('Buses fusionados', r.cantBuses ?? r.cant_buses)}
      ${campo('Total trabajadores', r.total_trab)}
      ${campo('¿Hubo reemplazo?', r.reemplazo)}
      ${campo('Registrado por', r.usuario)}
      ${String(r.reemplazo||'').toLowerCase().startsWith('s') ? campo('Reemplazante', r.reemplazante) : ''}
      ${String(r.reemplazo||'').toLowerCase().startsWith('s') ? campo('Reemplazado', r.reemplazado) : ''}
    </div>
    <div style="margin-top:12px"><div style="font-size:11px;font-weight:800;color:#9a3412;margin-bottom:6px">RUTAS DE ORIGEN (FUSIONADAS)</div>${origenHtml}</div>
    <div style="margin-top:10px"><div style="font-size:11px;font-weight:800;color:#166534;margin-bottom:6px">DISTRIBUCIÓN A RUTAS DESTINO</div>${destinoHtml}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
      ${campo('Motivo', r.motivo)}
      ${campo('Observaciones', r.observaciones)}
    </div>
    <div style="margin-top:14px"><div style="font-size:11px;font-weight:800;color:#0b1e45;margin-bottom:8px">📷 EVIDENCIA FOTOGRÁFICA (${fotos.length})</div>${fotosHtml}</div>`;
  abrir('mVerFusion');
}

// ⭐ Editar: precarga el formulario y cambia a modo updateFusion
function editarFusion(idx) {
  const r = (window._fusFiltradas || _fusionesData)[idx];
  if (!r) return;
  limpiarFormFusion();
  _fusionEditandoId = r.id || '';
  _fusionEditandoFotos = [r.foto1||'', r.foto2||'', r.foto3||''];

  _svf('fSector', r.sector||'');
  autoSupervisor();
  if (!document.getElementById('fSupervisorAuto').value) _svf('fSupervisorAuto', r.supervisor||'');
  _svf('fCantBuses', r.cantBuses ?? r.cant_buses ?? '');
  _svf('fTotalTrab', r.total_trab||'');
  _svf('fObservaciones', r.observaciones||'');

  const selMot = document.getElementById('fMotivo');
  const motVal = String(r.motivo||'');
  if (selMot) {
    const existe = [...selMot.options].some(o => o.value === motVal || o.textContent === motVal);
    if (existe) { selMot.value = motVal; }
    else if (motVal) { selMot.value = 'Otro'; _svf('fMotivoOtro', motVal); }
    toggleMotivoOtro();
  }

  const esSi = String(r.reemplazo||'').toLowerCase().startsWith('s');
  const radio = document.querySelector('input[name="fReemplazo"][value="' + (esSi?'Sí':'No') + '"]');
  if (radio) radio.checked = true;
  toggleReemplazo();
  if (esSi) { _svf('fReemplazante', r.reemplazante||''); _svf('fReemplazado', r.reemplazado||''); }

  const oNoms = String(r.ruta_origen||'').split('|').map(s=>s.trim()).filter(Boolean);
  const oCods = String(r.codigo_origen||'').split('|').map(s=>s.trim());
  const cantO = Math.min(4, Math.max(1, oNoms.length));
  _svf('fCantRutasOrigen', String(cantO));
  generarRutasOrigen(oNoms.map((n,j)=>({nombre:n, codigo:oCods[j]||''})));

  const dests = [1,2,3].map(n => ({
    ruta: r['ruta'+n] ?? r['ruta_destino'+n] ?? '',
    cod:  r['codigo'+n] ?? r['codigo_destino'+n] ?? '',
    per:  r['personal'+n] ?? r['personal_destino'+n] ?? ''
  })).filter(d => String(d.ruta).trim());
  const cont = document.getElementById('contenedorRutas');
  while (cont.querySelectorAll('.fila-ruta').length > Math.max(1, dests.length)) {
    cont.querySelectorAll('.fila-ruta')[cont.querySelectorAll('.fila-ruta').length-1].remove();
  }
  while (cont.querySelectorAll('.fila-ruta').length < dests.length) agregarRuta();
  cont.querySelectorAll('.fila-ruta').forEach((f,j) => {
    if (!dests[j]) return;
    f.querySelector('.rNombre').value   = dests[j].ruta;
    f.querySelector('.rCodigo').value   = dests[j].cod;
    f.querySelector('.rPersonal').value = dests[j].per;
  });
  validarDistribucion();

  [['fFoto1Msg',0],['fFoto2Msg',1],['fFoto3Msg',2]].forEach(([id,j]) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = _fusionEditandoFotos[j]
      ? '📎 <a href="'+_fusionEditandoFotos[j]+'" target="_blank" style="color:#2563eb">Foto actual</a> (sube una nueva para reemplazarla)'
      : '';
  });

  const titF = document.querySelector('#mFusion .modal > div:first-child span:first-child');
  if (titF) titF.textContent = '✏️ Editar Fusión ' + _fusionEditandoId;
  const btnF = document.getElementById('btnGuardarFusion');
  if (btnF) btnF.textContent = '💾 Guardar Cambios';
  abrir('mFusion');
}

// ══════════════════ FIN FUSIONES ══════════════════

const ROLES_ADMIN   = ['administrador','Administrador'];
const ROLES_ADMIN2  = ['administrador 01','administrador 02','Administrador 01','Administrador 02'];
// Lista blanca de usuarios autorizados a eliminar visitas (espejo de codigo.gs).
// Si se modifica aquí, actualizar también ADMINS_ELIMINAR_VISITA en backend/gas/codigo.gs
/* _ADMINS_REMUNERACIONES_V1 (21-ago-2026): nuevos administradores de
   Remuneraciones. Salen ovilela y jchavez, que ya no son administradores. */
const ADMINS_ELIMINAR_VISITA = ['jtimoteo', 'mportocarrero', 'jfernandez', 'lcovenas'];
const ROLES_SUP     = ['supervisor','Supervisor'];
const ROLES_VER_TODO = ['administrador','administrador 01','administrador 02','Administrador','Administrador 01','Administrador 02','coordinador','Coordinador','jefa_rl','Jefa_rl'];

const CARGOS_USUARIOS = {
  'jtimoteo':   'Coordinador de Relaciones Laborales',
  'mportocarrero': 'Coordinador de Remuneraciones',
  'jfernandez':    'Asistente de Remuneraciones',
  'lcovenas':      'Subgerente de Personas',
  'ovilela':    'Jefa de Relaciones Laborales',
  'jchavez':    'Coordinador de Relaciones Laborales',
  'ptamayo':    'Supervisor de Gestion Humana',
  'atineo':     'Supervisor de Gestion Humana',
  'fpulache':   'Supervisor de Gestion Humana',
  'yluzon':     'Supervisor de Gestion Humana',
  'lpalacios':  'Supervisor de Gestion Humana',   /* _LISTAS_V2 (10-nov-2026) */
  'sviera':     'Supervisor de Gestion Humana',
  'ecastro':    'Supervisor de Gestion Humana',
  'almartinez': 'Supervisor de Gestion Humana',
  'fzapata':    'Supervisor de Gestion Humana',
  'rmolero':    'Supervisor de Gestion Humana',
  'mmechato':   'Asistente de Relaciones Laborales',
  'smiranda':   'Asistente de Relaciones Laborales',
  'javendaño':  'Digitador',
  'dquispe':    'Digitador',
  'jsiancas':   'Asistente de Relaciones Laborales'
};

// ════════════════════════════════════════════════════════════
// RESTRICCIÓN DE HORARIO — Solo aplica a supervisores
// Turno Normal:      T.Baja Lun-Vie 05:30-17:00 | T.Alta Lun-Vie 05:30-15:40 Sáb 05:30-13:00
// Turno Planta RAPEL (rmolero, javendano): 24h excepto 23:00-00:00
// Admins / coordinador / jefa_rl: sin restricción
// ════════════════════════════════════════════════════════════
function verificarHorarioRegistro() {
  // Admins, coordinador, jefa_rl: sin restricción
  if (!ROLES_SUP.includes(USER.rol)) return { permitido: true };

  const ahora = new Date();
  const mes   = ahora.getMonth() + 1; // 1-12
  const dia   = ahora.getDate();
  const dow   = ahora.getDay();       // 0=Dom 1=Lun … 6=Sáb
  const h     = ahora.getHours() + ahora.getMinutes() / 60;
  const usr   = (USER.usuario || '').toLowerCase();

  // ── Turno Planta RAPEL: rmolero, javendano ──────────────────
  if (usr === 'rmolero' || usr === 'javendano') {
    // Bloqueado solo 23:00 – 00:00 (1 hora de cierre)
    if (h >= 23) {
      return {
        permitido: false,
        mensaje: '⏰ Registro no disponible en este momento.\nTurno Planta RAPEL S.A.C: bloqueado entre 23:00 y 00:00.'
      };
    }
    return { permitido: true };
  }

  // ── Turno Normal: resto de supervisores ──────────────────────
  const esAlta = mes > 6 || (mes === 6 && dia >= 27);

  const horarioBaja  = 'Horario: Lunes a Viernes 05:30 – 17:00 (Temporada Baja)';
  const horarioAlta  = 'Horario: Lun-Vie 05:30 – 15:40 · Sábado 05:30 – 13:00 (Temporada Alta)';
  const horarioTexto = esAlta ? horarioAlta : horarioBaja;
  const base = '⏰ El registro de atenciones no está disponible fuera del horario de trabajo.\n';

  if (!esAlta) {
    // Temporada baja: solo Lun-Vie 05:30-17:00
    if (dow === 0 || dow === 6)
      return { permitido: false, mensaje: base + horarioTexto };
    if (h < 5.5 || h >= 17)
      return { permitido: false, mensaje: base + horarioTexto };
  } else {
    // Temporada alta
    if (dow === 0)
      return { permitido: false, mensaje: base + horarioTexto };
    if (dow === 6) {
      // Sábado 05:30-13:00
      if (h < 5.5 || h >= 13)
        return { permitido: false, mensaje: base + horarioTexto };
    } else {
      // Lun-Vie 05:30-15:40
      if (h < 5.5 || h >= 15 + 40/60)
        return { permitido: false, mensaje: base + horarioTexto };
    }
  }
  return { permitido: true };
}

function mostrarAlertaHorario(msg) {
  let a = document.getElementById('_alertaHorario');
  if (!a) {
    a = document.createElement('div');
    a.id = '_alertaHorario';
    a.style.cssText = 'position:fixed;top:70px;left:50%;transform:translateX(-50%);background:#fef2f2;border:2px solid #dc2626;border-radius:12px;padding:18px 28px;font-size:13px;font-weight:600;color:#991b1b;z-index:9999;box-shadow:0 4px 24px rgba(220,38,38,.2);max-width:92vw;text-align:center;line-height:1.6';
    document.body.appendChild(a);
  }
  const clave = '_acceso_' + (typeof hoy === 'function' ? hoy() : new Date().toISOString().slice(0,10));
  const yaEnviado = sessionStorage.getItem(clave);
  const extra = yaEnviado
    ? `<div style="margin-top:10px;font-size:11px;color:#16a34a;font-weight:600">⏳ Solicitud enviada — espera autorización de Joel.</div>`
    : `<button onclick="solicitarAccesoTemporal()" style="margin-top:10px;padding:7px 18px;background:#dc2626;color:#fff;border:none;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;display:block;margin-left:auto;margin-right:auto">📲 Solicitar acceso temporal</button>`;
  a.innerHTML = `<div>${msg.replace(/\n/g,'<br>')}</div>${extra}`;
  a.style.display = 'block';
  clearTimeout(a._to);
  a._to = setTimeout(() => a.style.display = 'none', 10000);
}

// ── Historial de cambios en atenciones (localStorage) ──
function _logCambioAt(nro, cambios) {
  if (!cambios || !cambios.length) return;
  let log = [];
  try { log = JSON.parse(localStorage.getItem('at_historial') || '[]'); } catch(e) {}
  log.unshift({ nro: String(nro), ts: new Date().toLocaleString('es-PE'), usuario: USER.nombre || USER.usuario, cambios });
  if (log.length > 300) log = log.slice(0, 300);
  localStorage.setItem('at_historial', JSON.stringify(log));
}

function _getHistorialAt(nro) {
  let log = [];
  try { log = JSON.parse(localStorage.getItem('at_historial') || '[]'); } catch(e) {}
  return log.filter(e => e.nro === String(nro));
}

function verHistorialAt(nro) {
  const panel = document.getElementById('detHistorialPanel');
  if (!panel) return;
  if (panel.style.display !== 'none') { panel.style.display = 'none'; return; }
  const hist = _getHistorialAt(nro);
  if (!hist.length) {
    panel.innerHTML = '<p style="color:#64748b;text-align:center;padding:6px 0">Sin historial de cambios registrado en este dispositivo.</p>';
  } else {
    panel.innerHTML = hist.map(e =>
      `<div style="border-bottom:1px solid #e2e8f0;padding:7px 0">
        <div style="font-weight:700;color:#0b1e45">${e.ts} · <span style="color:#64748b">${e.usuario}</span></div>
        ${e.cambios.map(c => `<div style="margin-top:2px">· <b>${c.campo}</b>: <span style="color:#dc2626">"${c.anterior}"</span> → <span style="color:#16a34a">"${c.nuevo}"</span></div>`).join('')}
      </div>`
    ).join('');
  }
  panel.style.display = 'block';
}

function solicitarAccesoTemporal() {
  const clave = '_acceso_' + (typeof hoy === 'function' ? hoy() : new Date().toISOString().slice(0,10));
  if (sessionStorage.getItem(clave)) {
    mostrarToast('⏳ Ya enviaste una solicitud. Joel te contactará pronto.', '');
    return;
  }
  const ahora = new Date().toLocaleTimeString('es-PE', {hour:'2-digit', minute:'2-digit'});
  const nombre = USER.nombre || USER.usuario || 'Supervisor';
  const texto = `Hola Joel, soy *${nombre}* y necesito acceso temporal al sistema RL fuera de horario (${ahora}). ¿Puede autorizarme?`;
  window.open('https://wa.me/51960853224?text=' + encodeURIComponent(texto), '_blank');
  sessionStorage.setItem(clave, JSON.stringify({supervisor: nombre, hora: ahora, estado: 'pendiente'}));
  const a = document.getElementById('_alertaHorario');
  if (a) {
    a.innerHTML = '<div>✅ Solicitud enviada a Joel Timoteo.</div><div style="font-size:12px;margin-top:6px;font-weight:400">⏳ Espera autorización vía WhatsApp.</div>';
    clearTimeout(a._to);
    a._to = setTimeout(() => a.style.display = 'none', 8000);
  }
}

// verInformeGuardado (movido del fragmento suelto)
async function verInformeGuardado(idx) {
  window._verInformeIdx = idx;
  const v = (window._visitasData || [])[idx];
  if(!v) { mostrarToast('❌ No se encontraron datos del informe.', 'error'); return; }

  // Asegurar logo Unifrutti cargado antes de generar
  await _cargarLogoBase64();

  // Reconstruir el informe con el mismo formato del original usando generarHTMLInforme
  const logo = v.empresa === 'RAPEL' ? LOGO_RAPEL : LOGO_VERFRUT;
  const html = generarHTMLInforme({
    logo,
    empresa:      v.empresa      || '',
    sup:          v.supervisor   || '',
    dni:          v.dni          || '',
    correo:       v.correo       || '',
    fundo:        v.fundo        || v.sector || '',
    punto:        v.punto        || '',
    fi:           v.fecha_inicio || '',
    ff:           v.fecha_fin    || '',
    semana:       v.semana       || '',
    fechaInf:     v.fecha_informe|| '',
    paraNombre:   v.para         || '',
    paraCargo:    '',
    asunto:       v.asunto       || '',
    desarrollo:   v.desarrollo   || '',
    rutas:        v.rutas        || '',
    acciones:     v.acciones     || '',
    compromisos:  v.compromisos  || '',
    observaciones:v.observaciones|| '',
    motivo:       v.motivo_retraso|| '',
    fotos:        []  // las fotos no se persisten en Sheets
  });

  document.getElementById('informeVistaPrevia').innerHTML = html;

  // Resetear estado del panel Azure
  const msgAzure = document.getElementById('azureInformeMsg');
  if (msgAzure) { msgAzure.textContent = ''; msgAzure.style.display = 'none'; }
  const btnGuardar = document.getElementById('btnGuardarAzure');
  if (btnGuardar) { btnGuardar.disabled = false; btnGuardar.textContent = '💾 Guardar en Supabase'; }

  // Si ya existe enlace (Azure o Drive), mostrar botón directamente
  const enlaceExistente = v.enlace_azure || v.enlace_informe || '';
  const enlaceResuelto  = _resolverUrlDoc(enlaceExistente);
  const btnVer = document.getElementById('btnVerAzure');
  if (btnVer) {
    if (enlaceResuelto) {
      console.log('[verInformeGuardado] enlace existente:', enlaceExistente, '| resuelto:', enlaceResuelto);
      btnVer.href = '#';
      btnVer.onclick = function(e) { e.preventDefault(); window.open(enlaceResuelto, '_blank'); };
      btnVer.style.display = 'inline-flex';
    } else {
      btnVer.href = '#';
      btnVer.onclick = null;
      btnVer.style.display = 'none';
    }
  }

  abrir('mVerInforme');
}

async function guardarInformeEnAzure() {
  const idx = window._verInformeIdx;
  const v   = idx !== undefined ? (window._visitasData || [])[idx] : null;

  const msgEl     = document.getElementById('azureInformeMsg');
  const btnGuardar = document.getElementById('btnGuardarAzure');
  const setMsg = (txt, color) => {
    if (msgEl) { msgEl.innerHTML = txt; msgEl.style.color = color || '#64748b'; msgEl.style.display = 'block'; }
  };

  if (btnGuardar) { btnGuardar.disabled = true; btnGuardar.textContent = '⏳ Subiendo...'; }

  console.log('[Supabase] Iniciando subida de informe...');
  console.log('[Supabase] Elemento informe:', document.getElementById('informeVistaPrevia'));
  console.log('[Supabase] currentVisita:', typeof v !== 'undefined' ? v : 'NO DEFINIDA');

  try {
    const contenido = document.getElementById('informeVistaPrevia').innerHTML;
    if (!contenido || !contenido.trim()) {
      setMsg('❌ No hay informe renderizado para guardar.', '#dc2626');
      return;
    }

    // Construir documento HTML completo con UTF-8
    const htmlDoc = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">` +
      `<title>Informe Visita Campo</title></head>` +
      `<body style="font-family:Arial,sans-serif;max-width:820px;margin:0 auto;padding:20px">` +
      contenido + `</body></html>`;

    // Nombre estandarizado por N° de visita: garantiza que al re-subir un
    // informe editado el blob se sobreescriba (PUT con mismo path) en vez
    // de generar un duplicado con sufijo de supervisor.
    const nro           = v ? (v.nro || '') : '';
    const nombreArchivo = nro
      ? 'informe_visita_' + nro + '.html'
      : 'informe_visita_sin_nro_' + Date.now() + '.html';

    // Crear File desde Blob
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const file = new File([blob], nombreArchivo, { type: 'text/html' });

    const meta = {
      usuario: USER.usuario || '',
      empresa: v ? (v.empresa || USER.empresa || '') : (USER.empresa || '')
    };

    console.log('[Supabase] HTML length:', htmlDoc.length);
    console.log('[Supabase] File creado:', file.name, file.size, file.type);

    setMsg('⏳ Subiendo informe...', '#f59e0b');

    const resultado = await _subirViaBackend(file, 'visitas-campo', {
      modulo:   'visitas',
      visitaId: String(nro),
      usuario:  meta.usuario,
      empresa:  meta.empresa
    });

    if (!resultado) {
      setMsg('❌ No se pudo subir el informe. Revisa la consola para más detalles.', '#dc2626');
      return;
    }

    // Guardar URL limpia en el objeto en memoria para "Ver en Azure"
    if (v) v.enlace_azure = resultado.url;

    // Mostrar éxito con enlace
    setMsg('✅ Guardado en Supabase: <a href="' + resultado.url + '" target="_blank" ' +
      'style="color:#0b1e45;text-decoration:underline;font-weight:700">📎 Abrir informe</a>', '#16a34a');

    // Mostrar botón "Ver en Azure"
    const btnVer = document.getElementById('btnVerAzure');
    if (btnVer) {
      btnVer.href = '#';
      btnVer.onclick = function(e) { e.preventDefault(); window.open(resultado.url, '_blank'); };
      btnVer.style.display = 'inline-flex';
    }

  } catch(err) {
    setMsg('❌ Error inesperado: ' + err.message, '#dc2626');
    console.error('[guardarInformeEnSupabase]', err);
  } finally {
    if (btnGuardar) { btnGuardar.disabled = false; btnGuardar.textContent = '💾 Guardar en Supabase'; }
  }
}


const API_URL_DEFAULT = 'https://script.google.com/macros/s/AKfycbxZP3UGad-XwRl7sCYmTxeex57b1hEfmqslhe5x0IOzzvpbEbM4VYFR2d52b_YMB1lyyA/exec';

// Azure Functions: búsqueda rápida de trabajador por DNI (reemplaza GAS para DNI exacto)
const AZURE_FN_BASE = 'https://rl-fn-verfrut.azurewebsites.net/api';

// ── JWT: adjuntar Authorization a toda llamada a Azure Functions ──
(function(){
  const _fetch = window.fetch;
  window.fetch = function(url, opts){
    try {
      const u = (typeof url === 'string') ? url : (url && url.url) || '';
      if (u.includes('azurewebsites.net/api')) {
        const tk = sessionStorage.getItem('rl_token');
        if (tk) {
          opts = opts || {};
          opts.headers = Object.assign({}, opts.headers, { 'Authorization': 'Bearer ' + tk });
        }
      }
    } catch(e) {}
    return _fetch.call(this, url, opts);
  };
})();
        const AZURE_FN_KEY_ATLIST = ''; // function-specific key de atenciones-list (solo lectura GET /atenciones)

/**
 * Busca un trabajador por DNI en Azure SQL.
 * @param {string} dni
 * @param {string} [empresa] - 'RAPEL', 'VERFRUT', o vacío para buscar en ambas
 * @returns {Promise<Object|null>}
 */
async function buscarTrabajadorPorDniAzure(dni, empresa = '') {
  try {
    const url = new URL(AZURE_FN_BASE + '/trabajadores/buscar');
    url.searchParams.set('dni', String(dni).trim());
    if (empresa) url.searchParams.set('empresa', empresa);
    const t0 = performance.now();
    /* _DNI_RESPALDO_V1 (23-set): reloj propio de 12 s (Azure en frio tarda ~7-10 s) */
    const _ctrlDni = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const _relojDni = setTimeout(function () { try { _ctrlDni && _ctrlDni.abort(); } catch (e) {} }, 12000);
    let resp;
    try { resp = await fetch(url.toString(), _ctrlDni ? { method: 'GET', signal: _ctrlDni.signal } : { method: 'GET' }); }
    finally { clearTimeout(_relojDni); }
    const t1 = performance.now();
    if (resp.status === 404) {
      /* _DNI404_V2 (25-oct-2026): Azure es la base oficial y la hoja de trabajadores se sincroniza al momento
         (_SYNC_AL_CAMBIAR_V1). "No existe" en Azure es definitivo: ya no se vuelve a preguntar a Google (eso
         era lo que demoraba). Solo si Azure FALLA (no responde / error) se usa Google de respaldo. */
      console.log('[Trabajador] DNI ' + dni + ' no encontrado en Supabase (' + Math.round(t1-t0) + 'ms)');
      /* _SEDE_TRAB_V2 (23-nov-2026): el trabajador existe pero es de la otra sede -> aviso claro (el servidor no entrega sus datos) */
      try { const j404 = await resp.json(); if (j404 && j404.otra_sede && typeof window.RLSedeAviso === 'function') window.RLSedeAviso(j404.mensaje); } catch (eSd) {}
      return null;
    }
    if (!resp.ok) throw new Error('HTTP ' + resp.status);

    const data = await resp.json();
    if (data.success && data.trabajadores.length > 0) {
      console.log('[Trabajador] DNI ' + dni + ' encontrado en ' + Math.round(t1-t0) + 'ms');
      return data.trabajadores[0];
    }
    return null;
  } catch (e) {
    console.error('[Trabajador] Error:', e);
    /* _DNI_RESPALDO_V1 (23-set): si Azure no responde, se busca en Google Sheets
       (misma base de trabajadores). Se devuelve con los nombres de campo de Azure
       para que _mapTrabajadorAzureALegado y todos los que llaman sigan igual. */
    try {
      const g = await apiGet({ action: 'buscarTrabajador', q: String(dni).trim(), empresa: empresa || 'AMBAS' });
      if (g && g.success) {
        const d = String(dni).trim();
        const x = (g.data || []).find(function (w) { return String(w.dni || '').trim() === d || ('0' + String(w.dni || '').trim()) === d; });
        console.log('[Trabajador] respaldo Google Sheets: ' + (x ? 'encontrado' : 'no encontrado') + ' DNI ' + d);
        if (!x) return null;
        return { dni: x.dni || d, nombre_completo: x.nombre || '', empresa: x.empresa || '', sexo: x.sexo || '',
                 oficio: x.cargo || '', zona_labor: x.fundo || '', ruta: x.ruta || '', cod: x.codigo || '',
                 fecha_inicio: x.fecha_inicio_periodo || '', fecha_termino: x.fecha_termino_periodo || '', _fuente: 'SHEETS' };
      }
    } catch (e2) { console.error('[Trabajador] respaldo Sheets fallo:', e2); }
    throw new Error('El servidor está lento en este momento. Vuelve a intentar en unos segundos.');
  }
}

/**
 * Mapea un registro Azure (campos crudos del SQL) al formato legado
 * que esperan los callers actuales (campos como `nombre`, `cargo`, `fundo`, etc.).
 * Mantener este mapper para no romper consumidores existentes.
 */
function _mapTrabajadorAzureALegado(a) {
  if (!a) return null;
  const nombre = a.nombre_completo
    || [a.ap_paterno, a.ap_materno, a.nombres].filter(Boolean).join(' ').trim();
  return {
    dni:                    a.dni || '',
    nombre:                 nombre,
    empresa:                a.empresa || a.empresa_origen || '',
    sexo:                   a.sexo || '',
    cargo:                  a.oficio || '',
    fundo:                  a.zona_labor || '',
    fundo_actual:           a.zona_labor || '',
    ruta:                   a.ruta || '',
    codigo:                 a.cod || '',
    celular:                '',
    fecha_inicio_periodo:   a.fecha_inicio || '',
    fecha_termino_periodo:  a.fecha_termino || '',
    cumpleanos:             a.fecha_nacimiento ? String(a.fecha_nacimiento).slice(0, 10) : '',   /* _BUSCAR_AZURE_V1 */
    regimen:                a.tipo_regimen || '',
    _azure_raw:             a
  };
}

// _CONSULTA_DNI_AZURE_V1 - Historial por DNI via Azure SQL (rapido) con fallback a GAS
async function _consultaDNIAzure(dni, anio) {
  const t0 = performance.now();
  const url = AZURE_FN_BASE + '/atenciones/by-dni?dni=' + encodeURIComponent(String(dni).trim()) + '&dias=365';
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  const j = await resp.json();
  if (!j || !j.success) throw new Error((j && j.error) ? j.error : 'respuesta invalida');
  let lista = [].concat(j.en_proceso || [], j.finalizadas_recientes || []);
  const _fld = ['fecha_atencion', 'fecha_inicio_doc', 'fecha_termino_doc'];
  lista.forEach(function(a) { _fld.forEach(function(c) { if (a[c]) a[c] = String(a[c]).slice(0, 10); }); });
  const anioStr = String(anio);
  lista = lista.filter(function(a) { return String(a.fecha_atencion || '').slice(0, 4) === anioStr; });
  if (!lista.length) return null;
  lista.sort(function(a, b) { return String(b.fecha_atencion || '').localeCompare(String(a.fecha_atencion || '')); });
  let trabajador = null;
  try {
    const tr = await buscarTrabajadorPorDniAzure(String(dni).trim(), '');
    if (tr) trabajador = _mapTrabajadorAzureALegado(tr);
  } catch (e) {}
  if (!trabajador) {
    trabajador = { dni: String(dni), nombre: lista[0].nombre || '', empresa: lista[0].empresa || '', cargo: '', fundo: lista[0].fundo || '' };
  }
  console.log('[consultarDNI] Supabase by-dni:', lista.length, 'atenciones (' + Math.round(performance.now() - t0) + 'ms)');
  return { success: true, data: lista, trabajador: trabajador };
}
// Precargar logo como base64 para usar en documentos generados
const _LOGO_URL = 'https://raw.githubusercontent.com/joeltimoteog-bot/sistema-rl-verfrut/main/frontend/images/logo-unifrutti.jpg';
fetch(_LOGO_URL)
  .then(r => r.blob())
  .then(blob => {
    const reader = new FileReader();
    reader.onload = e => { window._logoBase64 = e.target.result; };
    reader.readAsDataURL(blob);
  })
  .catch(() => { window._logoBase64 = null; });

/** Garantiza que window._logoBase64 esté cargado antes de generar el informe.
 *  Si ya está disponible, retorna inmediatamente. Si falló o no cargó, reintenta. */
async function _cargarLogoBase64() {
  if (window._logoBase64) return; // ya disponible
  try {
    const r    = await fetch(_LOGO_URL);
    const blob = await r.blob();
    await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = e => { window._logoBase64 = e.target.result; resolve(); };
      reader.onerror = () => resolve();
      reader.readAsDataURL(blob);
    });
  } catch(e) {
    console.warn('[Logo] No se pudo cargar logo Unifrutti:', e.message);
  }
}

window.onload = async () => {
  // Mover modales al body para evitar problemas con position:fixed
  ['mCaso','mFusion','mVisita','mSolicitud'].forEach(id => {
    const el = document.getElementById(id);
    if(el && el.parentElement !== document.body) document.body.appendChild(el);
  });
  const ud = sessionStorage.getItem('user');
  // Siempre usar la URL del Apps Script — si sessionStorage está vacío, usar la URL hardcodeada
  API = sessionStorage.getItem('api') || API_URL_DEFAULT;
  if (!API || API.trim() === '') API = API_URL_DEFAULT;
  if (!ud) { location.href='../../index.html'; return; }
  USER = JSON.parse(ud);
  const rol = USER.rol || '';

  // Banner de acceso temporal activo
  const _bannerAcceso = sessionStorage.getItem('banner_acceso_temporal');
  if (_bannerAcceso) {
    const _b = document.createElement('div');
    _b.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#16a34a;color:#fff;text-align:center;padding:7px 16px;font-size:12px;font-weight:700;z-index:9998;letter-spacing:.5px';
    _b.textContent = '✅ Acceso temporal activo hasta las ' + _bannerAcceso;
    document.body.prepend(_b);
    setTimeout(() => _b.remove(), 30000);
  }

  document.getElementById('av').textContent  = USER.nombre.charAt(0).toUpperCase();
  document.getElementById('avN').textContent = USER.nombre;
  document.getElementById('avR').textContent = USER.cargo || cap(rol);
  document.getElementById('wN').textContent  = 'BIENVENIDO, ' + USER.nombre.split(' ')[0].toUpperCase();
  document.getElementById('wR').textContent  = cap(rol) + ' · Sistema RL v3.0';
  document.getElementById('tbE').textContent = USER.empresa;
  document.getElementById('tbF').textContent = new Date().toLocaleDateString('es-PE',{weekday:'long',day:'numeric',month:'short',year:'numeric'});
  document.getElementById('at_fec').value = hoy();
  document.getElementById('at_hi').value  = new Date().toTimeString().substring(0,5);
  // Menú según rol
  const esAdmin  = ROLES_ADMIN.includes(rol);
  const esAdmin2 = ROLES_ADMIN2.includes(rol);
  const esSup    = ROLES_SUP.includes(rol);
  // Programador de Almuerzos: visible para admins + smiranda (ANTES de bifurcar admin/supervisor)
  if (['jtimoteo', 'mportocarrero', 'jfernandez', 'lcovenas', 'smiranda'].includes((USER.usuario || '').toLowerCase().trim())) {
    var _na = document.getElementById('navAlmuerzos'); if (_na) _na.style.display='';
  }
  // ⏱️ Acumulación de Horas — acceso básico para usuarios designados (aunque no sean admin).
  // Dentro del módulo, horas.js les muestra SOLO Registrar y Resumen Individual.
  // v2: watchdog — re-aplica la visibilidad cada 2 s por si otra regla lo oculta después.
  if (['dsanchez','lmorales','jsiancas'].includes((USER.usuario || '').toLowerCase().trim())) {
    console.log('[horas-basico] v2 activo para', USER.usuario);
    var _nhMostrar = function(){ var b = document.getElementById('navHoras'); if (b && b.style.display === 'none') b.style.display=''; };
    _nhMostrar();
    setInterval(_nhMostrar, 2000);
  }
  // Botón Inicio: visible para admins, coordinador y jefa_rl
  const rolLower = (rol||'').toLowerCase();
  if (esAdmin || esAdmin2 || rolLower === 'coordinador' || rolLower === 'jefa_rl') {
    document.getElementById('navInicio').style.display='';
  }
  if (esAdmin || esAdmin2) {
    document.getElementById('navAdmSec').style.display='';
    document.getElementById('navEstadisticas').style.display='';
    document.getElementById('navEval360').style.display='';
    document.getElementById('navInventario').style.display='';
    // Acumulación de Horas: solo jtimoteo, ovilela, jchavez
    const _usrHoras = (USER.usuario || '').toLowerCase().trim();
    if (['jtimoteo', 'mportocarrero', 'jfernandez', 'lcovenas'].includes(_usrHoras)) {   /* _LISTAS_V2 (10-nov-2026): sin ovilela ni jchavez */
      document.getElementById('navHoras').style.display='';
    }
    // Cartas de Preaviso: solo jtimoteo, ovilela, jchavez
    if (['jtimoteo', 'mportocarrero', 'jfernandez', 'lcovenas'].includes((USER.usuario || '').toLowerCase().trim())) {
      var _np = document.getElementById('navPreaviso'); if (_np) _np.style.display='';
    }
    document.getElementById('navVisitas').style.display='flex';
  if(ROLES_ADMIN.includes(USER.rol)) {
    document.getElementById('navSolicitudes').style.display='flex';
    if(typeof cargarBadgeSolicitudes === 'function') cargarBadgeSolicitudes();
  }
  document.getElementById('navRes').style.display='';
    if (esAdmin) document.getElementById('navUsr').style.display='';
    // ─── BIENESTAR SOCIAL: visibilidad del boton y restriccion del sidebar ───
    try {
      const _esBienestar = String(USER.sector || '').toUpperCase().trim() === 'BIENESTAR SOCIAL';
      if (esAdmin || ['tvera','lmorales','dreyna','rfigueroa','cbecerra','cbeserra','mmechato','nestrada'].indexOf(String(USER.usuario||'').toLowerCase().trim()) >= 0) {
        const _btnBs = document.getElementById('navBienestar');
        if (_btnBs) _btnBs.style.display = '';
      }
      if (_esBienestar && !esAdmin) {
        // WHITELIST: solo Mi Dashboard, Mis Atenciones, Buscar Trabajador y Consulta por DNI (+ Bienestar)
        document.querySelectorAll('nav button.ni').forEach(function(btn) {
          if (btn.id === 'navBienestar' || btn.id === 'navInicio') return;
        if (btn.id === 'navHoras' && ['dsanchez','lmorales','jsiancas'].includes(String(USER.usuario||'').toLowerCase().trim())) return;
          const oc = btn.getAttribute('onclick') || '';
          const permitido = oc.indexOf("ir('dashboard'") >= 0 || oc.indexOf("ir('atenciones'") >= 0 ||
                            oc.indexOf("ir('trabajadores'") >= 0 || oc.indexOf("ir('consulta'") >= 0;
          btn.style.display = permitido ? '' : 'none';
        });
        const _secAdm = document.getElementById('navAdmSec');
        if (_secAdm) _secAdm.style.display = 'none';
        console.log('[bienestar] Sidebar limitado (whitelist) para sector BIENESTAR SOCIAL');
      }
    } catch (_eBs) {
      console.error('[bienestar] Error en logica de visibilidad:', _eBs);
    }
    // Firebase: activar escucha de alertas para admins
    document.getElementById('navFbAlertas').style.display = 'flex';
    const _fbUserId = (USER.usuario || USER.nombre || 'admin').replace(/[^a-zA-Z0-9]/g, '_');
    _fbIniciarConRetry(_fbUserId, 8);
  }
  // Firebase: escucha de estadísticas en tiempo real (todos los usuarios)
  // ─── BIENESTAR SOCIAL: visibilidad del boton y restriccion del sidebar ───
  try {
    const _esBienestar = String(USER.sector || '').toUpperCase().trim() === 'BIENESTAR SOCIAL';
    // 🧮 Cálculo Remunerativo: visible para TODOS los usuarios excepto sector Bienestar Social
    const _navCR = document.getElementById('navCalcRemu');
    if (_navCR) _navCR.style.display = _esBienestar ? 'none' : '';
    if (esAdmin || ['tvera','lmorales','dreyna','rfigueroa','cbecerra','cbeserra','mmechato','nestrada'].indexOf(String(USER.usuario||'').toLowerCase().trim()) >= 0) {
      const _btnBs = document.getElementById('navBienestar');
      if (_btnBs) _btnBs.style.display = '';
    }
    if (_esBienestar && !esAdmin) {
      // WHITELIST: solo Mi Dashboard, Mis Atenciones, Buscar Trabajador y Consulta por DNI (+ Bienestar)
      document.querySelectorAll('nav button.ni').forEach(function(btn) {
        if (btn.id === 'navBienestar' || btn.id === 'navInicio') return;
        if (btn.id === 'navHoras' && ['dsanchez','lmorales','jsiancas'].includes(String(USER.usuario||'').toLowerCase().trim())) return;
        const oc = btn.getAttribute('onclick') || '';
        const permitido = oc.indexOf("ir('dashboard'") >= 0 || oc.indexOf("ir('atenciones'") >= 0 ||
                          oc.indexOf("ir('trabajadores'") >= 0 || oc.indexOf("ir('consulta'") >= 0;
        btn.style.display = permitido ? '' : 'none';
      });
      const _secAdm = document.getElementById('navAdmSec');
      if (_secAdm) _secAdm.style.display = 'none';
      console.log('[bienestar] Sidebar limitado (whitelist) para sector BIENESTAR SOCIAL');
    }
    // ─── DSANCHEZ: sidebar restringido — solo Buscar Trabajador, Fusiones de Buses,
    //     Visitas de Campo + botón Bienestar Social (acceso a Rendiciones se controla
    //     en la hoja Usuarios de Bienestar). Ningún otro usuario se ve afectado. ───
    if (String(USER.usuario || '').toLowerCase().trim() === 'dsanchez') {
      const _btnBsD = document.getElementById('navBienestar');
      if (_btnBsD) _btnBsD.style.display = '';
      document.querySelectorAll('nav button.ni').forEach(function(btn) {
        if (btn.id === 'navBienestar' || btn.id === 'navInicio') return;
        if (btn.id === 'navHoras' && ['dsanchez','lmorales','jsiancas'].includes(String(USER.usuario||'').toLowerCase().trim())) return;
        const oc = btn.getAttribute('onclick') || '';
        const permitido = oc.indexOf("ir('trabajadores'") >= 0 ||
                          oc.indexOf("ir('fusiones'") >= 0 ||
                          oc.indexOf("ir('visitas'") >= 0;
        btn.style.display = permitido ? '' : 'none';
      });
      const _secAdmD = document.getElementById('navAdmSec');
      if (_secAdmD) _secAdmD.style.display = 'none';
      console.log('[dsanchez] Sidebar limitado: Buscar Trabajador, Fusiones, Visitas + Bienestar');
    }

    /* _ACCESOS_REMUNERACIONES_V1 (19-ago-2026) — ovilela y jchavez
       Al pasar el area a Remuneraciones, la nueva jefatura pidio quitarles el
       perfil de administrador. Se les deja SOLO estos modulos:
          Mi Dashboard · Mis Atenciones · Buscar Trabajador · Consulta por DNI
          Consulta Masiva (Excel) · Acumulacion de Horas · Bienestar Social
          Solicitud de Mantenimiento
       Es el MISMO patron de lista blanca que ya usan el sector Bienestar
       Social y dsanchez, unas lineas mas arriba. No cambia nada para los
       demas usuarios. Para sacar o agregar a alguien se edita SOLO _USR_REMU. */
    var _USR_REMU = ['ovilela', 'jchavez'];
    if (_USR_REMU.indexOf(String(USER.usuario || '').toLowerCase().trim()) >= 0) {
      var _aplicarRemu = function () {
        try {
          // Estos tres se muestran a proposito, aunque ya no sean administradores
          var _nh = document.getElementById('navHoras');
          if (_nh) _nh.style.display = 'none';   /* _LISTAS_V2 (10-nov-2026): ya no conservan Acumulacion de Horas */
          var _nb = document.getElementById('navBienestar');
          if (_nb) _nb.style.display = '';
          var _nm = document.getElementById('navMantenimiento');
          if (_nm) _nm.style.display = '';

          document.querySelectorAll('nav button.ni').forEach(function (btn) {
            if (/* _LISTAS_V2: sin navHoras */ btn.id === 'navBienestar' ||
                btn.id === 'navMantenimiento' || btn.id === 'navInicio') return;
            var oc = btn.getAttribute('onclick') || '';
            var permitido = oc.indexOf("ir('dashboard'")    >= 0 ||
                            oc.indexOf("ir('atenciones'")   >= 0 ||
                            oc.indexOf("ir('trabajadores'") >= 0 ||
                            oc.indexOf("ir('consulta'")     >= 0 ||
                            oc.indexOf('consulta-masiva.html') >= 0;
            btn.style.display = permitido ? '' : 'none';
          });

          var _sa = document.getElementById('navAdmSec');
          if (_sa) _sa.style.display = 'none';
        } catch (e) { /* nunca romper el menu por esto */ }
      };
      // Se re-aplica unas veces por si otra regla vuelve a mostrar algo despues
      _aplicarRemu();
      setTimeout(_aplicarRemu, 800);
      setTimeout(_aplicarRemu, 2500);
      setTimeout(_aplicarRemu, 6000);
      console.log('[remuneraciones] Sidebar limitado para', USER.usuario);
    }
  } catch (_eBs) {
    console.error('[bienestar] Error en logica de visibilidad:', _eBs);
  }
  _fbIniciarEscuchaEstadisticasConRetry(10);
  // Filtro año en Consulta por DNI: visible para todos los roles
  const cAnioWrap = document.getElementById('cAnioWrap');
  if (cAnioWrap) { cAnioWrap.style.display=''; const cAnio=document.getElementById('cAnio'); if(cAnio) cAnio.value=new Date().getFullYear().toString(); }
  // Admin01/02 no pueden registrar
  if (esAdmin2) {
    document.getElementById('navAt').style.display='none';
    document.getElementById('btnNuevaAt').style.display='none';
  }
  // Si supervisor necesita elegir fundo hoy
  if (rol === 'supervisor' && USER.necesitaElegirFundo) {
    mostrarModalFundo();
  } else if (rol === 'supervisor' && USER.fundos && USER.fundos.length === 1) {
    USER.fundoHoy = USER.fundos[0];
    sessionStorage.setItem('user', JSON.stringify(USER));
  }

  // Carga instantánea: usar localStorage si hay datos frescos (< 10 min)
  if (cargarCacheLS()) {
    CACHE._loaded = true;
    // Solo llamar cargarStats() si CACHE.stats ya está poblado.
    // Si no, refrescarEnBackground lo llenará y llamará cargarStats al terminar.
    if (CACHE.stats && Object.keys(CACHE.stats).length > 0) {
      cargarStats();
    }
    /* _TIEMPO_INGRESO_V2 (10-dic-2026): con datos guardados el panel queda listo aqui (antes el tiempo del panel salia vacio) */
    try { window._rlPreloadMs = Math.round(performance.now()); window.dispatchEvent(new CustomEvent('rl-preload-listo', { detail: { ms: window._rlPreloadMs, cache: true } })); } catch (eTI) {}
    // Actualizar silenciosamente en background; si Firebase es fresco, no sobreescribir DOM
    refrescarEnBackground().then(fbFresco => {
      if (!fbFresco) cargarStats();
      else console.log('[onload] refrescarEnBackground: Firebase fresco — skip cargarStats');
    });
  } else {
    preloadData();
  }
  console.log('[DEBUG] window.onload completo | _fbEstIniciado:', window._fbEstIniciado, '| _fbEstUnsubscribe:', typeof window._fbEstUnsubscribe, '| _fbEstDb:', !!window._fbEstDb);
  // Watchdog: si algo resetea los indicadores a 0, corregirlos en máximo 2 segundos
  // SOLO si Firebase tiene datos del día actual (evita mostrar contadores stale del día anterior)
  setInterval(function() {
    if (!window._fbEstadisticas) return;
    // FIX BIENESTAR/SUPERVISOR: NO sobreescribir DOM con Firebase global
    if (USER.rol && (USER.rol || '').toLowerCase() === 'supervisor' && !ROLES_VER_TODO.includes(USER.rol)) return;
    var fb = window._fbEstadisticas.resumen_global;
    if (!fb || !fb.total) return;

    // Validar que Firebase tenga datos del día actual
    var hoyStr = hoy();
    var fechaFirebase = fb.fecha_ultima_actualizacion || '';

    // Si Firebase tiene datos de OTRO día, NO sobreescribir el "0" del DOM
    if (fechaFirebase && fechaFirebase !== hoyStr) {
      console.log('[watchdog] Firebase stale (fecha=' + fechaFirebase + ' vs hoy=' + hoyStr + '), no sobreescribir');
      return;
    }

    var sH = document.getElementById('sH');
    var sM = document.getElementById('sM');
    var sP = document.getElementById('sP');
    var sF = document.getElementById('sF');
    var sA = document.getElementById('sA');
    if (sH && sH.textContent == '0' && fb.hoy)         sH.textContent = fb.hoy         || 0;
    if (sM && sM.textContent == '0' && fb.este_mes)    sM.textContent = fb.este_mes    || 0;
    if (sP && sP.textContent == '0' && fb.en_proceso)  sP.textContent = fb.en_proceso  || 0;
    if (sF && sF.textContent == '0' && fb.finalizados) sF.textContent = fb.finalizados || 0;
    if (sA && sA.textContent == '0' && fb.total)       sA.textContent = fb.total       || 0;
  }, 2000);
  // Countdown acceso temporal (si aplica)
  iniciarCountdownAcceso();
  // Alerta de cumplimiento (Visitas de Campo + archivo en Casos) — NUEVO, no altera lo demás
  cargarAlertaCumplimiento();
};

// Al volver a la pestaña: refrescar solo si han pasado más de 10 minutos
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (!CACHE._loaded) return; // sin sesión activa o preload no completado
  if (Date.now() - CACHE_TS > CACHE_TTL) {
    refrescarEnBackground().then(() => cargarStats());
  }
});

function mostrarModalFundo() {
  const usuario = USER.usuario;
  let opciones = [];
  if (usuario === 'mmechato') {
    opciones = ['El Papayo','Limones','Olivares Bajo','Los Olivares','Santa Rosa','Algarrobos','San Vicente','Punta Arenas','Aproa','Planta Rapel'];
  } else if (usuario === 'ptamayo') {
    opciones = ['El Papayo','Limones'];
  } else {
    opciones = ['El Papayo','Limones','Olivares Bajo','Los Olivares','Santa Rosa','Algarrobos','San Vicente','Punta Arenas','Aproa','Planta Rapel'];
  }
  const sel = document.getElementById('fundoSelect');
  if(sel) sel.innerHTML = opciones.map(f=>`<option value="${f}">${f}</option>`).join('');
  const msg = document.getElementById('fundoMsg');
  if(msg) {
    if (usuario === 'mmechato') {
      msg.innerHTML = `<strong>${USER.nombre}</strong>, eres supervisora de reemplazo.<br>¿A qué fundo estás asignada hoy?`;
    } else {
      msg.innerHTML = `<strong>${USER.nombre}</strong>, tienes asignados varios fundos.<br>¿En qué fundo trabajas hoy?`;
    }
  }
  abrir('mFundo');
}

function confirmarFundo() {
  const fundo = v('fundoSelect');
  if (!fundo) { mostrarToast('❌ Selecciona un fundo', 'error'); return; }
  USER.fundoHoy = fundo;
  sessionStorage.setItem('user', JSON.stringify(USER));
  cerrar('mFundo');
  document.getElementById('tbE').textContent = USER.empresa + ' · ' + fundo;
}

// API — con manejo de errores de red (_RED_V2, 19-set-2026)
//   ANTES: cualquier fallo (sin internet, Google respondio HTML de error, timeout)
//   mostraba el mismo "Sin conexion con el servidor" y no dejaba rastro de que fallo.
//   AHORA: 1) reloj de 90 s por llamada; 2) las lecturas (GET y POST tipo get*) se
//   reintentan UNA vez a los 1.5 s; 3) el aviso dice que paso y en que accion;
//   4) cada fallo queda guardado en localStorage -> window._verErroresRed() en consola;
//   5) las llamadas de fondo (sync Firebase, papelera, precarga) no molestan al usuario.
var RED_TIMEOUT_MS   = 90000;
var RED_SILENCIOSAS  = ['syncFirebaseAtencion', 'papeleraNros', 'getPreloadOptimizado', 'cumplPendientes', 'permisosListar', 'accesoHorarioDeUsuario'];   /* _LECTURAS_V1 (24-set): cargas de fondo, sin aviso rojo */
function _redRegistrar(accion, err) {
  try {
    var k = '_rl_errores_red', lista = [];
    try { lista = JSON.parse(localStorage.getItem(k) || '[]') || []; } catch (e) {}
    lista.push({ ts: new Date().toISOString(), accion: accion || '?', usuario: (window.USER && USER.usuario) || '',
                 online: navigator.onLine, motivo: String((err && err.message) || err || '').slice(0, 220) });
    while (lista.length > 30) lista.shift();
    localStorage.setItem(k, JSON.stringify(lista));
  } catch (e) {}
}
window._verErroresRed = function () {
  try { var l = JSON.parse(localStorage.getItem('_rl_errores_red') || '[]'); console.table(l); return l; } catch (e) { return []; }
};
function _redAviso(accion, err) {
  try {
    if (window._redAvisoTs && (Date.now() - window._redAvisoTs) < 10000) return; // máx 1 cada 10s
    window._redAvisoTs = Date.now();
    var msg = String((err && err.message) || '');
    var texto;
    if (navigator.onLine === false)            texto = '📡 Sin internet. Revisa tu conexión y vuelve a intentar.';
    else if (msg.indexOf('no JSON') >= 0)      texto = '⚠️ El servidor de Google respondió con error (' + (accion || '?') + '). Vuelve a intentar en unos segundos.';
    else if (msg.indexOf('abort') >= 0)        texto = '⏳ El servidor de Google tardó demasiado (' + (accion || '?') + '). Vuelve a intentar.';
    else                                       texto = '📡 No se pudo contactar al servidor de Google (' + (accion || '?') + '). Se reintentó sin éxito; vuelve a intentar.';
    let t = document.getElementById('redToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'redToast';
      t.style.cssText = 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#dc2626;color:#fff;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:600;z-index:99999;box-shadow:0 4px 14px rgba(0,0,0,.25);display:none';
      document.body.appendChild(t);
    }
    t.textContent = texto;
    t.style.display = 'block';
    setTimeout(function(){ t.style.display = 'none'; }, 6000);
  } catch(e) {}
}
async function _redLlamar(hacer, accion, reintentar) {
  var intento = 0, ultimo = null;
  while (true) {
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var reloj = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, RED_TIMEOUT_MS);
    try {
      var r = await hacer(ctrl ? ctrl.signal : undefined);
      var txt = await r.text();
      clearTimeout(reloj);
      try { return JSON.parse(txt); }
      catch (ej) {
        ultimo = new Error('respuesta no JSON (HTTP ' + r.status + '): ' + txt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160));
      }
    } catch (e) { clearTimeout(reloj); ultimo = e; }
    /* _CAIDAS_V2 (15-oct-2026): si el servidor ya tardo el maximo (corte por tiempo), reintentar solo
       lo sobrecarga mas: no se reintenta. Otros fallos (red, respuesta rota): 1 reintento, con espera
       variable para que las pestanas no reintenten todas en el mismo segundo. Antes: 2 reintentos. */
    var _fueCorte = !!(ultimo && (ultimo.name === 'AbortError' || /abort/i.test(String(ultimo.message || ''))));
    if (!_fueCorte && intento++ < (reintentar ? 1 : 0)) {   /* _ESTAB_V1 (23-set) -> _CAIDAS_V2 */
      var _espera = 1500 + Math.floor(Math.random() * 2500);
      console.warn('[api] fallo en', accion, '->', ultimo && ultimo.message, '| reintento ' + intento + ' en ' + (_espera / 1000) + ' s');
      await new Promise(function (res) { setTimeout(res, _espera); });
      continue;
    }
    console.warn('[api] error de red:', accion, ultimo && ultimo.message);
    _redRegistrar(accion, ultimo);
    if (RED_SILENCIOSAS.indexOf(accion) === -1) _redAviso(accion, ultimo);
    return { success:false, ok:false, error:'Sin conexión con el servidor', detalle: String(ultimo && ultimo.message || ''), data:[], _redError:true };
  }
}
async function apiGet(p) {
  if (!API || API.trim() === '') API = API_URL_DEFAULT;
  var accion = p && p.action;
  return _redLlamar(function (signal) { return fetch(API + '?' + new URLSearchParams(p), signal ? { signal: signal } : undefined); }, accion, true);
}
async function apiPost(b) {
  if (!API || API.trim() === '') API = API_URL_DEFAULT;
  var accion = b && b.action;
  // Solo se reintentan las lecturas: un save/update/delete repetido podria duplicar.
  var esLectura = /^(get|listar|consultar|buscar|papelera)/i.test(String(accion || ''))
      || /^(cumpl(Pendientes|Panel|ConfigListar|Historial|Justificaciones)|permisos(Listar|Usuarios)|accesoHorario(DeUsuario|Listar)|horariosListar|horas(Listar|ListarMotivos|Resumen\w*|BuscarTrabajador)|inv(Listar\w*|GetAll|DatosReporte)|resumenEjecutivo|verificarAccesoTemporal|ping)$/.test(String(accion || ''))   /* _LECTURAS_V1 (24-set): tambien son lecturas -> 2 reintentos */
      || /^(accesoHorarioGuardar|permisosGuardar|cumplConfigGuardar|syncAtencionAzure)$/.test(String(accion || ''));   /* _REINTENTO_SEGURO_V1 (25-set): escrituras que al repetirse NO duplican (sobrescriben lo mismo): si Google falla un instante, se reintentan solas */
  return _redLlamar(function (signal) {
    var op = { method:'POST', body:JSON.stringify(b), headers:{'Content-Type':'text/plain'} };
    if (signal) op.signal = signal;
    return fetch(API, op);
  }, accion, esLectura);
}


// ============================================================
// ALERTA DE CUMPLIMIENTO — Visitas de Campo + archivo en Casos
// (NUEVO, banner en el Dashboard — no altera mostrarCumplimientoCasos)
// ============================================================
async function cargarAlertaCumplimiento(){
  try{
    const res = await apiGet({ action:'getCumplimiento', usuario: USER.usuario||'' });
    const banner = document.getElementById('alertCumplBanner');
    const texto  = document.getElementById('alertCumplTexto');
    if (!banner || !texto) return;
    if (!res || !res.success) return; // fallo silencioso: no molesta si algo sale mal

    const pv = res.pendientesVisitas || [];
    const pc = res.casosPendientes   || [];
    if (!pv.length && !pc.length) { banner.style.display = 'none'; return; }

    // Semana pendiente con número y rango de fechas (si el backend ya lo envía)
    const semTxt = res.semana
      ? 'la <b>semana ' + res.semana + '</b>' + (res.rangoSemana ? ' (' + res.rangoSemana + ')' : '')
      : 'la semana pasada';
    let html = '<b>⏰ Cumplimiento pendiente:</b><br>';
    if (res.esAdmin) {
      if (pv.length) {
        html += '📋 Visitas de Campo — sin informe de ' + semTxt + ' (' + pv.length + '): '
              + pv.map(function(p){ return p.nombre + (p.estado==='plazo_hoy' ? ' (hoy es el plazo)' : ' (vencido)'); }).join(', ') + '<br>';
      }
      if (pc.length) {
        html += '📁 Registro de Casos — sin Informe ni Reporte subido (' + pc.length + '): '
              + pc.map(function(p){ return p.nombre_mostrar; }).join(', ');
      }
    } else {
      if (pv.length) html += '📋 Aún no registras tu informe de visitas de ' + semTxt + '. Si ya lo enviaste, verifica que las fechas de la visita correspondan a esa semana.<br>';
      if (pc.length) html += '📁 Tienes ' + pc.length + ' caso(s) sin Informe ni Reporte subido.';
    }
    texto.innerHTML = html;
    banner.style.display = 'block';
  }catch(e){
    console.warn('[cargarAlertaCumplimiento] error:', e.message);
  }
}

// ============================================================
// INDICADORES DE CUMPLIMIENTO DE CASOS (modal autónomo)
// ============================================================
async function mostrarCumplimientoCasos(){
  let ov = document.getElementById('ovCumpl');
  if(ov) ov.remove();
  ov = document.createElement('div');
  ov.id='ovCumpl';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,30,69,.55);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:24px;overflow:auto';
  ov.innerHTML='<div style="background:#fff;border-radius:14px;max-width:880px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3);overflow:hidden">'
    +'<div style="background:linear-gradient(135deg,#002b5c,#1462ad);color:#fff;padding:18px 22px;display:flex;justify-content:space-between;align-items:center">'
    +'<h2 style="margin:0;font-size:18px">📊 Indicadores de Cumplimiento — Casos</h2>'
    +'<button onclick="document.getElementById(\'ovCumpl\').remove()" style="background:rgba(255,255,255,.2);border:none;color:#fff;width:32px;height:32px;border-radius:8px;font-size:18px;cursor:pointer">✕</button>'
    +'</div>'
    +'<div id="cumplBody" style="padding:22px;min-height:120px"><p style="text-align:center;color:#64748b">Cargando indicadores…</p></div>'
    +'</div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',function(e){ if(e.target===ov) ov.remove(); });

  const emp = (document.getElementById('cFiltroEmp')||{}).value || '';
  const res = await apiGet({ action:'getCumplimientoCasos', empresa: emp, rol: USER.rol||'', usuario: USER.usuario||'' });
  const body = document.getElementById('cumplBody');
  if(!body) return;
  if(!res || !res.success){ body.innerHTML='<p style="color:#dc2626;text-align:center">No se pudo cargar: '+((res&&res.error)||'error')+'</p>'; return; }

  const d = res.data, t = d.totales||{};
  const card=(lbl,val,col)=>'<div style="flex:1;min-width:120px;background:#f4f6f9;border-radius:10px;padding:12px;text-align:center"><div style="font-size:26px;font-weight:800;color:'+col+'">'+val+'</div><div style="font-size:11px;color:#55626c;text-transform:uppercase;letter-spacing:.4px">'+lbl+'</div></div>';
  const fila=(s)=>{
    const sd = s.pct==null;   /* _CUMPL_REGLAS_V3 (D): sin casos resueltos = SIN DATOS */
    const pct=sd?0:s.pct;
    const col = sd?'#94a3b8':pct>=90?'#16a34a':pct>=70?'#d97706':'#dc2626';
    return '<tr>'
      +'<td style="padding:8px 10px;border-bottom:1px solid #eef2f6">'+s.supervisor+'</td>'
      +'<td style="padding:8px 10px;border-bottom:1px solid #eef2f6;text-align:center;color:#16a34a;font-weight:700">'+s.cumplidos+'</td>'
      +'<td style="padding:8px 10px;border-bottom:1px solid #eef2f6;text-align:center;color:#dc2626;font-weight:700">'+s.fueraPlazo+'</td>'
      +'<td style="padding:8px 10px;border-bottom:1px solid #eef2f6;text-align:center;color:#64748b">'+s.pendientes+'</td>'
      +'<td style="padding:8px 10px;border-bottom:1px solid #eef2f6;min-width:120px">'
        +'<div style="display:flex;align-items:center;gap:8px"><div style="flex:1;height:8px;background:#eef2f6;border-radius:5px;overflow:hidden"><div style="height:100%;width:'+pct+'%;background:'+col+'"></div></div>'
        +'<span style="font-weight:700;color:'+col+';font-size:12px">'+(sd?'SIN DATOS':pct+'%')+'</span></div>'
      +'</td></tr>';
  };
  const tabla=(arr,titulo,bg)=> !arr.length ? '' :
    '<h3 style="margin:18px 0 8px;font-size:14px;color:#002b5c">'+titulo+' ('+arr.length+')</h3>'
    +'<table style="width:100%;border-collapse:collapse;font-size:13px">'
    +'<tr style="background:'+bg+';color:#fff"><th style="padding:8px 10px;text-align:left">Supervisor</th><th style="padding:8px 10px">A tiempo</th><th style="padding:8px 10px">Fuera</th><th style="padding:8px 10px">Pend.</th><th style="padding:8px 10px">Cumplimiento</th></tr>'
    +arr.map(fila).join('')+'</table>';

  body.innerHTML =
    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px">'
    + card('Cumplimiento global', t.pct==null?'SIN DATOS':t.pct+'%', '#0a4a8f')
    + card('A tiempo', t.cumplidos||0, '#16a34a')
    + card('Fuera de plazo', t.fueraPlazo||0, '#dc2626')
    + card('Pendientes', t.pendientes||0, '#64748b')
    + '</div>'
    + tabla(d.noCumplen||[], '🔴 Con incumplimientos', '#dc2626')
    + tabla(d.cumplen||[], '🟢 Al día', '#16a34a')
    + ((!(d.supervisores||[]).length) ? '<p style="text-align:center;color:#64748b;padding:20px">Aún no hay casos con investigación registrada.</p>' : '');
}

// ============================================================
// MÓDULO CASOS
// ============================================================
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
