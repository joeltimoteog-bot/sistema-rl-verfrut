/* ═══════════════════════════════════════════════════════════════════════════
   shared/mod-ces.js — _CESES_V1 (29-nov-2026, pedido de Joel)
   Modulo "Finiquitos y suspensiones" del Sistema RR.LL.
   POST /api/mod/ces/{cesResumen | cesBuscar | cesHistorial | cesExportar | cesCatalogos | cesValidar | cesGrabar | cesModificarVista |
                      cesModificar | cesModificaciones | cesProgramado | cesRetornos}
   · Datos: rl.ces_programacion (base registrada, migrada de la hoja CESES_SPL_BASE). Solo cesGrabar y cesModificar escriben
     (ver _CESES_PROGRAMAR_V1 mas abajo).
   · Quien entra: SOLO jtimoteo y quien tenga ENCENDIDA la casilla "Finiquitos y suspensiones" (navCeses) en Acceso a
     Modulos. Sin casilla guardada = no entra. El usuario sale del token verificado, nunca del pedido.
   · Sede (_CESES_SEDE_V1, 30-nov-2026, pedido de Joel): igual que los demas modulos. Un registro es de Olmos si su empresa
     contiene OLMOS, BOMAREA, PIRONA, MOSQUETA, HEFEI o LEFKADA; si no, es de Piura. El usuario de Olmos solo recibe lo de
     Olmos, el de Piura solo lo de Piura, y quien ve las dos sedes (jtimoteo / alcance GENERAL) recibe la sede que eligio.
   · Si la casilla no se puede leer (error de base), NO se entrega nada (es informacion sensible: se cierra, no se abre).
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';
const DUENOS = ['jtimoteo'];
const CASILLA = 'navCeses';
const COLS = ['id', 'dni', 'nombres', 'empresa', 'f_inicio', 'f_renovacion', 'f_termino', 'fundo', 'cargo', 'direccion', 'anios', 'meses', 'dias', 'estado', 'ruta', 'codigo', 'fundo_zona', 'estatus', 'semana_mes', 'fecha_firma', 'mes', 'anio', 'fecha_doc', 'fecha_inicio_sl', 'fecha_fin_sl', 'fecha_retorno', 'cant_dias', 'observacion', 'estado_retorno', 'fecha_pago', 'status02', 'responsable_sector', 'apoyos', 'horario_firma', 'origen', 'creado_en'];
const MAX_EXPORTAR = 20000, MAX_BUSCAR = 40, MAX_HISTORIAL = 300;
const MSG_SIN_ACCESO = 'No tienes asignado el módulo de Finiquitos y suspensiones. Solicítalo al Coordinador de Relaciones Laborales.';

function pg() { const db = require('./db'); if (typeof db.pgDirecto !== 'function') throw new Error('Este modulo solo funciona con Supabase'); return db.pgDirecto(); }
const esFecha = s => { if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const t = Date.parse(s + 'T00:00:00Z'); return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === s; };   /* 31 de febrero no pasa */
const sinTildes = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const si = v => v === true || v === 1 || String(v).trim() === '1' || String(v).trim().toLowerCase() === 'true';

async function permitido(usuario) {
  const u = String(usuario || '').trim().toLowerCase();
  if (!u) return false;
  if (DUENOS.indexOf(u) >= 0) return true;
  const r = await pg().query('SELECT permitido FROM rl.permisosmodulos WHERE lower(btrim(usuario::text)) = $1 AND modulo::text = $2', [u, CASILLA]);
  return !!(r.rows && r.rows.length && si(r.rows[0].permitido));
}
/* _CESES_SEDE_V1: sede que le toca ver al usuario -> 'PIURA' | 'OLMOS' | 'TODO' (modo() ya respeta la sede elegida por quien ve las dos) */
async function sedeDe(usuario) {
  const SD = require('./sede'), { getPool } = require('./db');
  const m = await SD.modo(await getPool(), { usuario: usuario });
  if (m !== 'PIURA' && m !== 'OLMOS' && m !== 'TODO') throw new Error('sede desconocida');
  return m;
}
function empresasOlmos() {
  const SD = require('./sede');
  const l = (SD.EMPRESAS_OLMOS || []).map(e => String(e).toUpperCase().trim()).filter(e => /^[A-Z]{3,20}$/.test(e));
  if (!l.length) throw new Error('lista de empresas de Olmos vacia');
  return l;
}
/* condicion SQL de sede (solo nombres validados de la lista del sistema; nada del pedido entra aqui) */
function condSede(sede) {
  if (sede === 'TODO') return 'TRUE';
  const esO = "upper(coalesce(empresa, '')) ~ '(" + empresasOlmos().join('|') + ")'";
  if (sede === 'OLMOS') return '(' + esO + ')';
  if (sede === 'PIURA') return '(NOT (' + esO + '))';
  throw new Error('sede desconocida');
}

async function cesResumen(b, cs) {
  const r = await pg().query(`SELECT count(*)::int AS total,
      count(*) FILTER (WHERE estatus = 'FINIQUITO')::int AS finiquitos,
      count(*) FILTER (WHERE estatus LIKE 'SUSPENSI%')::int AS suspensiones,
      count(*) FILTER (WHERE estatus = 'SIN EFECTO')::int AS sin_efecto,
      count(DISTINCT dni)::int AS trabajadores, min(fecha_doc) AS desde, max(fecha_doc) AS hasta
    FROM rl.ces_programacion WHERE ${cs}`);
  const a = await pg().query(`SELECT left(fecha_doc, 4) AS anio, count(*)::int AS n,
      count(*) FILTER (WHERE estatus = 'FINIQUITO')::int AS finiquitos, count(*) FILTER (WHERE estatus LIKE 'SUSPENSI%')::int AS suspensiones, count(*) FILTER (WHERE estatus = 'SIN EFECTO')::int AS sin_efecto
    FROM rl.ces_programacion WHERE ${cs} AND fecha_doc ~ '^[0-9]{4}-' GROUP BY 1 ORDER BY 1`);
  return { success: true, resumen: r.rows[0], porAnio: a.rows };
}
/* ── _CESES_PADRON_V1 (30-nov-2026, pedido de Joel): la busqueda tambien mira el PADRON de trabajadores de Supabase ──
   Piura: rl.trabajadores_rapel y rl.trabajadores_verfrut. Olmos: rl.trabajadores_olmos (misma estructura) CUANDO se cargue;
   mientras no exista, se avisa "pendiente" y no falla. Cada sede solo busca en su padron. Solo lectura. */
const PADRONES = [
  { tabla: 'rl.trabajadores_rapel', sede: 'PIURA' },
  { tabla: 'rl.trabajadores_verfrut', sede: 'PIURA' },
  { tabla: 'rl.trabajadores_olmos', sede: 'OLMOS' }
];
const PAD_COLS = `btrim(dni::text) AS dni, nombre_completo::text AS nombres, empresa::text AS empresa, codigo_trab::text AS codigo_trab,
      to_char(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio, to_char(fecha_termino, 'YYYY-MM-DD') AS fecha_termino, oficio::text AS oficio,
      zona_labor::text AS zona_labor, tipo_regimen::text AS tipo_regimen, ruta::text AS ruta, direccion::text AS direccion`;
const NOM_PAD = "translate(upper(nombre_completo::text), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNAEIOUUN')";
function hoyLima() { return new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10); }
/* tiempo transcurrido entre dos fechas AAAA-MM-DD (años, meses, dias de calendario) */
function tiempoEntre(desde, hasta) {
  if (!esFecha(desde) || !esFecha(hasta) || hasta < desde) return null;
  const a = desde.split('-').map(Number), fin = Date.parse(hasta + 'T00:00:00Z');
  /* fecha de inicio + m meses; si ese mes no tiene el dia (31, 30, 29) se usa su ultimo dia */
  const mas = m => { const y = a[0] + Math.floor((a[1] - 1 + m) / 12), mm = (a[1] - 1 + m) % 12, ult = new Date(Date.UTC(y, mm + 1, 0)).getUTCDate(); return Date.UTC(y, mm, Math.min(a[2], ult)); };
  let m = (Number(hasta.slice(0, 4)) - a[0]) * 12 + (Number(hasta.slice(5, 7)) - a[1]);
  while (m > 0 && mas(m) > fin) m--;
  return { anios: Math.floor(m / 12), meses: m % 12, dias: Math.round((fin - mas(m)) / 86400000) };
}
/* cond: texto SQL sobre el padron con $1..$n ; vals: sus valores. Devuelve { filas, estado: { piura, olmos } } */
async function buscarPadron(sede, cond, vals, limite) {
  const estado = { piura: sede === 'OLMOS' ? 'no_aplica' : 'ok', olmos: sede === 'PIURA' ? 'no_aplica' : 'ok' };
  const filas = [], hoy = hoyLima();
  for (const p of PADRONES) {
    if (sede !== 'TODO' && p.sede !== sede) continue;
    const k = p.sede === 'OLMOS' ? 'olmos' : 'piura';
    try {
      if (p.sede === 'OLMOS') {
        const ex = await pg().query('SELECT to_regclass($1) IS NOT NULL AS hay', [p.tabla]);
        if (!(ex.rows[0] && ex.rows[0].hay)) { estado.olmos = 'pendiente'; continue; }
      }
      const r = await pg().query(`SELECT ${PAD_COLS} FROM ${p.tabla} WHERE ${cond} ORDER BY nombre_completo LIMIT ${limite}`, vals);
      r.rows.forEach(f => { f.sede = p.sede; f.tiempo = tiempoEntre(f.fecha_inicio, hoy); filas.push(f); });
    } catch (e) { estado[k] = 'error'; }
  }
  return { filas, estado };
}

/* _CESES_SEXO_V1 (2-dic-2026, Joel): los Excel llevan el sexo (F / M) que figura en el padron. No se guarda en la tabla de
   ceses: se lee del padron al exportar, solo para los DNI que el usuario ya esta viendo. Quien ya no esta en el padron sale vacio. */
async function sexoDe_(dnis) {
  const out = {}, formas = {};
  (dnis || []).forEach(d => { const k = dni8(d); if (/^\d{8}$/.test(k)) { formas[k] = 1; formas[k.replace(/^0+/, '') || '0'] = 1; } });
  const lista = Object.keys(formas);
  if (!lista.length) return out;
  for (const p of PADRONES) {
    try {
      if (p.sede === 'OLMOS') { const ex = await pg().query('SELECT to_regclass($1) IS NOT NULL AS hay', [p.tabla]); if (!(ex.rows[0] && ex.rows[0].hay)) continue; }
      const r = await pg().query(`SELECT btrim(dni::text) AS dni, upper(btrim(sexo::text)) AS sexo FROM ${p.tabla} WHERE btrim(dni::text) = ANY($1::text[])`, [lista]);
      r.rows.forEach(f => { const k = dni8(f.dni); if ((f.sexo === 'F' || f.sexo === 'M') && !out[k]) out[k] = f.sexo; });
    } catch (e) { /* sin padron o sin la columna: el sexo sale vacio, lo demas no se afecta */ }
  }
  return out;
}
async function conSexo_(filas) { const m = await sexoDe_(filas.map(x => x.dni)); filas.forEach(x => { x.sexo = m[dni8(x.dni)] || ''; }); return filas; }

async function cesBuscar(b, cs, sede) {
  const q = String(b.q == null ? '' : b.q).trim();
  if (!q) return { success: false, error: 'Escribe un DNI o un nombre.' };
  const cols = `dni, max(nombres) AS nombres, max(empresa) AS empresa, count(*)::int AS registros,
      count(*) FILTER (WHERE estatus = 'FINIQUITO')::int AS finiquitos, count(*) FILTER (WHERE estatus LIKE 'SUSPENSI%')::int AS suspensiones,
      count(*) FILTER (WHERE estatus = 'SIN EFECTO')::int AS sin_efecto, max(fecha_doc) AS ultima_fecha`;
  let r, pad;
  if (/^\d{6,8}$/.test(q)) {
    const d8 = ('00000000' + q).slice(-8);
    r = await pg().query(`SELECT ${cols} FROM rl.ces_programacion WHERE ${cs} AND dni = $1 GROUP BY dni`, [d8]);
    pad = await buscarPadron(sede, 'btrim(dni::text) = ANY($1::text[])', [[d8, q]], MAX_BUSCAR + 1);
  } else {
    const pal = sinTildes(q).split(' ').filter(w => w.length >= 2).slice(0, 6);
    if (!pal.length || pal.join('').length < 3) return { success: false, error: 'Escribe al menos 3 letras del nombre o el DNI completo.' };
    const vals = pal.map(w => '%' + w + '%');
    const cond = pal.map((w, i) => `translate(upper(nombres), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNAEIOUUN') LIKE $${i + 1}`).join(' AND ');
    r = await pg().query(`SELECT ${cols} FROM rl.ces_programacion WHERE ${cs} AND dni IS NOT NULL AND ${cond} GROUP BY dni ORDER BY max(nombres) LIMIT ${MAX_BUSCAR + 1}`, vals);
    pad = await buscarPadron(sede, pal.map((w, i) => `${NOM_PAD} LIKE $${i + 1}`).join(' AND '), vals, MAX_BUSCAR + 1);
  }
  /* se juntan por DNI: quien esta en el padron y/o tiene registros */
  const porDni = {}, lista = [];
  r.rows.forEach(f => { f.padron = null; porDni[f.dni] = f; lista.push(f); });
  pad.filas.forEach(t => {
    const k = /^\d{1,8}$/.test(t.dni || '') ? ('00000000' + t.dni).slice(-8) : String(t.dni || '');
    if (!k) return;
    if (porDni[k]) { if (!porDni[k].padron) porDni[k].padron = t; return; }
    const f = { dni: k, nombres: t.nombres, empresa: t.empresa, registros: 0, finiquitos: 0, suspensiones: 0, sin_efecto: 0, ultima_fecha: null, padron: t };
    porDni[k] = f; lista.push(f);
  });
  lista.sort((x, y) => String(x.nombres || '').localeCompare(String(y.nombres || ''), 'es'));
  const hayMas = lista.length > MAX_BUSCAR || r.rows.length > MAX_BUSCAR;
  return { success: true, data: lista.slice(0, MAX_BUSCAR), hayMas, padron: pad.estado };
}
async function cesHistorial(b, cs, sede) {
  const d = String(b.dni == null ? '' : b.dni).trim();
  if (!/^\d{6,8}$/.test(d)) return { success: false, error: 'DNI no válido.' };
  const d8 = ('00000000' + d).slice(-8);
  const r = await pg().query(`SELECT ${COLS.join(', ')} FROM rl.ces_programacion WHERE ${cs} AND dni = $1 ORDER BY fecha_doc DESC NULLS LAST, id DESC LIMIT ${MAX_HISTORIAL}`, [d8]);
  const pad = await buscarPadron(sede, 'btrim(dni::text) = ANY($1::text[])', [[d8, d]], 3);
  return { success: true, data: await conSexo_(conSede_(r.rows)), trabajador: pad.filas[0] || null, padron: pad.estado };
}
async function cesExportar(b, cs) {
  const desde = String(b.desde || '').trim(), hasta = String(b.hasta || '').trim();
  if (!esFecha(desde) || !esFecha(hasta)) return { success: false, error: 'Indica las dos fechas (desde y hasta).' };
  if (hasta < desde) return { success: false, error: 'La fecha "hasta" no puede ser anterior a la fecha "desde".' };
  const w = [cs, 'fecha_doc >= $1', 'fecha_doc <= $2'], v = [desde, hasta];
  const est = sinTildes(b.estatus || '');
  if (est === 'FINIQUITO' || est === 'SIN EFECTO') { v.push(est); w.push('estatus = $' + v.length); }
  else if (est === 'SUSPENSION') w.push("estatus LIKE 'SUSPENSI%'");
  else if (est) return { success: false, error: 'Medida no válida.' };
  const emp = sinTildes(b.empresa || '');
  if (emp === 'RAPEL' || emp === 'VERFRUT') { v.push(emp); w.push('upper(btrim(empresa)) = $' + v.length); }
  else if (emp && empresasOlmos().indexOf(emp) >= 0) { v.push('%' + emp + '%'); w.push("upper(coalesce(empresa, '')) LIKE $" + v.length); }
  else if (emp) return { success: false, error: 'Empresa no válida.' };
  const tot = Number((await pg().query('SELECT count(*)::int AS n FROM rl.ces_programacion WHERE ' + w.join(' AND '), v)).rows[0].n);
  if (b.soloContar === true) return { success: true, total: tot, maximo: MAX_EXPORTAR };
  if (tot > MAX_EXPORTAR) return { success: false, total: tot, maximo: MAX_EXPORTAR, error: 'Ese rango tiene ' + tot + ' registros; el máximo por archivo es ' + MAX_EXPORTAR + '. Acorta las fechas o filtra por medida o empresa.' };
  const r = await pg().query(`SELECT ${COLS.join(', ')} FROM rl.ces_programacion WHERE ${w.join(' AND ')} ORDER BY fecha_doc, fundo_zona, ruta, nombres, id`, v);
  return { success: true, total: tot, columnas: COLS, data: await conSexo_(conSede_(r.rows)) };
}

