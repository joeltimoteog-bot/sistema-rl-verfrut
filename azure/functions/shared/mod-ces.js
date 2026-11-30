/* ═══════════════════════════════════════════════════════════════════════════
   shared/mod-ces.js — _CESES_V1 (29-nov-2026, pedido de Joel)
   Modulo "Finiquitos y suspensiones" del Sistema RR.LL. — PRIMERA VERSION: SOLO CONSULTA.
   POST /api/mod/ces/{cesResumen | cesBuscar | cesHistorial | cesExportar}
   · Datos: rl.ces_programacion (base registrada, migrada de la hoja CESES_SPL_BASE). No escribe nada.
   · Quien entra: SOLO jtimoteo y quien tenga ENCENDIDA la casilla "Finiquitos y suspensiones" (navCeses) en Acceso a
     Modulos. Sin casilla guardada = no entra. El usuario sale del token verificado, nunca del pedido.
   · Sede: la base es de RAPEL y VERFRUT (sede Piura). Un usuario de sede Olmos no recibe registros.
   · Si la casilla no se puede leer (error de base), NO se entrega nada (es informacion sensible: se cierra, no se abre).
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';
const DUENOS = ['jtimoteo'];
const CASILLA = 'navCeses';
const COLS = ['id', 'dni', 'nombres', 'empresa', 'f_inicio', 'f_renovacion', 'f_termino', 'fundo', 'cargo', 'direccion', 'anios', 'meses', 'dias', 'estado', 'ruta', 'codigo', 'fundo_zona', 'estatus', 'semana_mes', 'fecha_firma', 'mes', 'anio', 'fecha_doc', 'fecha_inicio_sl', 'fecha_fin_sl', 'fecha_retorno', 'cant_dias', 'observacion', 'estado_retorno', 'fecha_pago', 'status02', 'responsable_sector', 'apoyos', 'horario_firma', 'origen', 'creado_en'];
const MAX_EXPORTAR = 20000, MAX_BUSCAR = 40, MAX_HISTORIAL = 300;
const MSG_SIN_ACCESO = 'No tienes asignado el módulo de Finiquitos y suspensiones. Solicítalo al Coordinador de Relaciones Laborales.';
const MSG_OTRA_SEDE = 'No cuenta con acceso a la información de la sede Piura.';

function pg() { const db = require('./db'); if (typeof db.pgDirecto !== 'function') throw new Error('Este modulo solo funciona con Supabase'); return db.pgDirecto(); }
const esFecha = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'));
const sinTildes = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const si = v => v === true || v === 1 || String(v).trim() === '1' || String(v).trim().toLowerCase() === 'true';

async function permitido(usuario) {
  const u = String(usuario || '').trim().toLowerCase();
  if (!u) return false;
  if (DUENOS.indexOf(u) >= 0) return true;
  const r = await pg().query('SELECT permitido FROM rl.permisosmodulos WHERE lower(btrim(usuario::text)) = $1 AND modulo::text = $2', [u, CASILLA]);
  return !!(r.rows && r.rows.length && si(r.rows[0].permitido));
}
async function esOlmos(usuario) {
  const SD = require('./sede'), { getPool } = require('./db');
  return (await (SD.modoReal || SD.modo)(await getPool(), { usuario: usuario })) === 'OLMOS';   /* la sede REAL del usuario, no la vista elegida */
}

