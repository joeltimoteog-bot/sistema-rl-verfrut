/* _NUCLEO_PARTES_V1 (24-dic-2026): parte 1 de 5 de 04-nucleo-dashboard.js (lineas 1-2237 del original, sin cambios). Se cargan en el mismo lugar y orden; interruptor localStorage.rl_nucleo_partes='off' vuelve al archivo unico. */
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