/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   _CESES_PROGRAMAR_V1 (30-nov-2026, pedido de Joel) — PROGRAMAR finiquitos y suspensiones, modificar, programado por
   fechas (con el texto del correo) y rutas por retornar. Las reglas son las MISMAS del sistema anterior (Apps Script
   codigo-v4.5.gs: evaluar_, status02_, calcularModificacion_, resumen_, retornosCalcular_), pasadas tal cual.
   · Trabajadores: padron de Supabase (Piura: Rapel y Verfrut; Olmos: rl.trabajadores_olmos cuando se cargue).
   · Escribir (cesGrabar, cesModificar) exige ademas la casilla "ces_programar" (o ser jtimoteo). Sin ella: solo consulta.
   · Empleados: solo los puede programar jtimoteo (regla anterior: "solo quien el administrador autorice").
   · Lo que el padron del RR.LL. no tiene: fecha de renovacion de contrato (queda vacia) y centro de costo (en FUNDO va
     la zona de labor del padron). El agrupado de reportes usa FUNDO / ZONA del lote, igual que antes.
   ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
const CASILLA_PROG = 'ces_programar';
const DIAS_MAX_SUSPENSION = 30, DIAS_SUSP_ACUM_ANUAL = 90, DIAS_PERIODO_PRUEBA = 90, MAX_LOTE = 500, MAX_MOD = 500, MAX_RETORNOS = 5000;
const CANDADO = 72490130;
/* _CESES_SEDE_LOTE_V1 (1-dic-2026, Joel): al programar se elige la sede (Piura u Olmos) y el Fundo / Zona sale de la lista de
   esa sede (ya no es texto libre). El fundo es el del lote, no el del padron: cubre a quien cambio de sector. Un DNI de la otra
   sede no se programa en el lote. La sede de cada registro se sigue deduciendo de la empresa (sin columnas nuevas). */
const FUNDOS_SEDE = {
  PIURA: ['ALGARROBOS', 'APROA', 'EL PAPAYO', 'INVERSIONES', 'LIMONES', 'LOS OLIVARES', 'OLIVARES BAJO', 'PLANTA RAPEL', 'PUNTA ARENAS', 'SAN RAFAEL', 'SAN VICENTE', 'SANTA ROSA', 'SANTA ROSA I', 'SANTA ROSA II'],
  OLMOS: ['BOMAREA', 'HEFEI', 'LEFKADA', 'MOSQUETA', 'PIRONA'] };
const NOM_SEDE = { PIURA: 'Piura', OLMOS: 'Olmos' };
function sedesDe_(sede) { return sede === 'TODO' ? ['PIURA', 'OLMOS'] : (sede === 'PIURA' || sede === 'OLMOS') ? [sede] : []; }
function sedeLote_(b, sede) {
  const pide = String(b.sede_lote == null ? '' : b.sede_lote).toUpperCase().trim(), mias = sedesDe_(sede);
  if (!pide) { if (mias.length === 1) return mias[0]; throw new ErrorUsuario('Elige la sede del lote: Piura u Olmos'); }
  if (!NOM_SEDE[pide]) throw new ErrorUsuario('Sede inválida');
  if (mias.indexOf(pide) < 0) throw new ErrorUsuario('Tu acceso no permite programar en la sede ' + NOM_SEDE[pide]);
  return pide;
}
function esOlmosEmp_(empresa) { return new RegExp('(' + empresasOlmos().join('|') + ')').test(String(empresa == null ? '' : empresa).toUpperCase()); }
/* _CESES_SEDE_COL_V1 (2-dic-2026, Joel): cada registro lleva su sede (PIURA / OLMOS) en el Excel, el correo y los retornos.
   Se deduce de la empresa con la misma regla del filtro de sede; no hay columna nueva en la base. */
function sedeFila_(empresa) { return esOlmosEmp_(empresa) ? 'OLMOS' : 'PIURA'; }
function conSede_(filas) { filas.forEach(x => { x.sede = sedeFila_(x.empresa); }); return filas; }
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const PAL_EMPLEADO = ('JEFE|JEFA|SUPERVISOR|COORDINADOR|ASISTENTE|ANALISTA|ADMINISTRADOR|ADMINISTRATIVO|GERENTE|SUBGERENTE|INGENIERO|CONTADOR|SECRETARIA|PRACTICANTE|ESPECIALISTA|SUPERINTENDENTE|DIGITADOR|PLANILLERO|RECLUTADOR|MEDICO|ENFERMER|PSICOLOG|TRABAJADOR SOCIAL|RECURSOS HUMANOS|CONTABILIDAD|SISTEMAS|TESORERIA|LOGISTICA|COMPRAS|CONTROLLER|SUPERVISION').split('|');
const PAL_OBRERO = ('OBRERO|OPERARIO|PEON|COSECHA|EMPAQUE|EMPACADOR|ESTIBADOR|SELECCIONADOR|PACKING|CAMPO|REGADOR|RIEGO|TRACTORISTA|PODADOR|APLICADOR|FUMIGADOR|CUADRILLERO|CAPATAZ|JORNALERO|LIMPIEZA|ALMACEN|EMBALAJE|PALETIZADOR|MONTACARGUISTA|AUXILIAR DE CAMPO|AUXILIAR DE PLANTA').split('|');

/* ── fechas (igual que el sistema anterior) ── */
function iso_(d) {
  if (!d) return null;
  if (typeof d !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); if (m) return esFecha(d.slice(0, 10)) ? d.slice(0, 10) : null;
  const m2 = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(d);
  if (m2) { const x = m2[3] + '-' + ('0' + m2[2]).slice(-2) + '-' + ('0' + m2[1]).slice(-2); return esFecha(x) ? x : null; }
  return null;
}
function parseISO_(s) { if (!s) return null; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; }
function toISO_(d) { return d ? d.toISOString().slice(0, 10) : null; }
function addDays_(d, n) { return new Date(d.getTime() + n * 86400000); }
function hoyUTC_() { return parseISO_(hoyLima()); }
function ahora_() { return new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' '); }
function diffDias_(a, b) { return Math.round((b - a) / 86400000); }
function dmy_(i) { return i ? i.slice(8, 10) + '/' + i.slice(5, 7) + '/' + i.slice(0, 4) : ''; }
function numSemana_(d) { const ini = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); const dow = (ini.getUTCDay() + 6) % 7; return Math.floor((diffDias_(ini, d) + dow) / 7) + 1; }
function antiguedad_(inicioISO, hasta) {
  hasta = hasta || hoyUTC_();
  const ini = parseISO_(inicioISO);
  if (!ini) return { anios: null, meses: null, dias: null };
  let anios = hasta.getUTCFullYear() - ini.getUTCFullYear(), meses = hasta.getUTCMonth() - ini.getUTCMonth(), dias = hasta.getUTCDate() - ini.getUTCDate();
  if (dias < 0) { meses -= 1; dias += new Date(Date.UTC(hasta.getUTCFullYear(), hasta.getUTCMonth(), 0)).getUTCDate(); }
  if (meses < 0) { anios -= 1; meses += 12; }
  return { anios, meses, dias };
}
function esIndeterminadoPorTiempo_(a, m) { if (a == null) return false; return a > 4 || (a === 4 && m >= 6); }
function estaProximoAIndeterminado_(a, m) { return a === 4 && m < 6; }
function estadoContrato_(inicioISO, declarado) {
  if (declarado && /indeterminad/i.test(declarado)) return 'INDETERMINADO';
  const ini = parseISO_(inicioISO); if (!ini) return null;
  const a = antiguedad_(inicioISO);
  if (diffDias_(ini, hoyUTC_()) <= DIAS_PERIODO_PRUEBA) return 'PERIODO DE PRUEBA';
  if (esIndeterminadoPorTiempo_(a.anios, a.meses)) return 'INDETERMINADO';
  return 'CONTRATO A PLAZO FIJO';
}
function status02_(estado, medida) {
  if (medida !== 'FINIQUITO') return estado === 'PERIODO DE PRUEBA' ? 'SPP' : estado === 'INDETERMINADO' ? null : 'RV';
  return estado === 'PERIODO DE PRUEBA' ? 'SPP' : estado === 'INDETERMINADO' ? 'NO PROCEDE' : 'RV';
}
function clasificarRegimen_(regimen, cargo) {
  const r = String(regimen || '').toUpperCase();
  if (r.indexOf('OBRERO') === 0) return 'OBRERO';
  if (r.indexOf('EMPLEADO') >= 0 || r.indexOf('ADMINISTRATIVO') >= 0) return 'EMPLEADO';
  const c = String(cargo || '').toUpperCase();
  if (PAL_EMPLEADO.some(p => c.indexOf(p) >= 0)) return 'EMPLEADO';
  if (PAL_OBRERO.some(p => c.indexOf(p) >= 0)) return 'OBRERO';
  return 'POR DEFINIR';
}
function esTemporadaAlta_(d) { const y = d.getUTCFullYear(); return !(d >= new Date(Date.UTC(y, 0, 5)) && d <= new Date(Date.UTC(y, 5, 26))); }
function obtenerFechaRetorno_(finISO) {
  let f = addDays_(parseISO_(finISO), 1);
  for (let i = 0; i < 14; i++) { const dow = (f.getUTCDay() + 6) % 7 + 1; if (esTemporadaAlta_(f) ? dow <= 6 : dow <= 5) break; f = addDays_(f, 1); }
  return toISO_(f);
}
function contarDiasCalendario_(a, b) { return diffDias_(parseISO_(a), parseISO_(b)) + 1; }
function contarDomingos_(a, b) { let n = 0; for (let f = parseISO_(a); f <= parseISO_(b); f = addDays_(f, 1)) if (f.getUTCDay() === 0) n++; return n; }
function esSusp_(e) { return /^SUSPENSI/i.test(String(e || '')); }
function medidaNorm_(m) { return String(m || '').toUpperCase().trim().replace('SUSPENSION', 'SUSPENSIÓN'); }
function codigoTxt_(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') return String(Math.round(v * 1000) / 1000);
  const t = String(v).toUpperCase().trim();
  return /^\d+(\.0+)?$/.test(t) ? String(Number(t)) : t;
}
function mismoCodigo_(a, b) { return codigoTxt_(a) === codigoTxt_(b); }
function cmpRutaCod_(a, b) { const pa = a.split('\u0001'), pb = b.split('\u0001'); return pa[0].localeCompare(pb[0], 'es') || String(pa[1] || '').localeCompare(String(pb[1] || ''), 'es', { numeric: true }); }
function clavePro_(dni, fecha_doc, estatus, ini) { return String(dni).trim() + '|' + (iso_(fecha_doc) || '') + '|' + String(estatus || '').toUpperCase().trim() + '|' + (iso_(ini) || ''); }
const txt = (v, n) => { const s = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim(); return s ? s.slice(0, n || 200) : null; };
const dni8 = d => { const s = String(d == null ? '' : d).trim(); return /^\d{1,8}$/.test(s) ? ('00000000' + s).slice(-8) : s; };

