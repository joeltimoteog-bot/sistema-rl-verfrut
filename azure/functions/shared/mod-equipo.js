'use strict';
/* ═══════════════════════════════════════════════════════════════════════════
   shared/mod-equipo.js — _EQUIPO_V1 (05-dic-2026, pedido de Joel)
   Modulo "Seguimiento del equipo" del Sistema RR.LL.: cuantos registros lleva cada persona del equipo y que
   alertas de plazo tiene, para la jefatura del area (Dora en Bienestar Social; Joel ve las dos areas).
   Reglas (decisiones de Joel):
   · Entra SOLO jtimoteo y quien tenga encendida la casilla "Seguimiento del equipo" (navEquipo) en Acceso a Modulos.
     El usuario sale del token verificado. Si la casilla no se puede leer, no se entrega nada.
   · El equipo = usuarios ACTIVOS (no eliminados) del AREA de quien consulta, segun Gestion de usuarios:
     Bienestar Social ve solo a Bienestar; RR.LL. solo a RR.LL.; jtimoteo elige Bienestar / RR.LL. / Ambas.
   · La sede se respeta como en todo el sistema (Olmos solo Olmos; alcance general elige o ve ambas).
   · Las alertas de Bienestar salen del MISMO calculo del portal de Bienestar (bs/index.js -> resAlertas), con los
     permisos de Bienestar de quien consulta (Hostigamiento solo si lo tiene asignado). Las de RR.LL.: casos abiertos
     con fecha limite vencida o por vencer en 3 dias.
   · Correo diario 7:30: a quien tenga la casilla navEquipo Y la casilla "equipo_correo" (Joel la marca en el modulo o
     en Acceso a Modulos). Cada destinatario recibe solo lo que puede ver. Solo conteos, sin datos de trabajadores.
   Apagar: secreto EQUIPO_MODULO=off (responde 503 y la pantalla avisa).
   ═══════════════════════════════════════════════════════════════════════════ */
const CASILLA = 'navEquipo', CASILLA_CORREO = 'equipo_correo', DUENOS = ['jtimoteo'];
const MSG_SIN_ACCESO = 'No tienes asignado el módulo Seguimiento del equipo. Solicítalo al Coordinador de Relaciones Laborales.';
const BS_TABLAS = [
  { mod: 'Quejas', tablas: ['bs_quejas'] },
  { mod: 'Accidentes', tablas: ['bs_accidentes_casos'] },
  { mod: 'Descansos', tablas: ['bs_descansos'] },
  { mod: 'Subsidios', tablas: ['bs_subsidios'] },
  { mod: 'Lactancia', tablas: ['bs_gs_lactancia'] },
  { mod: 'Rendiciones', tablas: ['bs_rendiciones'] },
  { mod: 'Sugerencias', tablas: ['bs_sugerencias'] },
  { mod: 'Hostigamiento', tablas: ['bs_hostigamiento', 'bs_hostigamiento_olmos'], permiso: 'hostigamiento' }
];
/* tabla de cada modulo de alerta de Bienestar, para saber quien registro el caso (created_by) */
const ALERTA_TABLAS = { Quejas: ['bs_quejas'], Descansos: ['bs_descansos'], Hostigamiento: ['bs_hostigamiento', 'bs_hostigamiento_olmos'], Accidentes: ['bs_accidentes_casos'], Lactancia: ['bs_gs_lactancia'] };

function pg() { const db = require('./db'); if (typeof db.pgDirecto !== 'function') throw new Error('Este modulo solo funciona con Supabase'); return db.pgDirecto(); }
const si = v => v === true || v === 1 || String(v).trim() === '1' || String(v).trim().toLowerCase() === 'true';
const low = s => String(s == null ? '' : s).trim().toLowerCase();
const NN = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
function hoyLima() { return new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10); }
function sumaDias(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function difDias(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
const ymd = v => { if (!v) return ''; if (v instanceof Date) return isNaN(v) ? '' : new Date(v.getTime() - 5 * 3600 * 1000).toISOString().slice(0, 10); const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v)); return m ? m[0] : ''; };
const fechaHora = v => { if (!v) return ''; const d = v instanceof Date ? v : new Date(String(v).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(v)) ? '' : 'Z')); if (isNaN(d)) return ''; return new Date(d.getTime() - 5 * 3600 * 1000).toISOString().slice(0, 16).replace('T', ' '); };
const apagado = () => String(process.env.EQUIPO_MODULO || '').toLowerCase() === 'off';

async function casilla(usuario, modulo) {
  const r = await pg().query('SELECT permitido FROM rl.permisosmodulos WHERE lower(btrim(usuario::text)) = $1 AND modulo::text = $2', [low(usuario), modulo]);
  return !!(r.rows && r.rows.length && si(r.rows[0].permitido));
}
async function permitido(usuario) { const u = low(usuario); if (!u) return false; if (DUENOS.indexOf(u) >= 0) return true; return casilla(u, CASILLA); }

