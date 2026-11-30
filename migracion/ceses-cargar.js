/* ceses-cargar.js — _CESES_V1 (29-nov-2026). Carga UNA VEZ la base ya registrada de finiquitos y suspensiones
   (hoja de Google CESES_SPL_BASE) en las tablas nuevas del RR.LL. en Supabase: rl.ces_programacion, rl.ces_modificaciones,
   rl.ces_responsables y rl.ces_firmas. No toca ninguna otra tabla. No borra ni cambia nada en Google.

   Antes: 1) las tablas deben existir (ceses-crear-tablas.sql);
          2) en la hoja de Google, por cada pestaña: Archivo > Descargar > Valores separados por comas (.csv), y guardar en
             C:\sistema-rl-verfrut\migracion\ceses-datos\  con estos nombres:
               programacion.csv (obligatorio) · modificaciones.csv · responsables_fundo.csv · firmas.csv (opcionales)

   Uso:   cd C:\sistema-rl-verfrut\migracion ; node ceses-cargar.js              -> SOLO REVISA los archivos, no escribe nada
          node ceses-cargar.js --cargar                                          -> carga (se niega si las tablas ya tienen filas)
          node ceses-cargar.js --cargar --reemplazar                             -> vacia las 4 tablas ces_ y vuelve a cargar
   Todo va en una sola transaccion: si algo falla, no queda nada a medias. Muestra solo conteos, nunca nombres ni DNI. */
'use strict';
const fs = require('fs'), path = require('path');
const DIR = process.env.CESES_DIR || path.join(__dirname, 'ceses-datos');
const CARGAR = process.argv.includes('--cargar'), REEMPLAZAR = process.argv.includes('--reemplazar');
const L = t => console.log(t);
const COLS_PROG = ['id', 'dni', 'nombres', 'empresa', 'f_inicio', 'f_renovacion', 'f_termino', 'fundo', 'cargo', 'direccion', 'anios', 'meses', 'dias', 'estado', 'ruta', 'codigo', 'fundo_zona', 'estatus', 'semana_mes', 'fecha_firma', 'mes', 'anio', 'fecha_doc', 'fecha_inicio_sl', 'fecha_fin_sl', 'fecha_retorno', 'cant_dias', 'observacion', 'estado_retorno', 'fecha_pago', 'status02', 'responsable_sector', 'apoyos', 'horario_firma', 'origen', 'creado_en'];
const COLS_MOD = ['id_mod', 'fecha_hora', 'usuario', 'id_registro', 'dni', 'nombres', 'tipo', 'antes', 'despues', 'motivo', 'clave_original', 'lote_mod'];
const FECHAS_PROG = ['f_inicio', 'f_renovacion', 'f_termino', 'fecha_firma', 'fecha_doc', 'fecha_inicio_sl', 'fecha_fin_sl', 'fecha_retorno', 'fecha_pago'];