/* una persona del lote (igual que evaluar_ del sistema anterior). t = trabajador del padron ya con los nombres de antes */
function evaluar_(t, lote, acumAnual, permiteEmpleados) {
  const alertas = [];
  const regimen = clasificarRegimen_(t.regimen, t.cargo);
  const ant = antiguedad_(t.fecha_inicio_periodo);
  const estado = estadoContrato_(t.fecha_inicio_periodo);
  let medida = lote.medida, excluido = false;
  if (regimen === 'EMPLEADO') {
    if (permiteEmpleados) alertas.push({ tipo: 'EMPLEADO', msg: 'EMPLEADO (' + t.cargo + ') — programado por administrador' });
    else { excluido = true; alertas.push({ tipo: 'EMPLEADO_EXCLUIDO', msg: 'EMPLEADO (' + t.cargo + ') — no aplica programación de ceses/SPL' }); }
  }
  else if (regimen === 'POR DEFINIR') alertas.push({ tipo: 'REGIMEN_POR_DEFINIR', msg: 'Cargo sin clasificar: ' + t.cargo });
  const indet = estado === 'INDETERMINADO';
  if (!excluido && indet && (medida === 'FINIQUITO' || medida === 'SUSPENSIÓN')) {
    alertas.push({ tipo: 'INDETERMINADO', msg: 'INDETERMINADO (' + ant.anios + 'a ' + ant.meses + 'm ' + ant.dias + 'd)' });
    if (medida === 'FINIQUITO') { medida = 'SIN EFECTO'; alertas.push({ tipo: 'SIN_EFECTO', msg: 'FINIQUITO reemplazado por SIN EFECTO (indeterminado)' }); }
  } else if (!excluido && estaProximoAIndeterminado_(ant.anios, ant.meses) && medida === 'FINIQUITO') {
    alertas.push({ tipo: 'PROXIMO', msg: 'Próximo a indeterminado (' + ant.anios + 'a ' + ant.meses + 'm ' + ant.dias + 'd)' });
  }
  let cant_dias = null, domingos = null, fecha_retorno = null;
  if (medida === 'SUSPENSIÓN' && lote.fecha_inicio_sl && lote.fecha_fin_sl) {
    cant_dias = contarDiasCalendario_(lote.fecha_inicio_sl, lote.fecha_fin_sl);
    domingos = contarDomingos_(lote.fecha_inicio_sl, lote.fecha_fin_sl);
    fecha_retorno = obtenerFechaRetorno_(lote.fecha_fin_sl);
    if (cant_dias > DIAS_MAX_SUSPENSION) alertas.push({ tipo: 'SUSP_30', msg: 'Suspensión de ' + cant_dias + ' días supera el tope de ' + DIAS_MAX_SUSPENSION });
    if (acumAnual + cant_dias > DIAS_SUSP_ACUM_ANUAL) alertas.push({ tipo: 'SUSP_ACUM', msg: 'Acumularía ' + (acumAnual + cant_dias) + ' días en el año (tope ' + DIAS_SUSP_ACUM_ANUAL + ')' });
  }
  const fF = parseISO_(lote.fecha_firma || lote.fecha_doc);
  return {
    dni: t.dni, nombres: t.nombre_completo, empresa: t.empresa, sede: t.sede, f_inicio: t.fecha_inicio_periodo, f_renovacion: t.fecha_inicio_contrato, f_termino: t.fecha_termino_contrato,
    fundo: t.centro_costo, cargo: t.cargo, direccion: t.direccion, anios: ant.anios, meses: ant.meses, dias: ant.dias, estado, regimen, excluido,
    estatus: excluido ? null : medida, semana_mes: fF ? String(numSemana_(fF)) : null, mes: fF ? MESES[fF.getUTCMonth()] : null, anio: fF ? fF.getUTCFullYear() : null,
    cant_dias, domingos, fecha_retorno, status02: excluido ? null : status02_(estado, medida), acum_anual: acumAnual, alertas
  };
}
function acumuladoAnual_(hist) {
  const y = Number(hoyLima().slice(0, 4));
  return (hist || []).filter(h => Number(h.anio) === y && esSusp_(h.estatus)).reduce((s, h) => s + (Number(h.cant_dias) || 0), 0);
}
function yaRegistrado_(hist, lote, estatus) {
  return (hist || []).some(h => String(h.fecha_doc || '') === lote.fecha_doc && String(h.estatus || '').toUpperCase() === String(estatus || '').toUpperCase() && String(h.fecha_inicio_sl || '') === String(lote.fecha_inicio_sl || ''));
}
function loteDesde_(b) {
  const lote = { medida: medidaNorm_(b.medida), fecha_doc: iso_(b.fecha_doc), fecha_firma: iso_(b.fecha_firma) || iso_(b.fecha_doc),
    fecha_inicio_sl: iso_(b.fecha_inicio_sl), fecha_fin_sl: iso_(b.fecha_fin_sl), ruta: txt(b.ruta, 120), codigo: txt(b.codigo, 40), fundo_zona: txt(b.fundo_zona, 120), observacion: txt(b.observacion, 500), estado_retorno: txt(b.estado_retorno, 120) };
  if (lote.ruta) lote.ruta = lote.ruta.toUpperCase(); if (lote.fundo_zona) lote.fundo_zona = lote.fundo_zona.toUpperCase(); if (lote.codigo) lote.codigo = lote.codigo.toUpperCase();
  if (['SUSPENSIÓN', 'FINIQUITO', 'SIN EFECTO'].indexOf(lote.medida) < 0) throw new ErrorUsuario('Medida inválida');
  if (!lote.fecha_doc) throw new ErrorUsuario('Falta Fecha Doc.');
  if (lote.medida === 'SUSPENSIÓN' && (!lote.fecha_inicio_sl || !lote.fecha_fin_sl)) throw new ErrorUsuario('Suspensión requiere fecha inicio y fin');
  if (lote.medida === 'SUSPENSIÓN' && lote.fecha_fin_sl < lote.fecha_inicio_sl) throw new ErrorUsuario('El fin de la suspensión es anterior al inicio');
  if (lote.medida !== 'SUSPENSIÓN') { lote.fecha_inicio_sl = null; lote.fecha_fin_sl = null; }
  return lote;
}
class ErrorUsuario extends Error {}
function dnisDe_(b) {
  const crudo = Array.isArray(b.dnis) ? b.dnis.join(' ') : String(b.dnis == null ? '' : b.dnis);
  const todos = crudo.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean);
  const malos = todos.filter(x => !/^\d{6,9}$/.test(x));
  const dnis = [...new Set(todos.filter(x => /^\d{6,9}$/.test(x)).map(dni8))];
  return { dnis, malos: [...new Set(malos)].slice(0, 50) };
}
/* trabajador del padron con los nombres de campo del sistema anterior */
function comoAntes_(p) {
  return { dni: dni8(p.dni), nombre_completo: p.nombres, empresa: p.empresa, sede: p.sede, fecha_inicio_periodo: p.fecha_inicio, fecha_inicio_contrato: null, fecha_termino_contrato: p.fecha_termino,
    centro_costo: p.zona_labor, cargo: p.oficio, direccion: p.direccion, regimen: p.tipo_regimen };
}
/* valida un lote completo. q = quien consulta la base (pool o cliente de una transaccion) */
async function validarLoteExt_(b, sede, usuario, q) {
  const lote = loteDesde_(b), d = dnisDe_(b), dnis = d.dnis;
  /* _CESES_SEDE_LOTE_V1: sede elegida (dentro de lo que el usuario puede ver) y fundo de la lista de esa sede */
  const sl = sedeLote_(b, sede); lote.sede = sl;
  if (!lote.fundo_zona) throw new ErrorUsuario('Elige el Fundo / Zona');
  if (FUNDOS_SEDE[sl].indexOf(lote.fundo_zona) < 0) throw new ErrorUsuario('El fundo "' + lote.fundo_zona + '" no está en la lista de la sede ' + NOM_SEDE[sl]);
  if (!dnis.length) return { lote, filas: [], noEncontrados: [], otraSede: [], malos: d.malos, histPor: {}, padron: null };
  if (dnis.length > MAX_LOTE) throw new ErrorUsuario('Máximo ' + MAX_LOTE + ' DNI por lote (recibidos ' + dnis.length + ')');
  const formas = [...new Set(dnis.concat(dnis.map(x => x.replace(/^0+/, ''))))];
  const pad = await buscarPadron(sede, 'btrim(dni::text) = ANY($1::text[])', [formas], MAX_LOTE * 2 + 10);
  /* solo cuenta quien esta en el padron de la sede elegida Y cuya empresa corresponde a esa sede (asi el registro queda en la sede correcta) */
  const mapT = {}, otra = {}; pad.filas.forEach(p => { const k = dni8(p.dni); if (p.sede !== sl || esOlmosEmp_(p.empresa) !== (sl === 'OLMOS')) { otra[k] = 1; return; } if (!mapT[k]) mapT[k] = comoAntes_(p); });
  const h = await q.query('SELECT dni, anio, estatus, cant_dias, fecha_doc, fecha_inicio_sl FROM rl.ces_programacion WHERE dni = ANY($1::text[])', [dnis]);
  const histPor = {}; h.rows.forEach(x => { (histPor[x.dni] = histPor[x.dni] || []).push(x); });
  const permiteEmpleados = DUENOS.indexOf(usuario) >= 0;
  const filas = [], noEncontrados = [], otraSede = [];
  dnis.forEach(dni => { const t = mapT[dni]; if (!t) { (otra[dni] ? otraSede : noEncontrados).push(dni); return; }
    const f = evaluar_(t, lote, acumuladoAnual_(histPor[dni] || []), permiteEmpleados);
    f.ya_registrado = !f.excluido && yaRegistrado_(histPor[dni], lote, f.estatus);
    filas.push(f); });
  return { lote, filas, noEncontrados, otraSede, malos: d.malos, histPor, padron: pad.estado };
}
function resumenLote_(v) {
  const n = { total: v.filas.length, a_grabar: 0, excluidos: 0, ya_registrados: 0, sin_efecto: 0, indeterminados: 0, proximos: 0 };
  v.filas.forEach(f => { if (f.excluido) { n.excluidos++; return; } if (f.ya_registrado) { n.ya_registrados++; return; } n.a_grabar++;
    if (f.alertas.some(a => a.tipo === 'SIN_EFECTO')) n.sin_efecto++; if (f.alertas.some(a => a.tipo === 'INDETERMINADO')) n.indeterminados++; if (f.alertas.some(a => a.tipo === 'PROXIMO')) n.proximos++; });
  return n;
}
async function puedeProgramar(usuario) {
  if (DUENOS.indexOf(usuario) >= 0) return true;
  const r = await pg().query('SELECT permitido FROM rl.permisosmodulos WHERE lower(btrim(usuario::text)) = $1 AND modulo::text = $2', [usuario, CASILLA_PROG]);
  return !!(r.rows && r.rows.length && si(r.rows[0].permitido));
}
async function cesCatalogos(b, cs, sede, usuario) {
  const desde = toISO_(addDays_(hoyUTC_(), -400));
  const f = await pg().query(`SELECT upper(btrim(fundo_zona)) AS v, count(*)::int AS n FROM rl.ces_programacion WHERE ${cs} AND fecha_doc >= $1 AND coalesce(btrim(fundo_zona), '') <> '' GROUP BY 1 ORDER BY 2 DESC LIMIT 60`, [desde]);
  let prog = false; try { prog = await puedeProgramar(usuario); } catch (e) { prog = false; }
  const fundosSede = {}; sedesDe_(sede).forEach(x => { fundosSede[x] = FUNDOS_SEDE[x].slice(); });   /* _CESES_SEDE_LOTE_V1 */
  return { success: true, fundos: f.rows.map(x => x.v).sort(), fundosSede, comparativo: sede === 'TODO', puedeProgramar: prog, puedeEmpleados: DUENOS.indexOf(usuario) >= 0, puedeEliminar: DUENOS.indexOf(usuario) >= 0, hoy: hoyLima(),
    topes: { dias_suspension: DIAS_MAX_SUSPENSION, dias_anual: DIAS_SUSP_ACUM_ANUAL, max_lote: MAX_LOTE } };
}
async function cesValidar(b, cs, sede, usuario) {
  const v = await validarLoteExt_(b, sede, usuario, pg());
  return { success: true, lote: v.lote, filas: v.filas, noEncontrados: v.noEncontrados, otraSede: v.otraSede, malos: v.malos, padron: v.padron, resumen: resumenLote_(v) };
}
async function conCandado_(fn) {
  const cli = await pg().connect();
  try {
    await cli.query('BEGIN');
    await cli.query("SET LOCAL lock_timeout = '45s'");
    await cli.query('SELECT pg_advisory_xact_lock($1)', [CANDADO]);
    const out = await fn(cli);
    await cli.query('COMMIT');
    return out;
  } catch (e) { try { await cli.query('ROLLBACK'); } catch (e2) {} throw e; }
  finally { cli.release(); }
}
const COLS_INS = COLS.concat(['creado_por']);
async function cesGrabar(b, cs, sede, usuario) {
  return conCandado_(async cli => {
    const v = await validarLoteExt_(b, sede, usuario, cli), lote = v.lote;   /* se vuelve a validar DENTRO del candado: dos envios seguidos no duplican */
    const mx = await cli.query('SELECT coalesce(max(id), 0)::bigint AS m FROM rl.ces_programacion');
    let maxId = Number(mx.rows[0].m); const nuevas = [], porFundo = {}; let duplicados = 0;
    const ahora = ahora_();
    v.filas.forEach(f => {
      if (f.excluido) return;
      if (f.ya_registrado) { duplicados++; return; }
      const k = lote.fundo_zona || f.fundo || '(SIN FUNDO)';
      f.alertas.forEach(a => { porFundo[k] = porFundo[k] || {}; porFundo[k][a.tipo] = (porFundo[k][a.tipo] || 0) + 1; });
      const s = f.estatus === 'SUSPENSIÓN';
      nuevas.push({ id: ++maxId, dni: f.dni, nombres: f.nombres, empresa: f.empresa, f_inicio: f.f_inicio, f_renovacion: f.f_renovacion, f_termino: f.f_termino, fundo: f.fundo, cargo: f.cargo, direccion: f.direccion,
        anios: f.anios, meses: f.meses, dias: f.dias, estado: f.estado, ruta: lote.ruta, codigo: lote.codigo, fundo_zona: lote.fundo_zona, estatus: f.estatus, semana_mes: f.semana_mes, fecha_firma: lote.fecha_firma,
        mes: f.mes, anio: f.anio, fecha_doc: lote.fecha_doc, fecha_inicio_sl: s ? lote.fecha_inicio_sl : null, fecha_fin_sl: s ? lote.fecha_fin_sl : null, fecha_retorno: s ? f.fecha_retorno : null, cant_dias: s ? f.cant_dias : null,
        observacion: lote.observacion, estado_retorno: s ? lote.estado_retorno : null, fecha_pago: null, status02: f.status02, responsable_sector: null, apoyos: null, horario_firma: null, origen: 'rrll:' + usuario, creado_en: ahora, creado_por: usuario });
    });
    for (let i = 0; i < nuevas.length; i += 40) {
      const tr = nuevas.slice(i, i + 40), vals = [], ph = [];
      tr.forEach((o, j) => { ph.push('(' + COLS_INS.map((c, k) => '$' + (j * COLS_INS.length + k + 1) + (c === 'id' ? '::bigint' : '::text')).join(', ') + ')'); COLS_INS.forEach(c => vals.push(o[c] === null || o[c] === undefined || o[c] === '' ? null : String(o[c]))); });
      await cli.query(`INSERT INTO rl.ces_programacion (${COLS_INS.join(', ')}) VALUES ${ph.join(', ')}`, vals);
    }
    if (nuevas.length) await cli.query("SELECT setval('rl.ces_programacion_id_seq', $1::bigint)", [maxId]);
    return { success: true, grabados: nuevas.length, duplicados, excluidos: v.filas.filter(f => f.excluido).length, noEncontrados: v.noEncontrados, otraSede: v.otraSede, malos: v.malos, alertasPorFundo: porFundo,
      ids: nuevas.length ? { desde: nuevas[0].id, hasta: nuevas[nuevas.length - 1].id } : null, lote };
  });
}