/* usuarios activos (no eliminados) con su area y sede */
/* _EQUIPO_V2: todos los usuarios (activos o no) con su estado y su sexo (campo nuevo de Gestion de usuarios; si la columna aun no existe, vacio) */
async function usuariosTodos() {
  const SD = require('./sede'), { getPool } = require('./db');
  const o = await SD.olmos(await getPool());
  const base = "lower(btrim(usuario::text)) AS usuario, nombre::text AS nombre, rol::text AS rol, correo::text AS correo, sector::text AS sector, upper(coalesce(area, '')) AS area, (coalesce(activo, 1) = 1 AND coalesce(eliminado, 0) = 0) AS vigente";
  let r;
  try { r = await pg().query('SELECT ' + base + ", upper(coalesce(sexo::text, '')) AS sexo FROM rl.usuarios"); }
  catch (e) { r = await pg().query('SELECT ' + base + ", '' AS sexo FROM rl.usuarios"); }
  const info = {}; (o.todos || []).forEach(x => { info[x.usuario] = x; });
  return r.rows.filter(x => x.usuario).map(x => {
    const i = info[x.usuario] || {};
    return { usuario: x.usuario, nombre: String(x.nombre || x.usuario).trim(), rol: x.rol || '', correo: String(x.correo || '').trim(), sector: String(x.sector || '').trim(),
      area: x.area === 'BIENESTAR' ? 'BS' : 'RL', sede: i.alcance === 'GENERAL' ? 'AMBAS' : (i.olmos ? 'OLMOS' : 'PIURA'), vigente: !!x.vigente, sexo: x.sexo === 'F' || x.sexo === 'M' ? x.sexo : '' };
  });
}
async function usuariosActivos() { return (await usuariosTodos()).filter(x => x.vigente); }
async function sedeDe(usuario) {
  const SD = require('./sede'), { getPool } = require('./db');
  const m = await SD.modo(await getPool(), { usuario });
  if (m !== 'PIURA' && m !== 'OLMOS' && m !== 'TODO') throw new Error('sede desconocida');
  return m;
}
const enSede = (sede, m) => sede === 'TODO' || m.sede === 'AMBAS' || m.sede === sede;

let _colsAnulado = null;
async function conAnulado() {
  if (_colsAnulado) return _colsAnulado;
  const todas = []; BS_TABLAS.forEach(b => b.tablas.forEach(t => todas.push(t)));
  const r = await pg().query("SELECT table_name::text AS t, column_name::text AS c FROM information_schema.columns WHERE table_schema = 'rl' AND table_name = ANY($1) AND column_name IN ('anulado', 'created_by', 'created_at')", [todas]);
  const m = {}; r.rows.forEach(x => { (m[x.t] = m[x.t] || {})[x.c] = true; });
  _colsAnulado = m; return m;
}
const NO_ANULADO = "NOT (lower(btrim(coalesce(anulado::text, ''))) ~ '^(s|si|sí|true|1)')";