async function cesResumen() {
  const r = await pg().query(`SELECT count(*)::int AS total,
      count(*) FILTER (WHERE estatus = 'FINIQUITO')::int AS finiquitos,
      count(*) FILTER (WHERE estatus LIKE 'SUSPENSI%')::int AS suspensiones,
      count(*) FILTER (WHERE estatus = 'SIN EFECTO')::int AS sin_efecto,
      count(DISTINCT dni)::int AS trabajadores, min(fecha_doc) AS desde, max(fecha_doc) AS hasta
    FROM rl.ces_programacion`);
  const a = await pg().query(`SELECT left(fecha_doc, 4) AS anio, count(*)::int AS n,
      count(*) FILTER (WHERE estatus = 'FINIQUITO')::int AS finiquitos, count(*) FILTER (WHERE estatus LIKE 'SUSPENSI%')::int AS suspensiones, count(*) FILTER (WHERE estatus = 'SIN EFECTO')::int AS sin_efecto
    FROM rl.ces_programacion WHERE fecha_doc ~ '^[0-9]{4}-' GROUP BY 1 ORDER BY 1`);
  return { success: true, resumen: r.rows[0], porAnio: a.rows };
}
async function cesBuscar(b) {
  const q = String(b.q == null ? '' : b.q).trim();
  if (!q) return { success: false, error: 'Escribe un DNI o un nombre.' };
  const cols = `dni, max(nombres) AS nombres, max(empresa) AS empresa, count(*)::int AS registros,
      count(*) FILTER (WHERE estatus = 'FINIQUITO')::int AS finiquitos, count(*) FILTER (WHERE estatus LIKE 'SUSPENSI%')::int AS suspensiones,
      count(*) FILTER (WHERE estatus = 'SIN EFECTO')::int AS sin_efecto, max(fecha_doc) AS ultima_fecha`;
  let r;
  if (/^\d{6,8}$/.test(q)) {
    r = await pg().query(`SELECT ${cols} FROM rl.ces_programacion WHERE dni = $1 GROUP BY dni`, [('00000000' + q).slice(-8)]);
  } else {
    const pal = sinTildes(q).split(' ').filter(w => w.length >= 2).slice(0, 6);
    if (!pal.length || pal.join('').length < 3) return { success: false, error: 'Escribe al menos 3 letras del nombre o el DNI completo.' };
    const cond = pal.map((w, i) => `translate(upper(nombres), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNAEIOUUN') LIKE $${i + 1}`).join(' AND ');
    r = await pg().query(`SELECT ${cols} FROM rl.ces_programacion WHERE dni IS NOT NULL AND ${cond} GROUP BY dni ORDER BY max(nombres) LIMIT ${MAX_BUSCAR + 1}`, pal.map(w => '%' + w + '%'));
  }
  const hayMas = r.rows.length > MAX_BUSCAR;
  return { success: true, data: r.rows.slice(0, MAX_BUSCAR), hayMas };
}
async function cesHistorial(b) {
  const d = String(b.dni == null ? '' : b.dni).trim();
  if (!/^\d{6,8}$/.test(d)) return { success: false, error: 'DNI no válido.' };
  const r = await pg().query(`SELECT ${COLS.join(', ')} FROM rl.ces_programacion WHERE dni = $1 ORDER BY fecha_doc DESC NULLS LAST, id DESC LIMIT ${MAX_HISTORIAL}`, [('00000000' + d).slice(-8)]);
  return { success: true, data: r.rows };
}
async function cesExportar(b) {
  const desde = String(b.desde || '').trim(), hasta = String(b.hasta || '').trim();
  if (!esFecha(desde) || !esFecha(hasta)) return { success: false, error: 'Indica las dos fechas (desde y hasta).' };
  if (hasta < desde) return { success: false, error: 'La fecha "hasta" no puede ser anterior a la fecha "desde".' };
  const w = ['fecha_doc >= $1', 'fecha_doc <= $2'], v = [desde, hasta];
  const est = sinTildes(b.estatus || '');
  if (est === 'FINIQUITO' || est === 'SIN EFECTO') { v.push(est); w.push('estatus = $' + v.length); }
  else if (est === 'SUSPENSION') w.push("estatus LIKE 'SUSPENSI%'");
  else if (est) return { success: false, error: 'Medida no válida.' };
  const emp = sinTildes(b.empresa || '');
  if (emp === 'RAPEL' || emp === 'VERFRUT') { v.push(emp); w.push('upper(btrim(empresa)) = $' + v.length); }
  else if (emp) return { success: false, error: 'Empresa no válida.' };
  const tot = Number((await pg().query('SELECT count(*)::int AS n FROM rl.ces_programacion WHERE ' + w.join(' AND '), v)).rows[0].n);
  if (b.soloContar === true) return { success: true, total: tot, maximo: MAX_EXPORTAR };
  if (tot > MAX_EXPORTAR) return { success: false, total: tot, maximo: MAX_EXPORTAR, error: 'Ese rango tiene ' + tot + ' registros; el máximo por archivo es ' + MAX_EXPORTAR + '. Acorta las fechas o filtra por medida o empresa.' };
  const r = await pg().query(`SELECT ${COLS.join(', ')} FROM rl.ces_programacion WHERE ${w.join(' AND ')} ORDER BY fecha_doc, fundo_zona, ruta, nombres, id`, v);
  return { success: true, total: tot, columnas: COLS, data: r.rows };
}

const ACCIONES = { cesResumen, cesBuscar, cesHistorial, cesExportar };
/* usuario = el del token verificado (mod/index.js). Devuelve { status, body } */
async function atender(accion, body, usuario) {
  const fn = ACCIONES[accion];
  if (!fn) return { status: 404, body: { success: false, error: 'Accion desconocida' } };
  const u = String(usuario || '').trim().toLowerCase();
  if (!u) return { status: 401, body: { success: false, error: 'Sin sesion valida' } };
  let ok = false;
  try { ok = await permitido(u); } catch (e) { return { status: 503, body: { success: false, error: 'No se pudo comprobar tu acceso en este momento. Intenta de nuevo en unos segundos.' } }; }
  if (!ok) return { status: 403, body: { success: false, sin_acceso: true, error: MSG_SIN_ACCESO } };
  let olmos = false;
  try { olmos = await esOlmos(u); } catch (e) { return { status: 503, body: { success: false, error: 'No se pudo determinar tu sede en este momento. Intenta de nuevo en unos segundos.' } }; }
  if (olmos) return { status: 403, body: { success: false, otra_sede: true, error: MSG_OTRA_SEDE } };
  const out = await fn((body && typeof body === 'object' && !Array.isArray(body)) ? body : {});
  out.fuente = 'supabase';
  return { status: 200, body: out };
}
module.exports = { atender, permitido, CASILLA, COLS, _sinTildes: sinTildes };