/* ── modificar (igual que calcularModificacion_ del sistema anterior) ── */
const TIPOS_MOD_ = { RETORNO_ANTICIPADO: 'Retorno anticipado', CAMBIO_MEDIDA: 'Cambio de medida', AJUSTE_FECHAS: 'Ajuste de fechas', EDITAR_DATOS: 'Edición de datos' };
const CAMPOS_MOD_ = ['estatus', 'fecha_inicio_sl', 'fecha_fin_sl', 'fecha_retorno', 'cant_dias', 'estado_retorno', 'status02', 'observacion'];
const CAMPOS_DATOS_ = ['fecha_doc', 'fecha_firma', 'semana_mes', 'mes', 'anio', 'ruta', 'codigo', 'fundo_zona', 'observacion'];
function calcularModificacion_(r, p) {
  const actual = medidaNorm_(r.estatus), ini0 = iso_(r.fecha_inicio_sl), fin0 = iso_(r.fecha_fin_sl);
  const ret0 = iso_(r.fecha_retorno) || (fin0 ? toISO_(addDays_(parseISO_(fin0), 1)) : null);
  const n = { estatus: actual, fecha_inicio_sl: ini0, fecha_fin_sl: fin0, fecha_retorno: ret0, cant_dias: r.cant_dias === '' || r.cant_dias == null ? null : Number(r.cant_dias), estado_retorno: r.estado_retorno || null, status02: r.status02 || null };
  let resumen = '', aviso = '';
  if (p.tipo === 'RETORNO_ANTICIPADO') {
    const ret = iso_(p.fecha_retorno);
    if (!esSusp_(actual)) return { error: 'No es una suspensión (' + (actual || '—') + ')' };
    if (!ret) return { error: 'Falta la nueva fecha de retorno' };
    if (!ini0) return { error: 'La suspensión no tiene fecha de inicio' };
    if (ret <= ini0) return { error: 'El retorno (' + dmy_(ret) + ') no es posterior al inicio (' + dmy_(ini0) + '): usa Cambiar medida → SIN EFECTO' };
    if (ret0 && ret >= ret0) return { error: 'Su retorno ya es ' + dmy_(ret0) + ': para ampliar usa Ajustar fechas' };
    n.fecha_fin_sl = toISO_(addDays_(parseISO_(ret), -1)); n.fecha_retorno = ret; n.cant_dias = contarDiasCalendario_(ini0, n.fecha_fin_sl);
    resumen = 'Retorno anticipado: fin SL ' + dmy_(fin0) + '→' + dmy_(n.fecha_fin_sl) + ', retorno ' + dmy_(ret0) + '→' + dmy_(ret) + ', días ' + (r.cant_dias == null ? '' : r.cant_dias) + '→' + n.cant_dias;
  } else if (p.tipo === 'AJUSTE_FECHAS') {
    if (!esSusp_(actual)) return { error: 'Solo aplica a suspensiones' };
    const ini = iso_(p.fecha_inicio_sl) || ini0, fin = iso_(p.fecha_fin_sl) || fin0;
    if (!ini || !fin) return { error: 'Faltan fechas de inicio/fin' };
    if (fin < ini) return { error: 'El fin es anterior al inicio' };
    n.fecha_inicio_sl = ini; n.fecha_fin_sl = fin; n.cant_dias = contarDiasCalendario_(ini, fin); n.fecha_retorno = iso_(p.fecha_retorno) || obtenerFechaRetorno_(fin);
    if (n.fecha_retorno <= fin) return { error: 'El retorno debe ser posterior al fin de la suspensión' };
    if (ini === ini0 && fin === fin0 && n.fecha_retorno === ret0) return { error: 'Sin cambios en las fechas' };
    resumen = 'Ajuste de fechas: SL ' + dmy_(ini0) + '–' + dmy_(fin0) + ' → ' + dmy_(ini) + '–' + dmy_(fin) + ', retorno ' + dmy_(n.fecha_retorno) + ', ' + n.cant_dias + ' días';
  } else if (p.tipo === 'CAMBIO_MEDIDA') {
    let m = medidaNorm_(p.medida);
    if (['SUSPENSIÓN', 'FINIQUITO', 'SIN EFECTO'].indexOf(m) < 0) return { error: 'Medida inválida' };
    if (m === 'FINIQUITO' && /INDETERMINAD/i.test(r.estado || '')) { m = 'SIN EFECTO'; aviso = 'INDETERMINADO: FINIQUITO reemplazado por SIN EFECTO'; }
    if (m === actual) return { error: 'Ya tiene la medida ' + m + (aviso ? ' (' + aviso + ')' : '') };
    n.estatus = m; n.status02 = status02_(r.estado, m) || null;
    if (m === 'SUSPENSIÓN') {
      const ini = iso_(p.fecha_inicio_sl), fin = iso_(p.fecha_fin_sl);
      if (!ini || !fin) return { error: 'Para SUSPENSIÓN indica inicio y fin' };
      if (fin < ini) return { error: 'El fin es anterior al inicio' };
      n.fecha_inicio_sl = ini; n.fecha_fin_sl = fin; n.cant_dias = contarDiasCalendario_(ini, fin); n.fecha_retorno = obtenerFechaRetorno_(fin);
    } else { n.fecha_inicio_sl = null; n.fecha_fin_sl = null; n.fecha_retorno = null; n.cant_dias = null; n.estado_retorno = null; }
    resumen = 'Cambio de medida: ' + (actual || '—') + ' → ' + m + (m === 'SUSPENSIÓN' ? ' (' + dmy_(n.fecha_inicio_sl) + '–' + dmy_(n.fecha_fin_sl) + ', ' + n.cant_dias + ' días)' : '');
  } else if (p.tipo === 'EDITAR_DATOS') {
    const up = v => String(v == null ? '' : v).toUpperCase().trim();
    const fd0 = iso_(r.fecha_doc), ff0 = iso_(r.fecha_firma), ruta0 = up(r.ruta), fz0 = up(r.fundo_zona), cod0 = codigoTxt_(r.codigo);
    const fd = iso_(p.nuevo_fecha_doc) || fd0, ruta = up(p.nuevo_ruta).slice(0, 120) || ruta0, fz = up(p.nuevo_fundo).slice(0, 120) || fz0;
    const codIn = String(p.nuevo_codigo == null ? '' : p.nuevo_codigo).trim().slice(0, 40), cod = codIn !== '' ? codIn.toUpperCase() : (r.codigo == null ? '' : r.codigo);
    if (!fd) return { error: 'El registro no tiene Fecha Doc.: indícala' };
    const cambios = [];
    if (fd !== fd0) cambios.push('Fecha Doc. ' + dmy_(fd0) + '→' + dmy_(fd));
    if (fz !== fz0) cambios.push('fundo/sector ' + (fz0 || '—') + '→' + fz);
    if (ruta !== ruta0) cambios.push('ruta ' + (ruta0 || '—') + '→' + ruta);
    if (!mismoCodigo_(cod, cod0)) cambios.push('código ' + (cod0 || '—') + '→' + codigoTxt_(cod));
    if (!cambios.length) return { error: 'Sin cambios en los datos' };
    const ff = (!ff0 || ff0 === fd0) ? fd : ff0, fF = parseISO_(ff);
    return { nuevo: { fecha_doc: fd, fecha_firma: ff, semana_mes: fF ? String(numSemana_(fF)) : (r.semana_mes || null), mes: fF ? MESES[fF.getUTCMonth()] : (r.mes || null), anio: fF ? fF.getUTCFullYear() : (r.anio || null), ruta: ruta, codigo: cod, fundo_zona: fz }, resumen: 'Edición de datos: ' + cambios.join(', '), aviso: '' };
  } else return { error: 'Tipo de modificación inválido' };
  if (esSusp_(n.estatus) && n.cant_dias > DIAS_MAX_SUSPENSION) return { error: 'La suspensión quedaría en ' + n.cant_dias + ' días (tope ' + DIAS_MAX_SUSPENSION + ')' };
  return { nuevo: n, resumen, aviso };
}
function idsDe_(b) { return [...new Set((Array.isArray(b.ids) ? b.ids : [b.id]).map(x => Number(x)).filter(x => Number.isInteger(x) && x > 0))]; }
/* vistaPrevia: true = solo calcula (no escribe) */
async function modificar_(b, cs, usuario, vistaPrevia) {
  const ids = idsDe_(b);
  if (!ids.length) return { success: false, error: 'Sin registros seleccionados' };
  if (ids.length > MAX_MOD) return { success: false, error: 'Máximo ' + MAX_MOD + ' registros por modificación' };
  if (!TIPOS_MOD_[b.tipo]) return { success: false, error: 'Tipo de modificación inválido' };
  const motivo = String(b.motivo || '').replace(/[\u0000-\u001f]/g, ' ').trim();
  if (!vistaPrevia && motivo.length < 5) return { success: false, error: 'Indica el motivo de la modificación (mínimo 5 caracteres)' };
  const loteId = b.lote_mod ? String(b.lote_mod).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) : '';
  const trabajo = async q => {
    if (!vistaPrevia && loteId) { const ya = await q.query('SELECT count(*)::int AS n FROM rl.ces_modificaciones WHERE lote_mod = $1', [loteId]); if (ya.rows[0].n > 0) return { success: true, repetido: true, modificados: ya.rows[0].n, omitidos: [], avisos: [], tipo: b.tipo }; }
    const r = await q.query(`SELECT ${COLS.join(', ')} FROM rl.ces_programacion WHERE ${cs} AND id = ANY($1::bigint[]) ORDER BY id` + (vistaPrevia ? '' : ' FOR UPDATE'), [ids]);
    const encontrados = {}, omitidos = [], avisos = [], cambios = [], ahora = ahora_(), marca = '[MOD ' + dmy_(hoyLima()) + ' ' + usuario + '] ';
    const campos = b.tipo === 'EDITAR_DATOS' ? CAMPOS_DATOS_ : CAMPOS_MOD_;
    for (const fila of r.rows) {
      const id = Number(fila.id); encontrados[id] = true;
      const cal = calcularModificacion_(fila, b);
      if (cal.error) { omitidos.push({ id, dni: fila.dni, nombres: fila.nombres, motivo: cal.error }); continue; }
      /* _CESES_SEDE_LOTE_V1: un fundo nuevo tiene que ser de la lista de la sede del registro */
      if (b.tipo === 'EDITAR_DATOS' && cal.nuevo.fundo_zona && String(cal.nuevo.fundo_zona) !== String(fila.fundo_zona == null ? '' : fila.fundo_zona).toUpperCase().trim()) {
        const sr = esOlmosEmp_(fila.empresa) ? 'OLMOS' : 'PIURA';
        if (FUNDOS_SEDE[sr].indexOf(String(cal.nuevo.fundo_zona)) < 0) { omitidos.push({ id, dni: fila.dni, nombres: fila.nombres, motivo: 'El fundo "' + cal.nuevo.fundo_zona + '" no está en la lista de la sede ' + NOM_SEDE[sr] }); continue; }
      }
      if (cal.aviso) avisos.push(fila.dni + ': ' + cal.aviso);
      const n = cal.nuevo, antes = {}, despues = {};
      n.observacion = ((fila.observacion ? String(fila.observacion) + ' | ' : '') + marca + cal.resumen + '. Motivo: ' + motivo).slice(0, 4000);
      campos.forEach(c => { antes[c] = fila[c] === undefined ? null : fila[c]; despues[c] = n[c] === undefined ? null : n[c]; });
      cambios.push({ id, dni: fila.dni, nombres: fila.nombres, resumen: cal.resumen, antes, despues, clave: clavePro_(fila.dni, fila.fecha_doc, fila.estatus, fila.fecha_inicio_sl) });
    }
    ids.forEach(id => { if (!encontrados[id]) omitidos.push({ id, motivo: 'Registro no encontrado (o es de otra sede)' }); });
    if (vistaPrevia) return { success: true, vista: true, cambios: cambios.map(c => ({ id: c.id, dni: c.dni, nombres: c.nombres, resumen: c.resumen, despues: c.despues })), omitidos, avisos, tipo: b.tipo };
    const crypto = require('crypto');
    for (const c of cambios) {
      const sets = campos.map((k, i) => k + ' = $' + (i + 3) + '::text'), vals = campos.map(k => c.despues[k] === null || c.despues[k] === undefined || c.despues[k] === '' ? null : String(c.despues[k]));
      await q.query(`UPDATE rl.ces_programacion SET ${sets.join(', ')}, actualizado_por = $2, actualizado = now() WHERE id = $1::bigint`, [c.id, usuario].concat(vals));
      await q.query('INSERT INTO rl.ces_modificaciones (id_mod, fecha_hora, usuario, id_registro, dni, nombres, tipo, antes, despues, motivo, clave_original, lote_mod) VALUES ($1,$2,$3,$4::bigint,$5,$6,$7,$8,$9,$10,$11,$12)',
        [crypto.randomUUID().replace(/-/g, '').slice(0, 16), ahora, usuario, c.id, c.dni, c.nombres, b.tipo, JSON.stringify(c.antes).slice(0, 2000), JSON.stringify(c.despues).slice(0, 2000), motivo.slice(0, 500), c.clave, loteId || null]);
    }
    return { success: true, modificados: cambios.length, omitidos, avisos, tipo: b.tipo, ids: cambios.map(c => c.id) };
  };
  return vistaPrevia ? trabajo(pg()) : conCandado_(trabajo);
}
/* _CESES_RUTA_V1 (01-dic-2026): todos los suspendidos de una RUTA (por nombre de ruta o por codigo), para modificarlos de una sola
   vez; igual que suspendidosRuta_ del sistema anterior. Por defecto solo vigentes (retorno >= hoy). Opcional: fundo, fecha de
   retorno exacta (fila de Retornos) o Fecha Doc. (trae TODOS los registros de la ruta en esa fecha, de cualquier medida). */