/* ── calculo principal: la vista de un usuario (area: 'BS' | 'RL' | 'AMBAS'; sede: 'PIURA' | 'OLMOS' | 'TODO') ── */
async function calcular(yo, area, sede, P) {
  const hoy = hoyLima(), mes = hoy.slice(0, 7) + '-01', lim3 = sumaDias(hoy, 3);
  const todosAll = await usuariosTodos(), todos = todosAll.filter(x => x.vigente);
  const porLogin = {}; todosAll.forEach(x => { porLogin[x.usuario] = x; });
  const miembros = todos.filter(m => m.usuario !== yo && DUENOS.indexOf(m.usuario) < 0 && (area === 'AMBAS' || m.area === area) && enSede(sede, m));
  const conocidos = {}; todos.forEach(m => { conocidos[m.usuario] = m.nombre; });   /* solo vigentes: los dados de baja se tratan aparte */
  const porU = {}; miembros.forEach(m => { porU[m.usuario] = Object.assign({}, m, { atenciones: 0, mod: {}, ultimo: '', abiertos: 0, vencidos: 0, porVencer: 0, eti: null }); });
  const logins = Object.keys(porU);
  const marcaUlt = (u, v) => { const f = fechaHora(v); if (f && porU[u] && f > porU[u].ultimo) porU[u].ultimo = f; };
  const verBS = area === 'BS' || area === 'AMBAS', verRL = area === 'RL' || area === 'AMBAS';
  const puede = k => !k || P.esAdmin || !!P.permisos[k];
  if (logins.length) {
    /* atenciones del RR.LL. (las registra cualquier area) */
    const ra = await pg().query("SELECT lower(btrim(usuario_sistema::text)) AS u, count(*) FILTER (WHERE fecha_registro >= $1::date)::int AS mes, max(fecha_registro) AS ult FROM rl.atenciones WHERE lower(btrim(usuario_sistema::text)) = ANY($2) AND coalesce(estado::text, '') !~* '^anul' GROUP BY 1", [mes, logins]);
    ra.rows.forEach(x => { if (porU[x.u]) { porU[x.u].atenciones = x.mes; marcaUlt(x.u, x.ult); } });
    if (verBS) {
      const cols = await conAnulado();
      for (const b of BS_TABLAS) {
        if (!puede(b.permiso)) continue;
        for (const t of b.tablas) {
          const c = cols[t] || {}; if (!c.created_by || !c.created_at) continue;
          const r = await pg().query(`SELECT lower(btrim(created_by::text)) AS u, count(*) FILTER (WHERE created_at >= $1::date)::int AS mes, max(created_at) AS ult FROM rl.${t} WHERE lower(btrim(created_by::text)) = ANY($2)${c.anulado ? ' AND ' + NO_ANULADO : ''} GROUP BY 1`, [mes, logins]);
          r.rows.forEach(x => { const m = porU[x.u]; if (!m || m.area !== 'BS') return; m.mod[b.mod] = (m.mod[b.mod] || 0) + x.mes; marcaUlt(x.u, x.ult); });
        }
      }
    }
  }
  const alertas = []; let quejasPorAtender = [];
  /* alertas de Bienestar: el mismo calculo del portal (con los permisos de Bienestar de quien consulta) */
  if (verBS) {
    const B = require('../bs/index.js')._equipo;
    const ra = await B.resAlertas(await require('./db').getPool(), P);
    const idx = {};
    for (const mod of Object.keys(ALERTA_TABLAS)) {
      idx[mod] = {};
      for (const t of ALERTA_TABLAS[mod]) {
        try {
          const r = await pg().query(`SELECT id::text AS id, ${t === 'bs_gs_lactancia' ? 'codigo::text' : 'NULL::text'} AS codigo, lower(btrim(created_by::text)) AS u FROM rl.${t}`);
          r.rows.forEach(x => { if (x.id) idx[mod][String(x.id)] = x.u; if (x.codigo) idx[mod][String(x.codigo)] = x.u; });
        } catch (e) { /* tabla sin esas columnas: queda sin responsable */ }
      }
    }
    /* _EQUIPO_V2: quejas sin atender por quien las registro (todas las abiertas, con o sin plazo vencido) */
    const qg = {};
    (ra.alertas || []).filter(a => a.modulo === 'Quejas').forEach(a => {
      const u = (idx.Quejas || {})[String(a.id)] || '', x = porLogin[u];
      let k, quien, tipo, sexo = '';
      if (porU[u] && porU[u].area === 'BS') { k = u; quien = porU[u].nombre; tipo = 'miembro'; sexo = porU[u].sexo; }
      else if (x && !x.vigente) { k = 'baja:' + u; quien = x.nombre; tipo = 'baja'; }
      else if (x && x.usuario !== yo && DUENOS.indexOf(x.usuario) < 0) return;   /* de otra sede / otra area */
      else if (x) { k = u; quien = x.nombre; tipo = 'miembro'; sexo = x.sexo; }
      else { k = 'sin'; quien = 'Sin usuario registrado'; tipo = 'sin'; }
      const g = qg[k] || (qg[k] = { clave: k, quien, tipo, sexo, abiertas: 0, vencidas: 0, porVencer: 0, antigua: '' });
      g.abiertas++; if (a.estado === 'rojo') g.vencidas++; else if (a.estado === 'ambar') g.porVencer++;
      if (a.fechaBase && (!g.antigua || a.fechaBase < g.antigua)) g.antigua = a.fechaBase;
    });
    quejasPorAtender = Object.values(qg).sort((p, q) => (p.tipo === 'baja' ? -1 : 0) - (q.tipo === 'baja' ? -1 : 0) || q.vencidas - p.vencidas || q.abiertas - p.abiertas);
    (ra.alertas || []).filter(a => a.estado === 'rojo' || a.estado === 'ambar').forEach(a => {
      const u = (idx[a.modulo] || {})[String(a.id)] || '';
      const m = porU[u] && porU[u].area === 'BS' ? porU[u] : null;
      const xb = porLogin[u];
      if (!m && xb && !xb.vigente) { alertas.push({ area: 'BS', modulo: a.modulo, regla: a.regla, desc: a.descripcion, caso: String(a.id || ''), limite: a.fechaLimite, dias: a.diasRestantes, estado: a.estado === 'rojo' ? 'v' : 'a', responsable: '', responsableNombre: 'Dado de baja: ' + xb.nombre, baja: true, sede: '' }); return; }
      if (!m && u && conocidos[u] && u !== yo && DUENOS.indexOf(u) < 0) return;   /* lo registro alguien que esta fuera de esta vista (otra sede u otra area): no es de este equipo */
      if (!m && u && conocidos[u]) { alertas.push({ area: 'BS', modulo: a.modulo, regla: a.regla, desc: a.descripcion, caso: String(a.id || ''), limite: a.fechaLimite, dias: a.diasRestantes, estado: a.estado === 'rojo' ? 'v' : 'a', responsable: u, responsableNombre: conocidos[u], sede: '' }); return; }
      alertas.push({ area: 'BS', modulo: a.modulo, regla: a.regla, desc: a.descripcion, caso: String(a.id || ''), limite: a.fechaLimite, dias: a.diasRestantes, estado: a.estado === 'rojo' ? 'v' : 'a', responsable: m ? m.usuario : '', responsableNombre: m ? m.nombre : 'Sin responsable registrado', sede: m ? m.sede : '' });
    });
  }
  /* alertas de RR.LL.: casos abiertos con fecha limite (responsable = su supervisor) */
  if (verRL && logins.length) {
    const porNombre = {}; Object.values(porU).filter(m => m.area === 'RL').forEach(m => { porNombre[NN(m.nombre)] = m; });
    const rc = await pg().query("SELECT nro::text AS nro, supervisor::text AS sup, motivo::text AS motivo, fecha_limite::text AS fl, fecha_reg::text AS freg FROM rl.casos WHERE coalesce(estado::text, '') !~* '^CONCLUIDO'");
    rc.rows.forEach(x => {
      const m = porNombre[NN(x.sup)]; if (!m) return;
      if (ymd(x.freg) >= mes) m.mod['Casos'] = (m.mod['Casos'] || 0) + 1;
      const fl = ymd(x.fl); if (!fl) return;
      const d = difDias(hoy, fl);
      m.abiertos++;
      if (fl < hoy || fl <= lim3) alertas.push({ area: 'RL', modulo: 'Casos RR.LL.', regla: 'Fecha límite del caso', desc: 'Caso ' + (x.nro || '') + (x.motivo ? ' · ' + String(x.motivo).slice(0, 60) : ''), caso: x.nro || '', limite: fl, dias: d, estado: fl < hoy ? 'v' : 'a', responsable: m.usuario, responsableNombre: m.nombre, sede: m.sede });
    });
    const rm = await pg().query("SELECT supervisor::text AS sup, count(*)::int AS n FROM rl.casos WHERE fecha_reg::text >= $1 AND coalesce(estado::text, '') ~* '^CONCLUIDO' GROUP BY 1", [mes]);
    rm.rows.forEach(x => { const m = porNombre[NN(x.sup)]; if (m) m.mod['Casos'] = (m.mod['Casos'] || 0) + x.n; });
  }
  /* _EQUIPO_V2: Capacitaciones ETI y Evaluaciones de checklist programadas de cada persona de RR.LL. (este anio) */
  if (verRL && logins.length) {
    try {
      const anio = hoy.slice(0, 4);
      const ctas = await pg().query("SELECT lower(btrim(datos->>'usuario')) AS u, datos->>'supervisorNombre' AS n FROM eti.usuarios_eti");
      const loginDeNombre = {}; ctas.rows.forEach(x => { if (x.u && x.n) loginDeNombre[NN(x.n)] = x.u; });
      const pr = await pg().query("SELECT datos FROM eti.programaciones_eti");
      pr.rows.forEach(x => {
        const d = x.datos || {}, fs = (Array.isArray(d.fechas) && d.fechas.length ? d.fechas : [d.fechaProgramada, d.fechaFin || d.fechaProgramada]).map(ymd).filter(Boolean).sort();
        if (!fs.length || fs[fs.length - 1].slice(0, 4) !== anio) return;
        const lg = loginDeNombre[NN(d.supervisor)] || ''; let m = porU[lg];
        if (!m) Object.values(porU).forEach(z => { if (!m && NN(z.nombre) === NN(d.supervisor)) m = z; });
        if (!m || m.area !== 'RL') return;
        const t = NN(d.tema), k = t.indexOf('CHECKLIST') >= 0 ? 'chk' : (t === 'CAPACITACIONES ETI' || t === 'REFORZAMIENTO') ? 'cap' : '';
        if (!k) return;
        m.eti = m.eti || { cap: { prog: 0, ejec: 0, venc: 0 }, chk: { prog: 0, ejec: 0, venc: 0 } };
        const e = m.eti[k], fin = fs[fs.length - 1];
        e.prog++; if (d.estado === 'ejecutada') e.ejec++; else if (fin < hoy) e.venc++;
      });
    } catch (e) { /* sin datos ETI: el informe muestra guion */ }
  }
  alertas.forEach(a => { const m = porU[a.responsable]; if (!m) return; if (a.estado === 'v') m.vencidos++; else m.porVencer++; if (a.area === 'BS') m.abiertos++; });
  alertas.sort((x, y) => (x.estado === y.estado ? 0 : x.estado === 'v' ? -1 : 1) || (x.dias - y.dias));
  const lista = Object.values(porU).map(m => {
    const casos = Object.values(m.mod).reduce((s, n) => s + n, 0);
    return { usuario: m.usuario, nombre: m.nombre, sexo: m.sexo, area: m.area, sede: m.sede, sector: m.sector, atenciones: m.atenciones, modulos: m.mod, casos, total: m.atenciones + casos, eti: m.eti,
      vencidos: m.vencidos, porVencer: m.porVencer, cumplimiento: m.abiertos ? Math.round(100 * (m.abiertos - m.vencidos) / m.abiertos) : null, ultimo: m.ultimo };
  }).sort((a, b) => b.vencidos - a.vencidos || b.total - a.total || a.nombre.localeCompare(b.nombre, 'es'));
  const porModulo = {}; alertas.forEach(a => { const x = porModulo[a.modulo] || (porModulo[a.modulo] = { modulo: a.modulo, vencidos: 0, porVencer: 0 }); if (a.estado === 'v') x.vencidos++; else x.porVencer++; });
  const conPlazo = lista.filter(m => m.cumplimiento !== null);
  return {
    hoy, mes: hoy.slice(0, 7), equipo: lista, alertas, porModulo: Object.values(porModulo), quejasPorAtender, bajas: alertas.filter(a => a.baja).length,
    kpi: { personas: lista.length, registros: lista.reduce((s, m) => s + m.total, 0), vencidos: alertas.filter(a => a.estado === 'v').length, porVencer: alertas.filter(a => a.estado === 'a').length,
      cumplimiento: conPlazo.length ? Math.round(conPlazo.reduce((s, m) => s + m.cumplimiento, 0) / conPlazo.length) : null }
  };
}

