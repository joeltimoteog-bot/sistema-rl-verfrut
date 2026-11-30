/* ═══════════════════════════════════════════════════════════════════════════
   shared/mod-ces.js — _CESES_V1 (29-nov-2026, pedido de Joel)
   Modulo "Finiquitos y suspensiones" del Sistema RR.LL. — PRIMERA VERSION: SOLO CONSULTA.
   POST /api/mod/ces/{cesResumen | cesBuscar | cesHistorial | cesExportar}
   · Datos: rl.ces_programacion (base registrada, migrada de la hoja CESES_SPL_BASE). No escribe nada.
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
  return { success: true, data: r.rows, trabajador: pad.filas[0] || null, padron: pad.estado };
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
  /* _CESES_SEDE_V1: si la sede no se puede determinar NO se entrega nada (se cierra, no se abre) */
  let sede = '', cs = '';
  try { sede = await sedeDe(u); cs = condSede(sede); } catch (e) { return { status: 503, body: { success: false, error: 'No se pudo determinar tu sede en este momento. Intenta de nuevo en unos segundos.' } }; }
  const out = await fn((body && typeof body === 'object' && !Array.isArray(body)) ? body : {}, cs, sede);
  out.fuente = 'supabase';
  out.sede = sede;
  if (accion === 'cesResumen') out.empresas = sede === 'OLMOS' ? empresasOlmos().filter(e => e !== 'OLMOS') : sede === 'PIURA' ? ['RAPEL', 'VERFRUT'] : ['RAPEL', 'VERFRUT'].concat(empresasOlmos().filter(e => e !== 'OLMOS'));
  return { status: 200, body: out };
}
module.exports = { atender, permitido, CASILLA, COLS, _sinTildes: sinTildes, _condSede: condSede, _tiempoEntre: tiempoEntre };