async function cesRuta(b, cs) {
  const q = String(b.ruta == null ? '' : b.ruta).toUpperCase().trim().slice(0, 120); if (!q) return { success: false, error: 'Indica la ruta o el código' };
  const fundo = String(b.fundo == null ? '' : b.fundo).toUpperCase().trim().slice(0, 120), fret = iso_(b.fecha_retorno), hoy = hoyLima(), todas = b.vigentes === false;
  const tieneCod = b.codigo !== undefined && b.codigo !== null, codQ = tieneCod ? codigoTxt_(b.codigo) : null;
  const fdoc = iso_(b.fecha_doc);
  const r = await pg().query(`SELECT ${COLS.join(', ')} FROM rl.ces_programacion WHERE ${cs} AND (upper(btrim(coalesce(ruta, ''))) = $1 OR ($2::boolean AND (upper(btrim(coalesce(codigo, ''))) = $1 OR (btrim(coalesce(codigo, '')) ~ '^[0-9]+([.]0+)?$' AND $1 ~ '^[0-9]+([.]0+)?$' AND btrim(codigo)::numeric = $1::numeric)))) AND ($3::text IS NULL OR fecha_doc = $3::text) AND ($3::text IS NOT NULL OR estatus LIKE 'SUSPENSI%')
     AND ($3::text IS NOT NULL OR $4::boolean OR coalesce(fecha_retorno, fecha_fin_sl, '') >= $5::text) ORDER BY id DESC LIMIT 20000`, [q, !tieneCod, fdoc, todas || !!fret, toISO_(addDays_(parseISO_(hoy), -2))]);
  const out = [];
  r.rows.forEach(x => {
    if (!fdoc && !esSusp_(x.estatus)) return;
    const rRuta = String(x.ruta || '').toUpperCase().trim(), rCod = codigoTxt_(x.codigo);
    if (tieneCod) { if (rRuta !== q || !mismoCodigo_(rCod, codQ)) return; }
    else if (rRuta !== q && !mismoCodigo_(rCod, q)) return;
    if (fundo && String(x.fundo_zona || x.fundo || '').toUpperCase().trim() !== fundo) return;
    if (fdoc) { if (iso_(x.fecha_doc) === fdoc) out.push(x); return; }
    const fin = iso_(x.fecha_fin_sl), ret = iso_(x.fecha_retorno) || (fin ? toISO_(addDays_(parseISO_(fin), 1)) : null);
    if (fret && ret !== fret) return;
    if (!todas && !fret && (!ret || ret < hoy)) return;
    out.push(x);
  });
  out.sort((a, c) => String(a.fecha_retorno || '').localeCompare(String(c.fecha_retorno || '')) || String(a.nombres || '').localeCompare(String(c.nombres || '')));
  return { success: true, ruta: q, codigo: codQ, total: out.length, filas: out.slice(0, 500), recortado: out.length > 500 };
}
async function cesModificarVista(b, cs, sede, usuario) { return modificar_(b, cs, usuario, true); }
async function cesModificar(b, cs, sede, usuario) { return modificar_(b, cs, usuario, false); }
async function cesModificaciones(b, cs) {
  const id = Number(b.id) || 0, dni = /^\d{6,8}$/.test(String(b.dni || '').trim()) ? dni8(b.dni) : '';
  if (!id && !dni) return { success: false, error: 'Indica el registro o el DNI.' };
  const r = await pg().query(`SELECT m.fecha_hora, m.usuario, m.id_registro, m.dni, m.tipo, m.antes, m.despues, m.motivo FROM rl.ces_modificaciones m
     WHERE (($1::bigint > 0 AND m.id_registro = $1::bigint) OR ($2::text <> '' AND m.dni = $2::text))
       AND EXISTS (SELECT 1 FROM rl.ces_programacion p WHERE p.id = m.id_registro AND ${cs.replace(/empresa/g, 'p.empresa')}) ORDER BY m.creado DESC LIMIT 50`, [id, dni]);
  return { success: true, data: r.rows.map(x => Object.assign(x, { tipo: TIPOS_MOD_[x.tipo] || x.tipo })) };
}

/* ── programado por fechas + texto del correo (igual que resumen_ y htmlCorreo_ del sistema anterior) ── */
function rango_(b, maxDias) {
  const desde = iso_(b.desde), hasta = iso_(b.hasta) || desde;
  if (!desde || !hasta) throw new ErrorUsuario('Indica la fecha (o el rango de fechas).');
  if (hasta < desde) throw new ErrorUsuario('La fecha "hasta" no puede ser anterior a la fecha "desde".');
  if (diffDias_(parseISO_(desde), parseISO_(hasta)) > maxDias) throw new ErrorUsuario('El rango máximo es de ' + maxDias + ' días.');
  return { desde, hasta };
}
function resumen_(filas, fechas, resp, firmas) {
  const finPorFundo = {}, susPorClave = {}, indPorFundo = {}, proxPorFundo = {}, sectores = {}, piv = {};
  let totF = 0, totS = 0, totSE = 0, totI = 0, totP = 0;
  filas.forEach(r => {
    const fundo = String(r.fundo_zona || '(SIN FUNDO)').trim(), est = String(r.estatus || '').toUpperCase(), key = r.fecha_doc + '|' + fundo;
    if (!sectores[key]) { const rf = resp[fundo.toUpperCase()] || {}, fx = firmas[key] || {};
      sectores[key] = { fecha_doc: r.fecha_doc, sector: fundo, finiquitos: 0, suspensiones: 0, sin_efecto: 0, total: 0, rutas: {}, responsable: fx.responsable || rf.supervisor || null, apoyos: fx.apoyos || rf.analista || null, horario: fx.horario || null }; }
    const s = sectores[key]; s.total++; if (r.ruta) s.rutas[r.ruta] = 1;
    const indet = /indeterminad/i.test(r.estado || '') || esIndeterminadoPorTiempo_(Number(r.anios), Number(r.meses)), prox = estaProximoAIndeterminado_(Number(r.anios), Number(r.meses));
    if (est === 'FINIQUITO') { totF++; s.finiquitos++; finPorFundo[fundo] = (finPorFundo[fundo] || 0) + 1;
      if (indet) { totI++; indPorFundo[fundo] = indPorFundo[fundo] || { cant: 0, rutas: {} }; indPorFundo[fundo].cant++; if (r.ruta) indPorFundo[fundo].rutas[r.ruta] = 1; }
      else if (prox) { totP++; proxPorFundo[fundo] = (proxPorFundo[fundo] || 0) + 1; } }
    else if (est.indexOf('SUSPENSI') === 0) { totS++; s.suspensiones++; const c = fundo + '|' + (r.fecha_inicio_sl || '') + '|' + (r.fecha_fin_sl || '');
      if (!susPorClave[c]) susPorClave[c] = { fundo, inicio: r.fecha_inicio_sl, fin: r.fecha_fin_sl, dias: Number(r.cant_dias) || 0, cant: 0 }; susPorClave[c].cant++; }
    else if (est === 'SIN EFECTO') { totSE++; s.sin_efecto++; }
    const e2 = (r.estatus || '(SIN ESTATUS)').toUpperCase().replace('SUSPENSIÓN', 'SPL'), rut = String(r.ruta || '(SIN RUTA)').trim(), cod = codigoTxt_(r.codigo), kR = rut + '\u0001' + cod;
    piv[e2] = piv[e2] || {}; piv[e2][fundo] = piv[e2][fundo] || {};
    const w = piv[e2][fundo][kR] = piv[e2][fundo][kR] || { ruta: rut, codigo: cod, dias: {}, retornos: {}, porFecha: {}, total: 0 }; if (r.cant_dias !== null && r.cant_dias !== '') w.dias[r.cant_dias] = 1; if (r.estado_retorno) w.retornos[String(r.estado_retorno).trim()] = 1;
    w.porFecha[r.fecha_doc] = (w.porFecha[r.fecha_doc] || 0) + 1; w.total++;
  });
  const dinamica = Object.keys(piv).sort().map(est => {
    const secs = Object.keys(piv[est]).sort().map(sec => {
      const rutas = Object.keys(piv[est][sec]).sort(cmpRutaCod_).map(rut => { const w = piv[est][sec][rut]; return { ruta: w.ruta, codigo: w.codigo, dias: Object.keys(w.dias).join(', '), retorno: Object.keys(w.retornos).join(', '), porFecha: w.porFecha, total: w.total }; });
      const tot = {}; let t = 0; rutas.forEach(x => { t += x.total; Object.keys(x.porFecha).forEach(f => tot[f] = (tot[f] || 0) + x.porFecha[f]); });
      return { sector: sec, rutas, porFecha: tot, total: t };
    });
    const tot = {}; let t = 0; secs.forEach(s => { t += s.total; Object.keys(s.porFecha).forEach(f => tot[f] = (tot[f] || 0) + s.porFecha[f]); });
    return { estatus: est, sectores: secs, porFecha: tot, total: t };
  });
  return {
    fechas, totales: { finiquitos: totF, suspensiones: totS, sin_efecto: totSE, indeterminados: totI, proximos: totP, registros: filas.length },
    finiquitos: Object.keys(finPorFundo).sort().map(f => ({ fundo: f, cant: finPorFundo[f] })),
    suspensiones: Object.values(susPorClave).sort((a, b) => a.fundo.localeCompare(b.fundo) || String(a.inicio || '').localeCompare(String(b.inicio || ''))),
    indeterminados: Object.keys(indPorFundo).map(f => ({ fundo: f, cant: indPorFundo[f].cant, rutas: Object.keys(indPorFundo[f].rutas).sort() })),
    proximos: Object.keys(proxPorFundo).map(f => ({ fundo: f, cant: proxPorFundo[f] })),
    sectores: Object.values(sectores).map(s => Object.assign({}, s, { rutas: Object.keys(s.rutas).sort() })).sort((a, b) => a.fecha_doc.localeCompare(b.fecha_doc) || a.sector.localeCompare(b.sector)),
    dinamica
  };
}
const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TD = "style='border:1px solid #999;padding:3px 8px;'", TDC = "style='border:1px solid #999;padding:3px 8px;text-align:center;'", TH = "style='border:1px solid #999;padding:3px 8px;background:#E3F2FD;'";
function fechasTxt_(res) { return res.fechas.length > 6 ? ['del ' + dmy_(res.fechas[0]) + ' al ' + dmy_(res.fechas[res.fechas.length - 1])] : res.fechas.map(dmy_); }
function htmlCorreo_(res) {
  const h = Number(ahora_().slice(11, 13)), t = res.totales;
  let html = '<div style="font-family:Tahoma;font-size:10pt;">' + (h < 12 ? 'Estimados, buenos días:' : 'Estimados, buenas tardes:') + '<br><br>Se remite el resumen de lo programado con <b>Fecha Doc.</b>:<br>' +
    fechasTxt_(res).map(f => '&nbsp;&nbsp;&bull; ' + f).join('<br>') + '<br><br><b>Totales:</b> ' + t.finiquitos + ' finiquito(s) &nbsp;|&nbsp; ' + t.suspensiones + ' suspensión(es)' +
    (t.sin_efecto ? ' &nbsp;|&nbsp; ' + t.sin_efecto + ' sin efecto' : '') + (t.indeterminados ? ' &nbsp;|&nbsp; <span style="color:#C62828;"><b>' + t.indeterminados + ' indeterminado(s)</b></span>' : '') + '<br><br>';
  if (res.indeterminados.length) html += '<div style="border-left:4px solid #C62828;padding:10px 14px;background:#FFEBEE;margin-bottom:14px;"><b style="color:#C62828;font-size:11pt;">&#9888; ALERTA CRÍTICA — PERSONAL INDETERMINADO (' + t.indeterminados + ')</b><br>Personal con más de <b>4 años y 6 meses</b>: <b>NO puede ser finiquitado</b> por proceso interno. Coordinar con Legal.<br><br>' + res.indeterminados.map(i => '&nbsp;&nbsp;&bull; <b>' + escH(i.fundo) + '</b>: ' + i.cant + ' trabajador(es) &nbsp;|&nbsp; Rutas: ' + escH(i.rutas.join(', '))).join('<br>') + '</div>';
  if (res.proximos.length) html += '<div style="border-left:4px solid #F57F17;padding:10px 14px;background:#FFF8E1;margin-bottom:14px;"><b style="color:#F57F17;font-size:11pt;">&#9888; ALERTA PREVENTIVA — PRÓXIMOS A INDETERMINADO (' + t.proximos + ')</b><br><i>Antigüedad entre 4a 0m y 4a 5m 29d. Validar con Legal antes del finiquito.</i><br><br>' + res.proximos.map(p => '&nbsp;&nbsp;&bull; <b>' + escH(p.fundo) + '</b>: ' + p.cant + ' trabajador(es)').join('<br>') + '</div>';
  html += '<b style="font-size:11pt;">FINIQUITOS PROGRAMADOS: ' + t.finiquitos + '</b><br>' + (res.finiquitos.length ? '<table style="border-collapse:collapse;font-family:Tahoma;font-size:10pt;"><tr><th ' + TH + '>Fundo / Sector</th><th ' + TH + '>Cant.</th></tr>' + res.finiquitos.map(f => '<tr><td ' + TD + '>' + escH(f.fundo) + '</td><td ' + TDC + '><b>' + f.cant + '</b></td></tr>').join('') + '</table>' : '<i>Sin finiquitos para esta(s) fecha(s).</i>') + '<br><br>';
  html += '<b style="font-size:11pt;">SUSPENSIONES PROGRAMADAS: ' + t.suspensiones + '</b><br>' + (res.suspensiones.length ? '<table style="border-collapse:collapse;font-family:Tahoma;font-size:10pt;"><tr><th ' + TH + '>Fundo / Sector</th><th ' + TH + '>Inicio SL</th><th ' + TH + '>Fin SL</th><th ' + TH + '>Días</th><th ' + TH + '>Cant.</th></tr>' + res.suspensiones.map(s => '<tr><td ' + TD + '>' + escH(s.fundo) + '</td><td ' + TD + '>' + dmy_(s.inicio) + '</td><td ' + TD + '>' + dmy_(s.fin) + '</td><td ' + TDC + '>' + s.dias + '</td><td ' + TDC + '><b>' + s.cant + '</b></td></tr>').join('') + '</table>' : '<i>Sin suspensiones para esta(s) fecha(s).</i>') + '<br><br>';
  const conFirma = res.sectores.filter(s => s.responsable || s.horario || s.apoyos);
  if (conFirma.length) html += '<b style="font-size:11pt;">PROGRAMACIÓN DE FIRMAS</b><br><table style="border-collapse:collapse;font-family:Tahoma;font-size:10pt;"><tr><th ' + TH + '>Fecha Doc.</th><th ' + TH + '>Sector</th><th ' + TH + '>Horario</th><th ' + TH + '>Responsable</th><th ' + TH + '>Apoyos</th><th ' + TH + '>Cant.</th></tr>' + conFirma.map(s => '<tr><td ' + TD + '>' + dmy_(s.fecha_doc) + '</td><td ' + TD + '>' + escH(s.sector) + '</td><td ' + TDC + '>' + escH(s.horario || '—') + '</td><td ' + TD + '>' + escH(s.responsable || '—') + '</td><td ' + TD + '>' + escH(s.apoyos || '—') + '</td><td ' + TDC + '><b>' + s.total + '</b></td></tr>').join('') + '</table><br><br>';
  return html + 'El detalle nominal se adjunta en Excel.<br><br>Atentamente,<br>Relaciones Laborales</div>';
}
function asunto_(res) { const t = res.totales; return 'Programado ' + fechasTxt_(res).join(', ') + ' - ' + t.finiquitos + ' finiquitos / ' + t.suspensiones + ' suspensiones'; }
async function cesProgramado(b, cs) {
  const R = rango_(b, 62);
  const r = await pg().query(`SELECT fecha_doc, fundo_zona, estatus, estado, anios, meses, ruta, codigo, fecha_inicio_sl, fecha_fin_sl, cant_dias, estado_retorno FROM rl.ces_programacion WHERE ${cs} AND fecha_doc >= $1 AND fecha_doc <= $2 ORDER BY fecha_doc, id LIMIT ${MAX_EXPORTAR + 1}`, [R.desde, R.hasta]);
  if (r.rows.length > MAX_EXPORTAR) return { success: false, error: 'Hay más de ' + MAX_EXPORTAR + ' registros en ese rango: acorta las fechas.' };
  const resp = {}, firmas = {};
  try { (await pg().query('SELECT fundo, analista, supervisor FROM rl.ces_responsables')).rows.forEach(x => { resp[String(x.fundo).toUpperCase()] = x; });
    (await pg().query('SELECT fecha_doc, sector, responsable, apoyos, horario FROM rl.ces_firmas WHERE fecha_doc >= $1 AND fecha_doc <= $2', [R.desde, R.hasta])).rows.forEach(x => { firmas[x.fecha_doc + '|' + x.sector] = x; }); } catch (e) {}
  const fechas = [...new Set(r.rows.map(x => x.fecha_doc))].sort();
  const res = resumen_(r.rows, fechas, resp, firmas);
  return { success: true, desde: R.desde, hasta: R.hasta, resumen: res, asunto: fechas.length ? asunto_(res) : '', html: fechas.length ? htmlCorreo_(res) : '' };
}