async function permisosDe(usuario, rol) {
  const B = require('../bs/index.js')._equipo;
  const u = { usuario, rol };
  const P = await B.permisosBS(u, {});
  P.sd = await B.sedeBS(await require('./db').getPool(), u);
  return P;
}
async function datosYo(u) {
  const r = await pg().query("SELECT nombre::text AS nombre, rol::text AS rol, upper(coalesce(area, '')) AS area FROM rl.usuarios WHERE lower(btrim(usuario::text)) = $1 LIMIT 1", [u]);
  const x = r.rows[0] || {};
  return { usuario: u, nombre: String(x.nombre || u).trim(), rol: x.rol || '', area: x.area === 'BIENESTAR' ? 'BS' : 'RL', esDueno: DUENOS.indexOf(u) >= 0 };
}
/* destinatarios posibles: jtimoteo + quien tiene la casilla navEquipo; recibe = casilla equipo_correo */
async function destinatarios(todos) {
  const r = await pg().query('SELECT lower(btrim(usuario::text)) AS u, modulo::text AS m, permitido FROM rl.permisosmodulos WHERE modulo::text = ANY($1)', [[CASILLA, CASILLA_CORREO]]);
  const c = {}; r.rows.forEach(x => { (c[x.u] = c[x.u] || {})[x.m] = si(x.permitido); });
  return todos.filter(x => DUENOS.indexOf(x.usuario) >= 0 || (c[x.usuario] && c[x.usuario][CASILLA]))
    .map(x => ({ usuario: x.usuario, nombre: x.nombre, rol: x.rol, area: DUENOS.indexOf(x.usuario) >= 0 ? 'AMBAS' : x.area, correo: x.correo, tieneCorreo: /@/.test(x.correo), recibe: !!(c[x.usuario] && c[x.usuario][CASILLA_CORREO]) }));
}