/* CSV (RFC 4180): comillas dobles, comas y saltos de linea dentro de un campo */
function leerCsv(texto) {
  if (texto.charCodeAt(0) === 0xFEFF) texto = texto.slice(1);
  const filas = []; let fila = [], campo = '', enCom = false, i = 0; const n = texto.length;
  while (i < n) {
    const ch = texto[i];
    if (enCom) {
      if (ch === '"') { if (texto[i + 1] === '"') { campo += '"'; i += 2; continue; } enCom = false; i++; continue; }
      campo += ch; i++; continue;
    }
    if (ch === '"') { enCom = true; i++; continue; }
    if (ch === ',') { fila.push(campo); campo = ''; i++; continue; }
    if (ch === '\r') { i++; continue; }
    if (ch === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; i++; continue; }
    campo += ch; i++;
  }
  if (enCom) throw new Error('El archivo termina con una comilla sin cerrar');
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}
const limpio = v => { const s = String(v == null ? '' : v).replace(/\u00a0/g, ' ').trim(); return s === '' ? null : s; };
const dni8 = v => { let s = String(v == null ? '' : v).trim().replace(/\.0+$/, ''); if (/^\d{1,8}$/.test(s)) while (s.length < 8) s = '0' + s; return s === '' ? null : s; };
/* fecha -> AAAA-MM-DD si se reconoce (AAAA-MM-DD, DD/MM/AAAA, AAAA-MM-DD hh:mm...); si no, se deja el texto tal cual y se cuenta */
function fecha(v, cuenta) {
  const s = limpio(v); if (s == null) return null;
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/); if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  cuenta.raras++; return s;
}
function tabla(archivo, colsEsperadas, obligatorio) {
  /* se busca en ceses-datos y, si no esta, en Descargas con el nombre que pone Google ("CESES_SPL_BASE - programacion.csv") */
  const DESC = path.join(process.env.USERPROFILE || process.env.HOME || '', 'Downloads'), G = 'CESES_SPL_BASE - ' + archivo;
  const p = [path.join(DIR, archivo), path.join(DIR, G), path.join(DESC, G), path.join(DESC, archivo)].filter(x => fs.existsSync(x))[0];
  if (!p) { if (obligatorio) throw new Error('Falta ' + archivo + ' (ni en ' + DIR + ' ni en ' + DESC + ')'); return null; }
  L('   archivo: ' + p + ' · descargado el ' + fs.statSync(p).mtime.toLocaleString('es-PE'));
  const filas = leerCsv(fs.readFileSync(p, 'utf8'));
  if (!filas.length) throw new Error(archivo + ' está vacío');
  const cab = filas[0].map(c => String(c || '').trim().toLowerCase());
  return { archivo, cab, filas: filas.slice(1).filter(f => f.some(c => String(c || '').trim() !== '')), idx: c => cab.indexOf(c), faltan: (colsEsperadas || []).filter(c => cab.indexOf(c) < 0) };
}
function preparar() {
  const out = { avisos: [] };
  /* programacion */
  const P = tabla('programacion.csv', COLS_PROG, true);
  if (P.faltan.length) throw new Error('programacion.csv no tiene estas columnas: ' + P.faltan.join(', ') + '. ¿Es la pestaña correcta, con su fila de títulos?');
  const cuenta = { raras: 0 }, vistos = new Set(), prog = []; let sinId = 0, repetidos = 0;
  for (const f of P.filas) {
    const idTxt = String(f[P.idx('id')] || '').trim().replace(/\.0+$/, '');
    if (!/^\d+$/.test(idTxt)) { sinId++; continue; }
    if (vistos.has(idTxt)) { repetidos++; continue; } vistos.add(idTxt);
    prog.push(COLS_PROG.map(c => c === 'id' ? idTxt : c === 'dni' ? dni8(f[P.idx(c)]) : FECHAS_PROG.indexOf(c) >= 0 ? fecha(f[P.idx(c)], cuenta) : limpio(f[P.idx(c)])));
  }
  if (repetidos) throw new Error('programacion.csv tiene ' + repetidos + ' id repetidos: no se carga hasta revisarlo');
  if (sinId) out.avisos.push('programacion: ' + sinId + ' fila(s) sin id numérico se omiten');
  if (cuenta.raras) out.avisos.push('programacion: ' + cuenta.raras + ' fecha(s) con formato no reconocido se guardan tal cual');
  out.prog = prog;
  /* modificaciones */
  const M = tabla('modificaciones.csv', COLS_MOD, false); out.mod = [];
  if (M) { if (M.faltan.length) throw new Error('modificaciones.csv no tiene: ' + M.faltan.join(', '));
    const v2 = new Set();
    for (const f of M.filas) { const id = limpio(f[M.idx('id_mod')]); if (!id || v2.has(id)) continue; v2.add(id);
      out.mod.push(COLS_MOD.map(c => { const x = f[M.idx(c)]; if (c === 'id_registro') { const s = String(x || '').trim().replace(/\.0+$/, ''); return /^\d+$/.test(s) ? s : null; } return c === 'dni' ? dni8(x) : limpio(x); })); } }
  else out.avisos.push('modificaciones.csv no está: esa tabla queda vacía');
  /* responsables: por posicion (fundo, analista, correo_analista, supervisor, correo_supervisor) */
  const R = tabla('responsables_fundo.csv', null, false); out.resp = [];
  if (R) { const v3 = new Set(); for (const f of R.filas) { const fu = limpio(f[0]); if (!fu) continue; const k = fu.toUpperCase(); if (v3.has(k)) continue; v3.add(k); out.resp.push([k, limpio(f[1]), limpio(f[2]), limpio(f[3]), limpio(f[4])]); } }
  else out.avisos.push('responsables_fundo.csv no está: esa tabla queda vacía');
  /* firmas: por posicion (fecha_doc, sector, responsable, apoyos, horario, sector_reasignado) */
  const F = tabla('firmas.csv', null, false); out.firmas = [];
  if (F) { const c2 = { raras: 0 }, v4 = new Set(); for (const f of F.filas) { const fd = fecha(f[0], c2), se = limpio(f[1]); if (!fd || !se) continue; const k = fd + '|' + se; if (v4.has(k)) continue; v4.add(k); out.firmas.push([fd, se, limpio(f[2]), limpio(f[3]), limpio(f[4]), limpio(f[5])]); } }
  else out.avisos.push('firmas.csv no está: esa tabla queda vacía');
  return out;
}
function resumen(prog) {
  const iE = COLS_PROG.indexOf('estatus'), iF = COLS_PROG.indexOf('fecha_doc'), iEm = COLS_PROG.indexOf('empresa');
  const por = (i, f) => { const m = {}; prog.forEach(r => { const k = f ? f(r[i]) : (r[i] || '(vacío)'); m[k] = (m[k] || 0) + 1; }); return Object.keys(m).sort().map(k => k + ': ' + m[k]).join(' · '); };
  const fechas = prog.map(r => r[iF]).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x || '')).sort();
  return ['   por medida    -> ' + por(iE), '   por empresa   -> ' + por(iEm), '   por año (Fecha Doc.) -> ' + por(iF, x => /^\d{4}/.test(x || '') ? x.slice(0, 4) : '(sin fecha)'),
    '   Fecha Doc. desde ' + (fechas[0] || '-') + ' hasta ' + (fechas[fechas.length - 1] || '-')].join('\n');
}
async function insertar(c, tablaSql, cols, filas, porLote) {
  for (let i = 0; i < filas.length; i += porLote) {
    const lote = filas.slice(i, i + porLote), vals = []; let k = 0;
    const marcas = lote.map(f => '(' + f.map(v => { vals.push(v); return '$' + (++k); }).join(',') + ')').join(',');
    await c.query('INSERT INTO ' + tablaSql + ' (' + cols.join(',') + ') VALUES ' + marcas, vals);
  }
}
(async () => {
  L('Carpeta de datos: ' + DIR);
  const d = preparar();
  L('\n=== LO QUE HAY EN LOS ARCHIVOS ===');
  L('programacion: ' + d.prog.length + ' registros\n' + resumen(d.prog));
  L('modificaciones: ' + d.mod.length + ' · responsables por fundo: ' + d.resp.length + ' · firmas: ' + d.firmas.length);
  d.avisos.forEach(a => L('AVISO · ' + a));
  if (!CARGAR) { L('\nSolo revisión: no se escribió nada. Para cargar:  node ceses-cargar.js --cargar'); return; }
  const { Client } = require('pg');
  const ENV = path.join(__dirname, '.env'), m = fs.existsSync(ENV) && fs.readFileSync(ENV, 'utf8').match(/^\s*SUPABASE_DB_URL\s*=\s*(\S+)/m);
  const URL = process.env.CESES_DB_URL || (m && m[1].replace(/^"|"$/g, ''));
  if (!URL) throw new Error('Falta SUPABASE_DB_URL en migracion\\.env');
  const c = new Client({ connectionString: URL, ssl: /localhost|127\.0\.0\.1|\/tmp\//.test(URL) ? false : { rejectUnauthorized: false } }); await c.connect();
  try {
    const T = ['rl.ces_programacion', 'rl.ces_modificaciones', 'rl.ces_responsables', 'rl.ces_firmas'];
    const antes = {}; for (const t of T) antes[t] = Number((await c.query('SELECT count(*)::int AS n FROM ' + t)).rows[0].n);
    L('\n=== EN SUPABASE ANTES === ' + T.map(t => t.replace('rl.', '') + ': ' + antes[t]).join(' · '));
    if (T.some(t => antes[t] > 0) && !REEMPLAZAR) throw new Error('Las tablas ya tienen filas. No se cargó nada. Si de verdad quieres volver a cargar desde cero: node ceses-cargar.js --cargar --reemplazar');
    await c.query('BEGIN');
    if (REEMPLAZAR) await c.query('TRUNCATE ' + T.join(', '));
    await insertar(c, 'rl.ces_programacion', COLS_PROG, d.prog, 500);
    await insertar(c, 'rl.ces_modificaciones', COLS_MOD, d.mod, 500);
    await insertar(c, 'rl.ces_responsables', ['fundo', 'analista', 'correo_analista', 'supervisor', 'correo_supervisor'], d.resp, 500);
    await insertar(c, 'rl.ces_firmas', ['fecha_doc', 'sector', 'responsable', 'apoyos', 'horario', 'sector_reasignado'], d.firmas, 500);
    const n = { prog: Number((await c.query('SELECT count(*)::int AS n FROM rl.ces_programacion')).rows[0].n), mod: Number((await c.query('SELECT count(*)::int AS n FROM rl.ces_modificaciones')).rows[0].n),
      resp: Number((await c.query('SELECT count(*)::int AS n FROM rl.ces_responsables')).rows[0].n), firmas: Number((await c.query('SELECT count(*)::int AS n FROM rl.ces_firmas')).rows[0].n) };
    if (n.prog !== d.prog.length || n.mod !== d.mod.length || n.resp !== d.resp.length || n.firmas !== d.firmas.length) throw new Error('Los conteos no coinciden con los archivos (' + JSON.stringify(n) + '): se deshace todo');
    const mx = (await c.query('SELECT COALESCE(max(id), 0)::bigint AS m FROM rl.ces_programacion')).rows[0].m;
    await c.query("SELECT setval('rl.ces_programacion_id_seq', GREATEST($1::bigint, 1))", [mx]);
    await c.query('COMMIT');
    const pes = (await c.query("SELECT pg_size_pretty(pg_total_relation_size('rl.ces_programacion') + pg_total_relation_size('rl.ces_modificaciones') + pg_total_relation_size('rl.ces_responsables') + pg_total_relation_size('rl.ces_firmas')) AS t")).rows[0].t;
    L('\n=== CARGADO Y VERIFICADO === programacion: ' + n.prog + ' · modificaciones: ' + n.mod + ' · responsables: ' + n.resp + ' · firmas: ' + n.firmas);
    L('Id más alto: ' + mx + ' (los registros nuevos seguirán desde ahí) · espacio que ocupan las 4 tablas: ' + pes);
  } catch (e) { try { await c.query('ROLLBACK'); } catch (e2) {} throw e; } finally { await c.end(); }
})().catch(e => { console.error('\nERROR: ' + e.message + '\nNo quedó nada cargado a medias.'); process.exit(1); });