/* ── rutas por retornar (igual que retornosCalcular_ del sistema anterior) ── */
async function cesRetornos(b, cs) {
  const dias = Math.min(Math.max(Number(b.dias) || 3, 0), 120), ini = iso_(b.desde) || hoyLima(), lim = toISO_(addDays_(parseISO_(ini), dias));
  const r = await pg().query(`SELECT dni, nombres, empresa, fundo, fundo_zona, ruta, codigo, fecha_inicio_sl, fecha_fin_sl, fecha_retorno, cant_dias, estado_retorno FROM rl.ces_programacion
     WHERE ${cs} AND estatus LIKE 'SUSPENSI%' AND ((fecha_retorno >= $1 AND fecha_retorno <= $2) OR (coalesce(fecha_retorno, '') = '' AND fecha_fin_sl >= $3 AND fecha_fin_sl <= $2)) LIMIT ${MAX_RETORNOS + 1}`, [ini, lim, toISO_(addDays_(parseISO_(ini), -1))]);
  if (r.rows.length > MAX_RETORNOS) return { success: false, error: 'Hay más de ' + MAX_RETORNOS + ' retornos en ese rango: acorta los días.' };
  const porFecha = {}, nominal = [];
  r.rows.forEach(x => {
    const fin = iso_(x.fecha_fin_sl), ret = iso_(x.fecha_retorno) || (fin ? toISO_(addDays_(parseISO_(fin), 1)) : null); if (!ret || ret < ini || ret > lim) return;
    const fundo = String(x.fundo_zona || x.fundo || '(SIN FUNDO)').trim(), ruta = String(x.ruta || '(SIN RUTA)').trim(), emp = String(x.empresa || '').trim(), cod = codigoTxt_(x.codigo), kR = ruta + '\u0001' + cod;
    const F = porFecha[ret] = porFecha[ret] || { fecha: ret, total: 0, fundos: {} };
    const S = F.fundos[fundo] = F.fundos[fundo] || { fundo, total: 0, rutas: {} };
    const Rr = S.rutas[kR] = S.rutas[kR] || { ruta, codigo: cod, cant: 0, empresas: {}, fin_sl: fin, fines: {}, estados: {} };
    F.total++; S.total++; Rr.cant++; if (fin) Rr.fines[fin] = 1; if (emp) Rr.empresas[emp] = (Rr.empresas[emp] || 0) + 1; if (x.estado_retorno) Rr.estados[String(x.estado_retorno).trim()] = 1;
    nominal.push({ dni: String(x.dni), nombres: x.nombres, empresa: emp, fundo, ruta, codigo: cod, inicio_sl: iso_(x.fecha_inicio_sl), fin_sl: fin, retorno: ret, dias: x.cant_dias, estado_retorno: x.estado_retorno || '', sede: sedeFila_(emp) });
  });
  const fechas = Object.keys(porFecha).sort().map(f => { const F = porFecha[f]; return { fecha: f, total: F.total,
    fundos: Object.keys(F.fundos).sort().map(sec => { const S = F.fundos[sec]; return { fundo: sec, total: S.total,
      rutas: Object.keys(S.rutas).sort(cmpRutaCod_).map(rt => { const Rr = S.rutas[rt], fines = Object.keys(Rr.fines).sort(); return { ruta: Rr.ruta, cant: Rr.cant, codigo: Rr.codigo, fin_sl: fines.length ? fines[fines.length - 1] : Rr.fin_sl, empresas: Rr.empresas, estado_retorno: Object.keys(Rr.estados).sort().join(', ') }; }) }; }) }; });
  const porFundo = {}, porEmp = {}; nominal.forEach(x => { porFundo[x.fundo] = (porFundo[x.fundo] || 0) + 1; if (x.empresa) porEmp[x.empresa] = (porEmp[x.empresa] || 0) + 1; });
  let rutas = 0; fechas.forEach(F => F.fundos.forEach(S => rutas += S.rutas.length));
  const out = { desde: ini, hasta: lim, dias, resumen: { personas: nominal.length, rutas, fechas: fechas.length, fundos: Object.keys(porFundo).length }, fechas,
    por_fundo: Object.keys(porFundo).sort().map(f => ({ fundo: f, cant: porFundo[f] })), por_empresa: Object.keys(porEmp).sort().map(e => ({ empresa: e, cant: porEmp[e] })),
    detalle: nominal.sort((a, b) => a.retorno.localeCompare(b.retorno) || a.fundo.localeCompare(b.fundo) || a.ruta.localeCompare(b.ruta) || a.codigo.localeCompare(b.codigo, 'es', { numeric: true }) || String(a.nombres || '').localeCompare(String(b.nombres || ''))) };
  await conSexo_(out.detalle);   /* _CESES_SEXO_V1 */
  let h = '';
  if (!fechas.length) h = '<b>RUTAS POR RETORNAR (' + dmy_(ini) + ' al ' + dmy_(lim) + ')</b><br>Sin retornos programados en el rango.<br><br>';
  else { h = '<b>RUTAS POR RETORNAR (' + dmy_(ini) + ' al ' + dmy_(lim) + ') — ' + out.resumen.personas + ' persona(s) en ' + rutas + ' ruta(s)</b><table style="border-collapse:collapse;font-family:Tahoma;font-size:10pt;margin:6px 0 14px;"><tr><th ' + TH + '>Fecha retorno</th><th ' + TH + '>Fundo / Sector</th><th ' + TH + '>Ruta</th><th ' + TH + '>Código</th><th ' + TH + '>Organización</th><th ' + TH + '>Personas</th></tr>';
    fechas.forEach(F => { F.fundos.forEach(S => { S.rutas.forEach(x => { const org = Object.keys(x.empresas).map(e => escH(e) + (Object.keys(x.empresas).length > 1 ? ' ' + x.empresas[e] : '')).join(' / ');
      h += '<tr><td ' + TD + '><b>' + dmy_(F.fecha) + '</b></td><td ' + TD + '>' + escH(S.fundo) + '</td><td ' + TD + '>' + escH(x.ruta) + '</td><td ' + TDC + '>' + escH(x.codigo || '') + '</td><td ' + TD + '>' + org + '</td><td ' + TDC + '><b>' + x.cant + '</b></td></tr>'; }); });
      h += '<tr><td colspan="5" style="border:1px solid #999;padding:3px 8px;background:#FFF8E1;text-align:right;"><b>Total ' + dmy_(F.fecha) + '</b></td><td style="border:1px solid #999;padding:3px 8px;background:#FFF8E1;text-align:center;"><b>' + F.total + '</b></td></tr>'; });
    h += '</table>'; }
  out.asunto = 'Rutas por retornar ' + dmy_(ini) + ' al ' + dmy_(lim) + ' - ' + out.resumen.personas + ' persona(s) / ' + rutas + ' ruta(s)';
  out.html = '<div style="font-family:Tahoma;font-size:10pt;">Estimados, buenos días:<br><br>Se comunica el resumen de <b>rutas por retornar</b> (fin de suspensión) del ' + dmy_(ini) + ' al ' + dmy_(lim) + ', para la coordinación con los sectores y jefaturas:<br><br>' + h + 'El detalle nominal se adjunta en Excel.<br><br>Atentamente,<br>Relaciones Laborales</div>';
  out.success = true;
  return out;
}

/* ── _CESES_CORREO_V1 (30-nov-2026): datos del correo para el envio automatico. Lo pide el Apps Script del RR.LL.
   (ces-correo.js) con la sesion del usuario; aqui se decide quien puede y que datos van. El Apps Script solo envia. ── */
const COLS_EXCEL = [['DNI', 'dni'], ['NOMBRES Y APELLIDOS ', 'nombres'], ['EMPRESA', 'empresa'], ['F.INICIO', 'f_inicio'], ['F.DE RENOVACIÓN DE CONTRATO', 'f_renovacion'], ['F.DE TERMINO DE CONTRATO', 'f_termino'],
  ['FUNDO', 'fundo'], ['CARGO', 'cargo'], ['DIRECCION', 'direccion'], ['AÑOS', 'anios'], ['MESES', 'meses'], ['DIAS', 'dias'], ['ESTADO', 'estado'], ['RUTA', 'ruta'], ['CODIGO', 'codigo'], ['FUNDO / ZONA', 'fundo_zona'], ['ESTATUS ', 'estatus'],
  ['Semana / Mes', 'semana_mes'], ['Fecha DE FIRMA DEL Documento', 'fecha_firma'], ['MES ', 'mes'], ['AÑO', 'anio'], ['Fecha Doc.', 'fecha_doc'], ['Fecha Inicio SL', 'fecha_inicio_sl'], ['Fecha Fin SL', 'fecha_fin_sl'],
  ['Fecha Retorno a Labores', 'fecha_retorno'], ['Cant. Días', 'cant_dias'], ['Observación', 'observacion'], ['Estado Retorno', 'estado_retorno'], ['FECHA DE PAGO ', 'fecha_pago'], ['status 02', 'status02'],
  ['RESPONSABLE SECTOR', 'responsable_sector'], ['APOYOS', 'apoyos'], ['HORARIO FIRMA', 'horario_firma']];
const MAX_CORREO = 5000;
const celdaX = v => v == null ? '' : String(v);
async function cesCorreoDatos(b, cs, sede, usuario) {
  const tipo = String(b.tipo || '');
  if (tipo === 'programado') {
    const p = await cesProgramado(b, cs);
    if (!p.success) return p;
    if (!p.resumen.totales.registros) return { success: false, error: 'No hay nada programado con esas fechas de documento.' };
    if (p.resumen.totales.registros > MAX_CORREO) return { success: false, error: 'Hay más de ' + MAX_CORREO + ' registros en ese rango: acorta las fechas para enviarlo por correo.' };
    const r = await pg().query(`SELECT ${COLS.join(', ')} FROM rl.ces_programacion WHERE ${cs} AND fecha_doc >= $1 AND fecha_doc <= $2 ORDER BY fecha_doc, id LIMIT ${MAX_CORREO}`, [p.desde, p.hasta]);
    return { success: true, tipo, asunto: p.asunto, html: p.html, hoja: 'Programado', nombre: 'Programado_' + p.desde + (p.hasta !== p.desde ? '_a_' + p.hasta : ''), cabecera: COLS_EXCEL.map(c => c[0]).concat(['SEDE', 'SEXO']),
      filas: (await conSexo_(r.rows)).map(x => COLS_EXCEL.map(c => /^(fecha_|f_)/.test(c[1]) ? (iso_(x[c[1]]) ? dmy_(iso_(x[c[1]])) : celdaX(x[c[1]])) : celdaX(x[c[1]])).concat([sedeFila_(x.empresa), x.sexo || ''])), total: r.rows.length, usuario };
  }
  if (tipo === 'retornos') {
    const t = await cesRetornos(b, cs);
    if (!t.success) return t;
    if (!t.resumen.personas) return { success: false, error: 'No hay retornos en ese rango.' };
    return { success: true, tipo, asunto: t.asunto, html: t.html, hoja: 'Retornos', nombre: 'Retornos_' + t.desde + '_' + t.hasta, cabecera: ['FECHA RETORNO', 'FUNDO / SECTOR', 'RUTA', 'CODIGO', 'DNI', 'NOMBRES', 'ORGANIZACION', 'INICIO SL', 'FIN SL', 'DIAS', 'ESTADO RETORNO', 'SEDE', 'SEXO'],
      filas: t.detalle.map(x => [dmy_(x.retorno), x.fundo, x.ruta, x.codigo || '', x.dni, x.nombres, x.empresa, dmy_(x.inicio_sl), dmy_(x.fin_sl), celdaX(x.dias), x.estado_retorno || '', x.sede, x.sexo || ''].map(celdaX)), total: t.detalle.length, usuario };
  }
  return { success: false, error: 'Tipo de correo no válido.' };
}
/* ── _CESES_COMPARATIVO_V1 (2-dic-2026, Joel): Piura frente a Olmos por rango de Fecha Doc. Solo para quien ve las DOS
   sedes (alcance general sin una sede elegida): a los demas no se les entrega nada de la otra sede. Solo conteos. ── */