async function equipoResumen(b, ctx) {
  const yo = ctx.yo;
  let area = yo.area;
  if (yo.esDueno) area = ['BS', 'RL', 'AMBAS'].indexOf(String(b.area || '').toUpperCase()) >= 0 ? String(b.area).toUpperCase() : 'BS';
  const P = await permisosDe(yo.usuario, yo.rol);
  const out = await calcular(yo.usuario, area, ctx.sede, P);
  out.yo = { usuario: yo.usuario, nombre: yo.nombre, area: yo.esDueno ? 'AMBAS' : yo.area, esDueno: yo.esDueno };
  out.area = area;
  out.verHostigamiento = !!(P.esAdmin || P.permisos.hostigamiento);
  if (yo.esDueno) out.destinatarios = await destinatarios(await usuariosActivos());
  return out;
}
async function equipoDestinatario(b, ctx) {
  if (!ctx.yo.esDueno) return { success: false, error: 'Solo el creador del sistema elige a quién le llega el correo.' };
  const u = low(b.usuario), recibe = !!b.recibe;
  if (!/^[a-z0-9._-]{2,60}$/.test(u)) return { success: false, error: 'Usuario inválido.' };
  const lista = await destinatarios(await usuariosActivos());
  const d = lista.filter(x => x.usuario === u)[0];
  if (!d) return { success: false, error: 'Ese usuario no tiene asignado el módulo Seguimiento del equipo (o está inactivo).' };
  if (recibe && !d.tieneCorreo) return { success: false, error: 'Ese usuario no tiene correo registrado en Gestión de usuarios.' };
  const cli = await pg().connect();
  try {
    await cli.query('BEGIN');
    await cli.query('DELETE FROM rl.permisosmodulos WHERE lower(btrim(usuario::text)) = $1 AND modulo::text = $2', [u, CASILLA_CORREO]);
    await cli.query('INSERT INTO rl.permisosmodulos (usuario, modulo, permitido, actualizado, por) VALUES ($1, $2, $3, now(), $4)', [u, CASILLA_CORREO, recibe ? 1 : 0, ctx.yo.usuario]);
    await cli.query('COMMIT');
  } catch (e) { try { await cli.query('ROLLBACK'); } catch (x) {} throw e; } finally { cli.release(); }
  return { success: true, usuario: u, recibe };
}
/* ═══ _EQUIPO_V2: estadisticas de todos los modulos del area y auditoria del equipo ═══ */
function areaDe(b, yo) { return yo.esDueno ? (['BS', 'RL', 'AMBAS'].indexOf(String(b.area || '').toUpperCase()) >= 0 ? String(b.area).toUpperCase() : 'BS') : yo.area; }
function meses6(hoy) { const out = []; const d = new Date(hoy.slice(0, 7) + '-15T12:00:00Z'); for (let i = 5; i >= 0; i--) { const x = new Date(d); x.setUTCMonth(x.getUTCMonth() - i); out.push(x.toISOString().slice(0, 7)); } return out; }
async function equipoEstadisticas(b, ctx) {
  const yo = ctx.yo, area = areaDe(b, yo), hoy = hoyLima(), anio = hoy.slice(0, 4), M6 = meses6(hoy);
  const P = await permisosDe(yo.usuario, yo.rol), pool = await require('./db').getPool();
  const base = await calcular(yo.usuario, area, ctx.sede, P);
  const alertasPor = {}; base.alertas.forEach(a => { const x = alertasPor[a.modulo] || (alertasPor[a.modulo] = { v: 0, a: 0 }); if (a.estado === 'v') x.v++; else x.a++; });
  const modulos = [];
  const add = (clave, n, ic, total, abiertos, meses, alKey) => { const al = alertasPor[alKey || n] || { v: 0, a: 0 }; modulos.push({ clave, n, ic, total, abiertos, vencidos: al.v, porVencer: al.a, meses: M6.map(m => ({ mes: m, n: (meses || {})[m] || 0 })) }); };
  if (area === 'BS' || area === 'AMBAS') {
    const B = require('../bs/index.js')._equipo;
    const D = await B.resDashboard(pool, P);
    const tend = {}; (D.tendencia || []).forEach(t => { tend[t.periodo] = t; });
    const serie = k => { const o = {}; M6.forEach(m => { o[m] = (tend[m] || {})[k] || 0; }); return o; };
    add('quejas', 'Quejas', '📣', D.quejas.total, D.quejas.pendientes, serie('quejas'));
    add('subsidios', 'Subsidios', '💊', D.subsidios.total, Object.keys(D.subsidios.porEstado || {}).filter(e => !/pagad|cerrad|cobrad/i.test(e)).reduce((s2, e) => s2 + D.subsidios.porEstado[e], 0), serie('subsidios'));
    add('accidentes', 'Accidentes', '🚑', D.accidentes.total, D.accidentes.enSeguimiento, serie('accidentes'));
    if (D.hostigamiento && D.hostigamiento.acceso) add('hostigamiento', 'Hostigamiento', '🔒', D.hostigamiento.total, null, serie('hostigamiento'));
    const cols = await conAnulado();
    for (const [clave, n, ic, t, alK] of [['descansos', 'Descansos médicos', '🩺', 'bs_descansos', 'Descansos'], ['lactancia', 'Lactancia', '🤱', 'bs_gs_lactancia', 'Lactancia'], ['rendiciones', 'Rendiciones', '🧾', 'bs_rendiciones'], ['sugerencias', 'Sugerencias', '💡', 'bs_sugerencias']]) {
      const c = cols[t] || {}; if (!c.created_at) continue;
      try {
        const r = await pg().query(`SELECT to_char(created_at, 'YYYY-MM') AS m, count(*)::int AS n FROM rl.${t}${c.anulado ? ' WHERE ' + NO_ANULADO : ''} GROUP BY 1`);
        const mm = {}; let tot = 0; r.rows.forEach(x => { tot += x.n; if (x.m) mm[x.m] = x.n; });
        add(clave, n, ic, tot, null, mm, alK);
      } catch (e) { /* tabla no disponible */ }
    }
  }
  if (area === 'RL' || area === 'AMBAS') {
    const rl = base.equipo.filter(m => m.area === 'RL').map(m => m.usuario);
    if (rl.length) {
      const ra = await pg().query("SELECT to_char(fecha_registro, 'YYYY-MM') AS m, count(*)::int AS n FROM rl.atenciones WHERE lower(btrim(usuario_sistema::text)) = ANY($1) AND fecha_registro >= $2::date AND coalesce(estado::text, '') !~* '^anul' GROUP BY 1", [rl, anio + '-01-01']);
      const mm = {}; let tot = 0; ra.rows.forEach(x => { tot += x.n; mm[x.m] = x.n; });
      add('atenciones', 'Atenciones RR.LL.', '🗂️', tot, null, mm, '-');
    }
    const cs = base.equipo.filter(m => m.area === 'RL').reduce((s2, m) => s2 + ((m.modulos || {}).Casos || 0), 0);
    add('casos', 'Casos RR.LL. (del mes)', '⚖️', cs, base.alertas.filter(a => a.modulo === 'Casos RR.LL.').length, null, 'Casos RR.LL.');
    const et = { cap: { prog: 0, ejec: 0, venc: 0 }, chk: { prog: 0, ejec: 0, venc: 0 } };
    base.equipo.forEach(m => { if (m.eti) ['cap', 'chk'].forEach(k => { et[k].prog += m.eti[k].prog; et[k].ejec += m.eti[k].ejec; et[k].venc += m.eti[k].venc; }); });
    modulos.push({ clave: 'cap_eti', n: 'Capacitaciones ETI', ic: '🎓', total: et.cap.prog, abiertos: et.cap.prog - et.cap.ejec, vencidos: et.cap.venc, porVencer: 0, meses: null });
    modulos.push({ clave: 'chk_eti', n: 'Evaluaciones de checklist', ic: '📋', total: et.chk.prog, abiertos: et.chk.prog - et.chk.ejec, vencidos: et.chk.venc, porVencer: 0, meses: null });
  }
  return { area, hoy, anio, meses: M6, modulos };
}
async function equipoAuditoria(b, ctx) {
  const yo = ctx.yo, area = areaDe(b, yo), hoy = hoyLima(), desde = sumaDias(hoy, -29);
  const P = await permisosDe(yo.usuario, yo.rol);
  const base = await calcular(yo.usuario, area, ctx.sede, P);
  const logins = base.equipo.map(m => m.usuario), filas = {};
  base.equipo.forEach(m => { filas[m.usuario] = { usuario: m.usuario, nombre: m.nombre, sexo: m.sexo, area: m.area, sede: m.sede, dias: 0, ultimoIngreso: '', crear: 0, editar: 0, anular: 0, atenciones: 0 }; });
  if (logins.length) {
    const r1 = await pg().query("SELECT lower(btrim(usuario::text)) AS u, count(DISTINCT (fecha - interval '5 hours')::date)::int AS dias, max(fecha) AS ult FROM rl.login_sesiones WHERE lower(btrim(usuario::text)) = ANY($1) AND resultado::text ILIKE 'ok%' AND fecha >= $2::date GROUP BY 1", [logins, desde]);
    r1.rows.forEach(x => { if (filas[x.u]) { filas[x.u].dias = x.dias; filas[x.u].ultimoIngreso = fechaHora(x.ult); } });
    const r0 = await pg().query("SELECT lower(btrim(usuario::text)) AS u, max(fecha) AS ult FROM rl.login_sesiones WHERE lower(btrim(usuario::text)) = ANY($1) AND resultado::text ILIKE 'ok%' GROUP BY 1", [logins]);
    r0.rows.forEach(x => { if (filas[x.u] && !filas[x.u].ultimoIngreso) filas[x.u].ultimoIngreso = fechaHora(x.ult); });
    try {
      const r2 = await pg().query("SELECT lower(btrim(usuario::text)) AS u, upper(accion::text) AS a, count(*)::int AS n FROM rl.bs_auditoria WHERE lower(btrim(usuario::text)) = ANY($1) AND fecha >= $2::date GROUP BY 1, 2", [logins, desde]);
      r2.rows.forEach(x => { const f = filas[x.u]; if (!f) return; if (x.a === 'CREAR') f.crear += x.n; else if (x.a === 'ACTUALIZAR') f.editar += x.n; else if (x.a === 'ANULAR' || x.a === 'ELIMINAR') f.anular += x.n; });
    } catch (e) { /* sin auditoria de Bienestar */ }
    const r3 = await pg().query("SELECT lower(btrim(usuario_sistema::text)) AS u, count(*)::int AS n FROM rl.atenciones WHERE lower(btrim(usuario_sistema::text)) = ANY($1) AND fecha_registro >= $2::date AND coalesce(estado::text, '') !~* '^anul' GROUP BY 1", [logins, desde]);
    r3.rows.forEach(x => { if (filas[x.u]) filas[x.u].atenciones = x.n; });
  }
  const lista = Object.values(filas).map(f => {
    const d = f.ultimoIngreso ? difDias(f.ultimoIngreso.slice(0, 10), hoy) : null;
    f.diasSinIngresar = d; f.observacion = d === null ? 'Nunca ingresó con su cuenta' : d >= 7 ? 'Sin ingresar hace ' + d + ' días' : (f.dias && !f.crear && !f.atenciones ? 'Ingresa pero no registra' : 'Normal');
    f.alerta = f.observacion !== 'Normal'; return f;
  }).sort((a, b2) => (b2.alerta ? 1 : 0) - (a.alerta ? 1 : 0) || a.nombre.localeCompare(b2.nombre, 'es'));
  return { area, hoy, desde, auditoria: lista };
}
const ACCIONES = { equipoResumen, equipoDestinatario, equipoEstadisticas, equipoAuditoria };