const MAX_DIAS_COMPARATIVO = 366;
async function cesComparativo(b, cs, sede) {
  if (sede !== 'TODO') throw new ErrorUsuario('El comparativo entre sedes es solo para quien tiene acceso a las dos sedes y está viendo ambas.');
  const R = rango_(b, MAX_DIAS_COMPARATIVO);
  const SED = "CASE WHEN " + condSede('OLMOS') + " THEN 'OLMOS' ELSE 'PIURA' END";
  const CNT = `count(*)::int AS total, count(*) FILTER (WHERE estatus = 'FINIQUITO')::int AS finiquitos, count(*) FILTER (WHERE estatus LIKE 'SUSPENSI%')::int AS suspensiones,
      count(*) FILTER (WHERE estatus = 'SIN EFECTO')::int AS sin_efecto`;
  const g = await pg().query(`SELECT ${SED} AS sede, ${CNT}, count(DISTINCT dni)::int AS trabajadores FROM rl.ces_programacion WHERE fecha_doc >= $1 AND fecha_doc <= $2 GROUP BY 1`, [R.desde, R.hasta]);
  const m = await pg().query(`SELECT left(fecha_doc, 7) AS mes, ${SED} AS sede, ${CNT} FROM rl.ces_programacion WHERE fecha_doc >= $1 AND fecha_doc <= $2 GROUP BY 1, 2 ORDER BY 1, 2`, [R.desde, R.hasta]);
  /* retornos: misma regla que "Rutas por retornar" (fecha de retorno, o el dia siguiente al fin de la suspension si no la tiene) */
  const t = await pg().query(`SELECT ${SED} AS sede, count(*)::int AS retornos FROM rl.ces_programacion WHERE estatus LIKE 'SUSPENSI%'
      AND ((fecha_retorno >= $1 AND fecha_retorno <= $2) OR (coalesce(fecha_retorno, '') = '' AND fecha_fin_sl >= $3 AND fecha_fin_sl <= $4)) GROUP BY 1`,
    [R.desde, R.hasta, toISO_(addDays_(parseISO_(R.desde), -1)), toISO_(addDays_(parseISO_(R.hasta), -1))]);
  const cero = () => ({ total: 0, finiquitos: 0, suspensiones: 0, sin_efecto: 0, otros: 0, trabajadores: 0, retornos: 0 });
  const sedes = { PIURA: cero(), OLMOS: cero() };
  g.rows.forEach(x => { const S = sedes[x.sede]; if (!S) return; S.total = x.total; S.finiquitos = x.finiquitos; S.suspensiones = x.suspensiones; S.sin_efecto = x.sin_efecto; S.otros = x.total - x.finiquitos - x.suspensiones - x.sin_efecto; S.trabajadores = x.trabajadores; });
  t.rows.forEach(x => { if (sedes[x.sede]) sedes[x.sede].retornos = x.retornos; });
  const pm = {}; m.rows.forEach(x => { const M = pm[x.mes] = pm[x.mes] || { mes: x.mes, PIURA: cero(), OLMOS: cero() }; const S = M[x.sede]; if (!S) return; S.total = x.total; S.finiquitos = x.finiquitos; S.suspensiones = x.suspensiones; S.sin_efecto = x.sin_efecto; S.otros = x.total - x.finiquitos - x.suspensiones - x.sin_efecto; });
  return { success: true, desde: R.desde, hasta: R.hasta, sedes, porMes: Object.keys(pm).sort().map(k => pm[k]) };
}

const ESCRIBEN = { cesGrabar: 1, cesModificar: 1, cesCorreoDatos: 1, cesResponsableGuardar: 1, cesFirmaGuardar: 1, cesEliminar: 1 };
const MSG_SIN_PROGRAMAR = 'Tu acceso a Finiquitos y suspensiones es solo de consulta. Para programar, modificar o enviar correos, solicítalo al Coordinador de Relaciones Laborales.';

/* ═══ _CESES_ALERTAS_V1 (02-dic-2026, pedido de Joel) — alertas diarias de Finiquitos y suspensiones dentro del RR.LL.
   Reemplaza los dos correos diarios del sistema anterior (enviarAlertasDiarias y correoRutasNuevos, apagados el 2-dic).
   Cuatro bloques, por sede: 1) proximos a cumplir 4 anos y 6 meses (indeterminado) en los proximos 60 dias, solo obreros,
   desde el padron; 2) retornos de suspension en los proximos 7 dias; 3) suspension acumulada en el ano >= 75 dias (tope 90);
   4) rutas con TODO su personal suspendido con menos de 30 dias de trabajo.
   · cesAlertas: con sesion (casilla navCeses), su sede; trae el detalle nominal para el Excel.
   · cesAlertasResumen: SOLO para el Apps Script del RR.LL. con la clave interna (correo diario); solo conteos, sin nombres ni DNI. ═══ */
const ALERTA_DIAS_INDET = 60, ALERTA_DIAS_RET = 7, ALERTA_ACUM = 75, ALERTA_TOPE = 90, ALERTA_DIAS_NUEVOS = 30;
function fundoAl_(x) { return String(x.fundo_zona || x.fundo || '').toUpperCase().trim() || '(SIN FUNDO)'; }
function retornoAl_(x) { const ret = iso_(x.fecha_retorno); if (ret) return ret; const fin = iso_(x.fecha_fin_sl); return fin ? toISO_(addDays_(parseISO_(fin), 1)) : null; }
const NUM_DIAS_SQL = "coalesce(nullif(regexp_replace(coalesce(cant_dias::text, ''), '[^0-9.]', '', 'g'), '')::numeric, 0)";
async function alertasCalc_(sede, conDetalle) {
  const hoy = hoyLima(), H = parseISO_(hoy), lim = toISO_(addDays_(H, ALERTA_DIAS_RET)), anio = hoy.slice(0, 4), cs = condSede(sede);
  /* 1) proximos a indeterminado (padron de la sede) */
  const indet = [];
  for (const p of PADRONES) {
    if (sede !== 'TODO' && p.sede !== sede) continue;
    try {
      if (p.sede === 'OLMOS') { const e = await pg().query('SELECT to_regclass($1) AS t', [p.tabla]); if (!e.rows[0] || !e.rows[0].t) continue; }
      const r = await pg().query(`SELECT btrim(dni::text) AS dni, nombre_completo::text AS nombres, empresa::text AS empresa, zona_labor::text AS fundo,
          oficio::text AS cargo, tipo_regimen::text AS regimen, to_char(fecha_inicio, 'YYYY-MM-DD') AS ini FROM ${p.tabla}
          WHERE fecha_inicio IS NOT NULL AND fecha_inicio > ($1::date - interval '4 years 7 months') AND fecha_inicio < ($1::date - interval '4 years 3 months')`, [hoy]);
      r.rows.forEach(x => {
        if (clasificarRegimen_(x.regimen, x.cargo) === 'EMPLEADO') return;
        const d = parseISO_(x.ini); if (!d) return;
        const f46 = new Date(Date.UTC(d.getUTCFullYear() + 4, d.getUTCMonth() + 6, d.getUTCDate()));
        const faltan = diffDias_(H, f46);
        if (faltan < 0 || faltan > ALERTA_DIAS_INDET) return;
        indet.push({ dni: dni8(x.dni), nombres: x.nombres, empresa: x.empresa, fundo: String(x.fundo || '').toUpperCase().trim() || '(SIN FUNDO)', f_inicio: x.ini, cumple: toISO_(f46), faltan_dias: faltan, sede: p.sede });
      });
    } catch (e) { if (p.sede !== 'OLMOS') throw e; }
  }
  indet.sort((a, b) => a.faltan_dias - b.faltan_dias || a.fundo.localeCompare(b.fundo));
  /* 2) retornos de los proximos 7 dias  y  4) rutas con todo su personal nuevo (suspendidos que aun no retornan) */
  const rs = await pg().query(`SELECT dni, nombres, empresa, fundo, fundo_zona, ruta, codigo, f_inicio, fecha_doc, fecha_inicio_sl, fecha_fin_sl, fecha_retorno FROM rl.ces_programacion
     WHERE ${cs} AND estatus LIKE 'SUSPENSI%' AND (fecha_retorno >= $1 OR (coalesce(fecha_retorno, '') = '' AND fecha_fin_sl >= $2))`, [hoy, toISO_(addDays_(H, -1))]);
  const ret = {}, retDet = [], gr = {};
  rs.rows.forEach(x => {
    const r = retornoAl_(x); if (!r || r < hoy) return;
    const fz = fundoAl_(x), ruta = String(x.ruta || '(SIN RUTA)').toUpperCase().trim(), cod = codigoTxt_(x.codigo), dni = String(x.dni || '').trim();
    if (r <= lim) {
      const k = r + '|' + fz, R = ret[k] = ret[k] || { fecha: r, fundo: fz, rutas: {}, d: {} };
      R.rutas[ruta + '\u0001' + cod] = 1; if (dni) R.d[dni] = 1;
      if (conDetalle) retDet.push({ dni, nombres: x.nombres, empresa: x.empresa, fundo: fz, ruta, codigo: cod, retorno: r, sede: sedeFila_(x.empresa) });
    }
    const kg = fz + '|' + ruta + '|' + cod, G = gr[kg] = gr[kg] || { fundo: fz, ruta, codigo: cod, personas: 0, nuevos: 0, retorno: r, d: {} };
    if (!dni || G.d[dni]) return; G.d[dni] = 1; G.personas++; if (r < G.retorno) G.retorno = r;
    const ini = parseISO_(iso_(x.f_inicio)), ref = parseISO_(iso_(x.fecha_doc) || iso_(x.fecha_inicio_sl) || hoy);
    if (ini && ref && diffDias_(ini, ref) < ALERTA_DIAS_NUEVOS) G.nuevos++;
  });
  const retornos = Object.keys(ret).sort().map(k => ({ fecha: ret[k].fecha, fundo: ret[k].fundo, rutas: Object.keys(ret[k].rutas).length, personas: Object.keys(ret[k].d).length }));
  const rutasNuevas = Object.keys(gr).map(k => gr[k]).filter(g => g.personas > 0 && g.nuevos === g.personas)
    .map(g => ({ fundo: g.fundo, ruta: g.ruta, codigo: g.codigo, personas: g.personas, retorno: g.retorno }))
    .sort((a, b) => a.retorno.localeCompare(b.retorno) || a.fundo.localeCompare(b.fundo) || a.ruta.localeCompare(b.ruta));
  /* 3) suspension acumulada en el ano */
  const ra = await pg().query(`SELECT dni, max(nombres) AS nombres, max(empresa) AS empresa, sum(${NUM_DIAS_SQL}) AS dias, count(*) AS suspensiones,
       (array_agg(coalesce(nullif(fundo_zona, ''), fundo) ORDER BY fecha_inicio_sl DESC))[1] AS fundo FROM rl.ces_programacion
     WHERE ${cs} AND estatus LIKE 'SUSPENSI%' AND left(coalesce(fecha_inicio_sl, ''), 4) = $1 GROUP BY dni HAVING sum(${NUM_DIAS_SQL}) >= $2`, [anio, ALERTA_ACUM]);
  const acF = {}, acDet = [];
  ra.rows.forEach(x => {
    const fz = String(x.fundo || '').toUpperCase().trim() || '(SIN FUNDO)', dias = Number(x.dias) || 0;
    const A = acF[fz] = acF[fz] || { fundo: fz, n75: 0, n90: 0 }; if (dias >= ALERTA_TOPE) A.n90++; else A.n75++;
    if (conDetalle) acDet.push({ dni: String(x.dni), nombres: x.nombres, empresa: x.empresa, fundo: fz, dias, suspensiones: Number(x.suspensiones) || 0, sede: sedeFila_(x.empresa) });
  });
  const inF = {}; indet.forEach(x => { const I = inF[x.fundo] = inF[x.fundo] || { fundo: x.fundo, n: 0, proximo: x.faltan_dias }; I.n++; if (x.faltan_dias < I.proximo) I.proximo = x.faltan_dias; });
  const out = { fecha: hoy, sede, umbrales: { dias_indet: ALERTA_DIAS_INDET, dias_retorno: ALERTA_DIAS_RET, acumulado: ALERTA_ACUM, tope: ALERTA_TOPE, dias_nuevos: ALERTA_DIAS_NUEVOS },
    indet: { total: indet.length, por_fundo: Object.keys(inF).sort().map(k => inF[k]) },
    retornos: { personas: retornos.reduce((n, x) => n + x.personas, 0), rutas: retornos.reduce((n, x) => n + x.rutas, 0), filas: retornos },
    acumulado: { total: ra.rows.length, n90: Object.keys(acF).reduce((n, k) => n + acF[k].n90, 0), por_fundo: Object.keys(acF).sort().map(k => acF[k]) },
    rutas_nuevas: { total: rutasNuevas.length, personas: rutasNuevas.reduce((n, x) => n + x.personas, 0), filas: rutasNuevas } };
  if (conDetalle) out.detalle = { indet, retornos: retDet.sort((a, b) => a.retorno.localeCompare(b.retorno) || a.fundo.localeCompare(b.fundo) || a.ruta.localeCompare(b.ruta)), acumulado: acDet.sort((a, b) => b.dias - a.dias) };
  return out;
}
async function cesAlertas(b, cs, sede) {
  const s = sede === 'TODO' && (b.sede === 'PIURA' || b.sede === 'OLMOS') ? b.sede : sede;
  const out = await alertasCalc_(s, true);
  out.vista = s;   /* la sede de las alertas (atender pone en out.sede la sede del usuario) */
  out.success = true;
  return out;
}
/* Solo para la llamada interna del Apps Script (clave de funciones): un resumen por sede, sin datos personales */
async function atenderInterno(accion) {
  if (accion !== 'cesAlertasResumen') return { status: 404, body: { success: false, error: 'Accion desconocida' } };
  const sedes = {};
  for (const s of ['PIURA', 'OLMOS']) sedes[s] = await alertasCalc_(s, false);
  return { status: 200, body: { success: true, fecha: hoyLima(), sedes, fuente: 'supabase' } };
}

/* ═══ _CESES_FALTANTES_V1 (02-dic-2026, pedido de Joel): lo que faltaba pasar del sistema anterior ═══
   · cesEstadisticas: ultimas 12 semanas (por Fecha Doc.), ultimos 30 dias por fundo y por empresa, retornos de los proximos 14 dias.
     Solo conteos, de la sede del usuario (alcance general puede elegir una sede).
   · cesFirmas / cesResponsableGuardar / cesFirmaGuardar: responsables por fundo y firmas por Fecha Doc. y sector (las que van en
     el correo de lo programado). Guardar exige la casilla ces_programar. Solo fundos / sectores de la sede del usuario.
   · cesEliminar: borra un registro. SOLO jtimoteo. Motivo obligatorio. Antes de borrar se guarda la copia completa del registro
     en rl.ces_modificaciones (tipo ELIMINAR, columna "antes"), para poder recuperarlo. ═══ */
function lunesISO_(iso) { const d = parseISO_(iso); if (!d) return null; return toISO_(addDays_(d, -((d.getUTCDay() + 6) % 7))); }
function vistaSede_(b, sede) { return sede === 'TODO' && (b.sede === 'PIURA' || b.sede === 'OLMOS') ? b.sede : sede; }
async function cesEstadisticas(b, cs, sede) {
  const s = vistaSede_(b, sede), c2 = condSede(s), hoy = hoyLima(), lun = lunesISO_(hoy);
  const desde12 = toISO_(addDays_(parseISO_(lun), -77)), desde30 = toISO_(addDays_(parseISO_(hoy), -29)), hasta14 = toISO_(addDays_(parseISO_(hoy), 14));
  const TIPO = "CASE WHEN upper(estatus) = 'FINIQUITO' THEN 'finiquitos' WHEN upper(estatus) LIKE 'SUSPENSI%' THEN 'suspensiones' WHEN upper(estatus) = 'SIN EFECTO' THEN 'sin_efecto' END";
  const r = await pg().query(`SELECT fecha_doc, ${TIPO} AS tipo, upper(coalesce(nullif(btrim(fundo_zona), ''), nullif(btrim(fundo), ''), '(SIN FUNDO)')) AS fundo,
      upper(coalesce(nullif(btrim(empresa), ''), '(SIN EMPRESA)')) AS empresa, count(*)::int AS n
    FROM rl.ces_programacion WHERE ${c2} AND fecha_doc >= $1 AND fecha_doc <= $2 GROUP BY 1, 2, 3, 4`, [desde12, hoy]);
  const sem = {}; for (let i = 0; i < 12; i++) { const w = toISO_(addDays_(parseISO_(lun), -7 * (11 - i))); sem[w] = { semana: w, finiquitos: 0, suspensiones: 0, sin_efecto: 0 }; }
  const fundos = {}, emps = {}, tot30 = { finiquitos: 0, suspensiones: 0, sin_efecto: 0 };
  r.rows.forEach(x => {
    if (!x.tipo) return; const fd = iso_(x.fecha_doc); if (!fd) return;
    const w = lunesISO_(fd); if (sem[w]) sem[w][x.tipo] += x.n;
    if (fd >= desde30) {
      const F = fundos[x.fundo] = fundos[x.fundo] || { fundo: x.fundo, finiquitos: 0, suspensiones: 0, sin_efecto: 0 }; F[x.tipo] += x.n;
      const E = emps[x.empresa] = emps[x.empresa] || { empresa: x.empresa, finiquitos: 0, suspensiones: 0, sin_efecto: 0 }; E[x.tipo] += x.n;
      tot30[x.tipo] += x.n;
    }
  });
  const rr = await pg().query(`SELECT fecha_retorno, fecha_fin_sl FROM rl.ces_programacion WHERE ${c2} AND upper(estatus) LIKE 'SUSPENSI%'
     AND (fecha_retorno >= $1 OR (coalesce(fecha_retorno, '') = '' AND fecha_fin_sl >= $2))`, [hoy, toISO_(addDays_(parseISO_(hoy), -1))]);
  const ret = {}; for (let i = 0; i <= 14; i++) ret[toISO_(addDays_(parseISO_(hoy), i))] = 0;
  rr.rows.forEach(x => { const t = retornoAl_(x); if (t && t >= hoy && t <= hasta14) ret[t]++; });
  return { success: true, vista: s, hoy, rango: { semanas_desde: desde12, dias30_desde: desde30, hasta: hoy, retornos_hasta: hasta14 },
    semanas: Object.keys(sem).sort().map(k => sem[k]), totales30: tot30, retornos14: Object.keys(ret).sort().reduce((n, k) => n + ret[k], 0),
    por_fundo: Object.keys(fundos).map(k => fundos[k]).sort((a, z) => (z.finiquitos + z.suspensiones + z.sin_efecto) - (a.finiquitos + a.suspensiones + a.sin_efecto) || a.fundo.localeCompare(z.fundo)),
    por_empresa: Object.keys(emps).sort().map(k => emps[k]), retornos: Object.keys(ret).sort().map(k => ({ fecha: k, n: ret[k] })) };
}
const LIM_TXT_ = 200;
function txtF_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || LIM_TXT_); }
function correoOk_(v) { const s = txtF_(v, 120).toLowerCase(); if (!s) return ''; if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(s)) throw new ErrorUsuario('Correo no válido: ' + s); return s; }
function fundosDeSede_(sede) { const out = []; sedesDe_(sede).forEach(s => FUNDOS_SEDE[s].forEach(f => out.push(f))); return out; }
async function cesFirmas(b, cs, sede) {
  const fundos = fundosDeSede_(sede), fd = iso_(b.fecha_doc) || hoyLima();
  const rs = await pg().query('SELECT fundo, analista, correo_analista, supervisor, correo_supervisor, actualizado FROM rl.ces_responsables');
  const resp = {}; rs.rows.forEach(x => { resp[String(x.fundo).toUpperCase().trim()] = x; });
  const responsables = fundos.map(f => { const x = resp[f] || {}; return { fundo: f, analista: x.analista || '', correo_analista: x.correo_analista || '', supervisor: x.supervisor || '', correo_supervisor: x.correo_supervisor || '' }; });
  /* el sector es el Fundo / Zona tal como lo usa el correo de lo programado (clave fecha_doc|sector, sin cambiar mayusculas) */
  const sec = await pg().query(`SELECT coalesce(nullif(btrim(fundo_zona), ''), '(SIN FUNDO)') AS sector, count(*)::int AS n FROM rl.ces_programacion
     WHERE ${cs} AND fecha_doc = $1 GROUP BY 1 ORDER BY 1`, [fd]);
  const fr = await pg().query('SELECT sector, responsable, apoyos, horario, sector_reasignado FROM rl.ces_firmas WHERE fecha_doc = $1', [fd]);
  const fm = {}; fr.rows.forEach(x => { fm[String(x.sector)] = x; });
  const firmas = sec.rows.map(x => { const f = fm[x.sector] || {}; return { sector: x.sector, registros: x.n, responsable: f.responsable || '', apoyos: f.apoyos || '', horario: f.horario || '', sector_reasignado: f.sector_reasignado || '' }; });
  return { success: true, fecha_doc: fd, responsables, firmas };
}
async function cesResponsableGuardar(b, cs, sede) {
  const fundo = txtF_(b.fundo, 60).toUpperCase();
  if (fundosDeSede_(sede).indexOf(fundo) < 0) throw new ErrorUsuario('Ese fundo no es de tu sede.');
  const v = [fundo, txtF_(b.analista), correoOk_(b.correo_analista), txtF_(b.supervisor), correoOk_(b.correo_supervisor)];
  await pg().query(`INSERT INTO rl.ces_responsables (fundo, analista, correo_analista, supervisor, correo_supervisor, actualizado) VALUES ($1, $2, $3, $4, $5, now())
     ON CONFLICT (fundo) DO UPDATE SET analista = EXCLUDED.analista, correo_analista = EXCLUDED.correo_analista, supervisor = EXCLUDED.supervisor, correo_supervisor = EXCLUDED.correo_supervisor, actualizado = now()`, v);
  return { success: true, fundo };
}
async function cesFirmaGuardar(b, cs) {
  const fd = iso_(b.fecha_doc), sector = txtF_(b.sector, 80);
  if (!fd || !sector) throw new ErrorUsuario('Falta la Fecha Doc. o el sector.');
  const ex = await pg().query(`SELECT count(*)::int AS n FROM rl.ces_programacion WHERE ${cs} AND fecha_doc = $1 AND coalesce(nullif(btrim(fundo_zona), ''), '(SIN FUNDO)') = $2`, [fd, sector]);
  if (!ex.rows[0].n) throw new ErrorUsuario('No hay nada programado de tu sede en ese sector y fecha.');
  await pg().query(`INSERT INTO rl.ces_firmas (fecha_doc, sector, responsable, apoyos, horario, sector_reasignado, actualizado) VALUES ($1, $2, $3, $4, $5, $6, now())
     ON CONFLICT (fecha_doc, sector) DO UPDATE SET responsable = EXCLUDED.responsable, apoyos = EXCLUDED.apoyos, horario = EXCLUDED.horario, sector_reasignado = EXCLUDED.sector_reasignado, actualizado = now()`,
    [fd, sector, txtF_(b.responsable), txtF_(b.apoyos), txtF_(b.horario, 60), txtF_(b.sector_reasignado, 60).toUpperCase()]);
  return { success: true, fecha_doc: fd, sector };
}
async function cesEliminar(b, cs, sede, usuario) {
  if (DUENOS.indexOf(usuario) < 0) return { success: false, error: 'Solo el Coordinador de Relaciones Laborales puede eliminar registros.' };
  const id = Number(b.id), motivo = txtF_(b.motivo, 500);
  if (!Number.isInteger(id) || id <= 0) throw new ErrorUsuario('Registro no válido.');
  if (motivo.length < 5) throw new ErrorUsuario('Escribe el motivo (mínimo 5 letras).');
  return conCandado_(async q => {
    const r = await q.query(`SELECT * FROM rl.ces_programacion WHERE ${cs} AND id = $1::bigint`, [id]);
    if (!r.rows.length) return { success: false, error: 'Registro no encontrado (o es de otra sede).' };
    const f = r.rows[0], crypto = require('crypto');
    await q.query('INSERT INTO rl.ces_modificaciones (id_mod, fecha_hora, usuario, id_registro, dni, nombres, tipo, antes, despues, motivo, clave_original, lote_mod) VALUES ($1,$2,$3,$4::bigint,$5,$6,$7,$8,$9,$10,$11,$12)',
      [crypto.randomUUID().replace(/-/g, '').slice(0, 16), ahora_(), usuario, id, f.dni, f.nombres, 'ELIMINAR', JSON.stringify(f), '', motivo, clavePro_(f.dni, f.fecha_doc, f.estatus, f.fecha_inicio_sl), null]);
    await q.query('DELETE FROM rl.ces_programacion WHERE id = $1::bigint', [id]);
    return { success: true, eliminado: id, resumen: [f.dni, f.estatus, iso_(f.fecha_doc) || ''].join(' · ') };
  });
}

const ACCIONES = { cesResumen, cesBuscar, cesHistorial, cesExportar, cesCatalogos, cesValidar, cesGrabar, cesModificarVista, cesModificar, cesModificaciones, cesProgramado, cesRetornos, cesCorreoDatos, cesRuta, cesComparativo, cesAlertas, cesEstadisticas, cesFirmas, cesResponsableGuardar, cesFirmaGuardar, cesEliminar };
/* usuario = el del token verificado (mod/index.js). Devuelve { status, body } */
async function atender(accion, body, usuario) {
  const fn = ACCIONES[accion];
  if (!fn) return { status: 404, body: { success: false, error: 'Accion desconocida' } };
  const u = String(usuario || '').trim().toLowerCase();
  if (!u) return { status: 401, body: { success: false, error: 'Sin sesion valida' } };
  let ok = false;
  try { ok = await permitido(u); } catch (e) { return { status: 503, body: { success: false, error: 'No se pudo comprobar tu acceso en este momento. Intenta de nuevo en unos segundos.' } }; }
  if (!ok) return { status: 403, body: { success: false, sin_acceso: true, error: MSG_SIN_ACCESO } };
  /* _CESES_SEDE_V1: si la sede no se puede determinar NO se entrega nada (se cierra, no se abre) */
  let sede = '', cs = '';
  try { sede = await sedeDe(u); cs = condSede(sede); } catch (e) { return { status: 503, body: { success: false, error: 'No se pudo determinar tu sede en este momento. Intenta de nuevo en unos segundos.' } }; }
  /* _CESES_PROGRAMAR_V1: escribir exige la casilla ces_programar (o ser jtimoteo). Si no se puede comprobar, no se escribe. */
  if (ESCRIBEN[accion]) {
    let pp = false;
    try { pp = await puedeProgramar(u); } catch (e) { return { status: 503, body: { success: false, error: 'No se pudo comprobar tu permiso para programar. Intenta de nuevo en unos segundos.' } }; }
    if (!pp) return { status: 403, body: { success: false, solo_consulta: true, error: MSG_SIN_PROGRAMAR } };
  }
  let out;
  try { out = await fn((body && typeof body === 'object' && !Array.isArray(body)) ? body : {}, cs, sede, u); }
  catch (e) {
    if (e instanceof ErrorUsuario) return { status: 200, body: { success: false, error: e.message } };
    if (e && (e.code === '55P03' || /lock timeout/i.test(String(e.message)))) return { status: 200, body: { success: false, error: 'Otro usuario está grabando en este momento. Espera unos segundos y vuelve a intentar.' } };
    throw e;
  }
  out.fuente = 'supabase';
  out.sede = sede;
  if (accion === 'cesResumen') out.empresas = sede === 'OLMOS' ? empresasOlmos().filter(e => e !== 'OLMOS') : sede === 'PIURA' ? ['RAPEL', 'VERFRUT'] : ['RAPEL', 'VERFRUT'].concat(empresasOlmos().filter(e => e !== 'OLMOS'));
  return { status: 200, body: out };
}
module.exports = { atender, atenderInterno, permitido, CASILLA, CASILLA_PROG, COLS, FUNDOS_SEDE, _sinTildes: sinTildes, _condSede: condSede, _tiempoEntre: tiempoEntre,
  _reglas: { antiguedad_, estadoContrato_, status02_, clasificarRegimen_, obtenerFechaRetorno_, contarDiasCalendario_, contarDomingos_, numSemana_, evaluar_, calcularModificacion_, codigoTxt_, iso_, resumen_ } };