async function atender(accion, body, usuario) {
  const fn = ACCIONES[accion];
  if (!fn) return { status: 404, body: { success: false, error: 'Accion desconocida' } };
  if (apagado()) return { status: 503, body: { success: false, error: 'El módulo está en mantenimiento. Intenta más tarde.' } };
  const u = low(usuario);
  if (!u) return { status: 401, body: { success: false, error: 'Sin sesion valida' } };
  let ok = false;
  try { ok = await permitido(u); } catch (e) { return { status: 503, body: { success: false, error: 'No se pudo comprobar tu acceso en este momento. Intenta de nuevo en unos segundos.' } }; }
  if (!ok) return { status: 403, body: { success: false, sin_acceso: true, error: MSG_SIN_ACCESO } };
  let sede = '', yo = null;
  try { sede = await sedeDe(u); yo = await datosYo(u); } catch (e) { return { status: 503, body: { success: false, error: 'No se pudo determinar tu sede en este momento. Intenta de nuevo en unos segundos.' } }; }
  const out = await fn((body && typeof body === 'object' && !Array.isArray(body)) ? body : {}, { yo, sede });
  if (out.success === undefined) out.success = true;
  out.sede = sede; out.fuente = 'supabase';
  try { const SD = require('./sede'), { getPool } = require('./db'); out.puedeElegirSede = typeof SD.modoReal === 'function' ? (await SD.modoReal(await getPool(), { usuario: u })) === 'TODO' : false; } catch (e) { out.puedeElegirSede = false; }
  return { status: 200, body: out };
}

/* ── correo diario (llamada interna del Apps Script, con la clave del servidor): un envio por destinatario ── */
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function dmy(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
function htmlCorreo(d, nombre, area) {
  const titulo = area === 'BS' ? 'Bienestar Social' : area === 'RL' ? 'RR.LL.' : 'Bienestar Social y RR.LL.';
  const td = 'style="padding:6px 10px;border-bottom:1px solid #e5eaf3"';
  let h = '<div style="font-family:Arial,sans-serif;color:#13213f;max-width:720px">';
  h += '<h2 style="color:#0033a0;margin:0 0 6px">Seguimiento del equipo — ' + esc(titulo) + '</h2>';
  h += '<p style="margin:0 0 14px;color:#5b6785">Resumen del ' + dmy(d.hoy) + ' para ' + esc(nombre) + ' · ambas sedes</p>';
  h += '<p style="font-size:15px"><b>' + d.kpi.personas + '</b> personas · <b>' + d.kpi.registros + '</b> registros en el mes · <b style="color:#b91c1c">' + d.kpi.vencidos + ' vencidos</b> · <b style="color:#b45309">' + d.kpi.porVencer + ' por vencer</b></p>';
  if (d.porModulo.length) { h += '<h3 style="margin:16px 0 6px">Alertas por módulo</h3><table style="border-collapse:collapse;font-size:14px">'; d.porModulo.forEach(m => { h += '<tr><td ' + td + '>' + esc(m.modulo) + '</td><td ' + td + ' align="right"><b style="color:#b91c1c">' + m.vencidos + '</b> vencidos</td><td ' + td + ' align="right"><b style="color:#b45309">' + m.porVencer + '</b> por vencer</td></tr>'; }); h += '</table>'; }
  h += '<h3 style="margin:16px 0 6px">Por persona</h3><table style="border-collapse:collapse;font-size:14px"><tr style="background:#f6f8fc"><th ' + td + ' align="left">Persona</th><th ' + td + '>Registros del mes</th><th ' + td + '>Vencidos</th><th ' + td + '>Por vencer</th><th ' + td + ' align="left">Último registro</th></tr>';
  d.equipo.forEach(m => { h += '<tr><td ' + td + '>' + esc(m.nombre) + '</td><td ' + td + ' align="center">' + m.total + '</td><td ' + td + ' align="center" style="color:#b91c1c;padding:6px 10px;border-bottom:1px solid #e5eaf3"><b>' + m.vencidos + '</b></td><td ' + td + ' align="center"><b>' + m.porVencer + '</b></td><td ' + td + '>' + esc(m.ultimo || '—') + '</td></tr>'; });
  h += '</table>';
  const qa = (d.quejasPorAtender || []).filter(q => q.abiertas);
  if (qa.length) { h += '<h3 style="margin:16px 0 6px">Quejas sin atender, por quien las registró</h3><table style="border-collapse:collapse;font-size:14px">'; qa.forEach(q => { h += '<tr><td ' + td + '>' + esc(q.tipo === 'baja' ? 'Dado de baja: ' + q.quien + ' (reasignar o cerrar)' : q.quien) + '</td><td ' + td + ' align="right">' + q.abiertas + ' abiertas</td><td ' + td + ' align="right"><b style="color:#b91c1c">' + q.vencidas + '</b> vencidas</td></tr>'; }); h += '</table>'; }
  h += '<p style="margin-top:16px;color:#5b6785;font-size:12px">El detalle de cada caso está en el Sistema RR.LL. › Seguimiento del equipo. Este correo solo trae conteos.</p></div>';
  return h;
}
async function atenderInterno(accion) {
  if (accion !== 'equipoCorreoResumen') return { status: 404, body: { success: false, error: 'Accion desconocida' } };
  if (apagado()) return { status: 503, body: { success: false, error: 'apagado' } };
  const lista = (await destinatarios(await usuariosActivos())).filter(x => x.recibe && x.tieneCorreo);
  const envios = [];
  for (const x of lista) {
    try {
      const area = DUENOS.indexOf(x.usuario) >= 0 ? 'AMBAS' : x.area;
      const P = await permisosDe(x.usuario, x.rol);
      const sede = DUENOS.indexOf(x.usuario) >= 0 ? 'TODO' : await sedeDe(x.usuario);
      const d = await calcular(x.usuario, area, sede, P);
      envios.push({ para: x.correo, nombre: x.nombre, asunto: 'Seguimiento del equipo ' + dmy(d.hoy) + ': ' + d.kpi.vencidos + ' vencidos, ' + d.kpi.porVencer + ' por vencer', html: htmlCorreo(d, x.nombre, area) });
    } catch (e) { envios.push({ para: x.correo, nombre: x.nombre, error: String(e.message || e).slice(0, 200) }); }
  }
  return { status: 200, body: { success: true, fecha: hoyLima(), envios, fuente: 'supabase' } };
}

module.exports = { atender, atenderInterno, _calcular: calcular, _destinatarios: destinatarios };
