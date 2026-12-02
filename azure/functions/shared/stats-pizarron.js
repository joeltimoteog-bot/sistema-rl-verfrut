/* ═══════════════════════════════════════════════════════════════════════════
   _STATS_PIZARRON_V1 (01-oct-2026) — "pizarrón" de las cifras de Mi Dashboard
   ---------------------------------------------------------------------------
   ANTES: cada usuario (y cada supervisor con su filtro) hacia que la base
   recorriera la tabla Atenciones 7 veces. Con ~18 personas y rafagas, la base
   S1 se saturaba en horario de trabajo.
   AHORA: la base se lee UNA vez por minuto con 2 consultas agrupadas
   (totales por supervisor/empresa/estado/año/mes y por tipo de documento).
   Ese resumen (pocos cientos/miles de filas) queda en memoria y de ahi se
   arman las cifras de CUALQUIER usuario al instante, sin tocar la base.
   · Mismas reglas que el calculo original (hoy/mes/año en hora de Lima,
     filtros anio = , empresa = , supervisor LIKE '%x%').
   · Al guardar una atencion se invalida (atenciones-guardar) → la siguiente
     lectura ya la incluye.
   · Peticiones simultaneas esperan UNA sola lectura.
   ═══════════════════════════════════════════════════════════════════════════ */
const TTL_MS = 60000;
let _agg = null, _enCurso = null, _gen = 0;

const HOY = "CONVERT(date, SWITCHOFFSET(SYSDATETIMEOFFSET(), '-05:00'))";
const AHORA = "SWITCHOFFSET(SYSDATETIMEOFFSET(), '-05:00')";
/* _SEDE_SERVIDOR_V1 (20-nov-2026): el pizarron agrupa tambien por "fundo de Olmos" y por quien registro, para poder
   separar las cifras por sede (Olmos / Piura) al armar la respuesta de cada usuario. Sin sede, las sumas son las de siempre. */
const SD_FO = "CASE WHEN UPPER(LTRIM(RTRIM(ISNULL(fundo, '')))) IN ('BOMAREA', 'PIRONA', 'MOSQUETA', 'HEFEI', 'LEFKADA') THEN 1 ELSE 0 END";
const SD_US = "LOWER(LTRIM(RTRIM(ISNULL(usuario_sistema, ''))))";
const Q_BASE = `
  SELECT supervisor, empresa, estado, anio, mes, ${SD_FO} AS sd_fo, ${SD_US} AS sd_us,
    SUM(CASE WHEN CONVERT(date, fecha_atencion) = ${HOY} THEN 1 ELSE 0 END) AS hoy,
    SUM(CASE WHEN YEAR(fecha_atencion) = YEAR(${AHORA}) AND MONTH(fecha_atencion) = MONTH(${AHORA}) THEN 1 ELSE 0 END) AS este_mes,
    SUM(CASE WHEN YEAR(fecha_atencion) = YEAR(${AHORA}) THEN 1 ELSE 0 END) AS este_anio,
    COUNT(*) AS n
  FROM Atenciones WITH (NOLOCK)
  GROUP BY supervisor, empresa, estado, anio, mes, ${SD_FO}, ${SD_US}`;
const Q_TIPO = `
  SELECT detalle_documento AS tipo, supervisor, empresa, anio, ${SD_FO} AS sd_fo, ${SD_US} AS sd_us, COUNT(*) AS n
  FROM Atenciones WITH (NOLOCK)
  WHERE detalle_documento IS NOT NULL AND detalle_documento != ''
  GROUP BY detalle_documento, supervisor, empresa, anio, ${SD_FO}, ${SD_US}`;

/* _CAIDAS_V2 (15-oct-2026): antes cada atencion guardada borraba el pizarron y la siguiente lectura
   recorria toda la tabla; con muchos guardando a la vez eran lecturas completas seguidas (y si se
   guardaba mientras se leia, el resultado se descartaba y se volvia a leer). Ahora el pizarron se
   renueva como maximo cada 10 s despues de un guardado: la cifra nueva aparece en segundos. */
const REFRESCO_MIN_MS = 10000;
function invalidar() { _gen++; if (_agg) _agg.ts = Math.min(_agg.ts, Date.now() - TTL_MS + REFRESCO_MIN_MS); }

/* _PIZARRON_FONDO_V1 (24-oct-2026): si ya hay un pizarron (aunque este vencido, hasta 15 min), se devuelve
   AL INSTANTE y la renovacion corre en segundo plano: nadie espera los 2-5 s de la lectura agrupada.
   Solo la primera lectura de la instancia (sin pizarron) espera. */
const VIEJO_MAX_MS = 15 * 60000;
async function leer(pool) {
  if (_agg && Date.now() - _agg.ts < TTL_MS) return _agg;
  if (_agg && Date.now() - _agg.ts < VIEJO_MAX_MS) {
    if (!_enCurso) { try { leerAhora(pool).catch(() => {}); } catch (e) {} }   /* renueva de fondo */
    return _agg;
  }
  return leerAhora(pool);
}
async function leerAhora(pool) {
  if (_enCurso) return _enCurso;
  const gen = _gen;
  _enCurso = (async () => {
    const t0 = Date.now();
    const [b, t] = await Promise.all([pool.request().query(Q_BASE), pool.request().query(Q_TIPO)]);
    const a = { ts: Date.now(), ms: Date.now() - t0, base: b.recordset, tipo: t.recordset };
    _agg = a;
    if (gen !== _gen) a.ts = Date.now() - TTL_MS + REFRESCO_MIN_MS;   /* se guardo algo mientras se leia: se renueva en 10 s */
    return a;
  })().finally(() => { _enCurso = null; });
  return _enCurso;
}

/* comparaciones como SQL Server (intercalacion sin distincion de mayusculas, espacios finales ignorados) */
const nrm = v => (v == null ? null : String(v).replace(/\s+$/, '').toUpperCase());
function pasaFiltro(r, f) {
  if (f.anio != null && Number(r.anio) !== f.anio) return false;
  if (f.empresa != null && nrm(r.empresa) !== f.empresa) return false;
  if (f.supervisor != null && (r.supervisor == null || String(r.supervisor).toUpperCase().indexOf(f.supervisor) < 0)) return false;
  return true;
}
function sumarPor(filas, clave, valido) {
  const m = new Map();
  filas.forEach(r => {
    const v = r[clave];
    if (!valido(v)) return;
    const k = nrm(v);
    const x = m.get(k) || { label: v, n: 0 };
    x.n += Number(r.n) || 0; m.set(k, x);
  });
  return [...m.values()];
}
const noVacio = v => v != null && String(v) !== '';

/* arma la MISMA respuesta que calcularOriginal */
/* _SEDE_SERVIDOR_V1: sede = { modo: 'TODO'|'OLMOS'|'PIURA', o: { usuarios, nombres } } (shared/sede.js). Sin sede o 'TODO': todo. */
function filaOlmos(r, o) {
  if (Number(r.sd_fo) === 1) return true;
  { const em = String(r.empresa == null ? '' : r.empresa).toUpperCase(); if (['OLMOS', 'BOMAREA', 'PIRONA', 'MOSQUETA', 'HEFEI', 'LEFKADA'].some(e => em.indexOf(e) >= 0)) return true; }   /* _ALCANCE_V1 */
  if (r.sd_us && o.usuarios.indexOf(String(r.sd_us)) >= 0) return true;
  const sp = String(r.supervisor == null ? '' : r.supervisor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
  return !!sp && o.nombres.indexOf(sp) >= 0;
}
function filaBienestar(r, o) {   /* _AREA_SERVIDOR_V1 */
  if (r.sd_us && (o.bsUsuarios || []).indexOf(String(r.sd_us)) >= 0) return true;
  const sp = String(r.supervisor == null ? "" : r.supervisor).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toUpperCase();
  return !!sp && (o.bsNombres || []).indexOf(sp) >= 0;
}
function porSede(filas, sede) {
  if (!sede || !sede.o) return filas;
  let out = filas;
  if (sede.modo === "OLMOS" || sede.modo === "PIURA") { const quiereOlmos = sede.modo === "OLMOS"; out = out.filter((r) => filaOlmos(r, sede.o) === quiereOlmos); }
  if (sede.area === "BIENESTAR" || sede.area === "RRLL") { const quiereB = sede.area === "BIENESTAR"; out = out.filter((r) => filaBienestar(r, sede.o) === quiereB); }   /* _AREA_SERVIDOR_V1 */
  return out;
}
function armar(agg, q, sede) {
  const f = {
    anio: q.anio ? parseInt(q.anio, 10) : null,
    empresa: q.empresa ? nrm(q.empresa) : null,
    supervisor: q.supervisor ? String(q.supervisor).toUpperCase() : null
  };
  const B = porSede(agg.base, sede).filter(r => pasaFiltro(r, f));
  const g = { total: 0, hoy: 0, este_mes: 0, este_anio: 0, en_proceso: 0, finalizados: 0 };
  B.forEach(r => {
    const n = Number(r.n) || 0, e = nrm(r.estado);
    g.total += n; g.hoy += Number(r.hoy) || 0; g.este_mes += Number(r.este_mes) || 0; g.este_anio += Number(r.este_anio) || 0;
    if (e === 'EN PROCESO') g.en_proceso += n; else if (e === 'FINALIZADO' || e === 'ENVIADO') g.finalizados += n;   /* _IND_ENVIADO_V1: ENVIADO = atendido */
  });
  const mesMap = new Map(), anioMap = new Map();
  B.forEach(r => {
    const n = Number(r.n) || 0;
    if (r.anio != null) anioMap.set(Number(r.anio), (anioMap.get(Number(r.anio)) || 0) + n);
    if (r.anio != null && r.mes != null) {
      const k = r.anio + '-' + String(r.mes).padStart(2, '0').slice(-2);
      mesMap.set(k, (mesMap.get(k) || 0) + n);
    }
  });
  const por_mes = {}; [...mesMap.keys()].sort().reverse().forEach(k => { por_mes[k] = mesMap.get(k); });
  const por_anio = {}; [...anioMap.keys()].sort((a, b) => b - a).forEach(k => { por_anio[k] = anioMap.get(k); });
  const desc = arr => arr.sort((a, b) => b.n - a.n);
  const por_empresa = {}; desc(sumarPor(B, 'empresa', noVacio)).forEach(x => { por_empresa[x.label] = x.n; });
  const por_estado = {}; desc(sumarPor(B, 'estado', noVacio)).forEach(x => { por_estado[x.label] = x.n; });
  const por_supervisor = {}; desc(sumarPor(B, 'supervisor', noVacio)).slice(0, 20).forEach(x => { por_supervisor[x.label] = x.n; });
  const por_tipo = {}; desc(sumarPor(porSede(agg.tipo, sede).filter(r => pasaFiltro(r, f)), 'tipo', noVacio)).forEach(x => { por_tipo[x.label] = x.n; });
  /* _SEDE_FB_STATS_V2 (21-nov-2026): lo que el panel principal tomaba del resumen GLOBAL de Firebase ahora sale de aqui,
     ya filtrado por sede: empresa y supervisor del mes en curso (ranking y grafico), y empresa por mes (tendencia).
     Son campos NUEVOS: los de siempre no cambian. */
  const empMes = new Map(), supMes = new Map(), mesEmp = new Map();
  B.forEach(r => {
    const n = Number(r.n) || 0, m = Number(r.este_mes) || 0, em = noVacio(r.empresa) ? nrm(r.empresa) : '';
    if (em && r.anio != null && r.mes != null) {
      const k = r.anio + '-' + String(r.mes).padStart(2, '0').slice(-2);
      const x = mesEmp.get(k) || {}; x[em] = (x[em] || 0) + n; mesEmp.set(k, x);
    }
    if (!m) return;
    if (em) empMes.set(em, (empMes.get(em) || 0) + m);
    if (noVacio(r.supervisor)) { const ks = nrm(r.supervisor), y = supMes.get(ks) || { label: r.supervisor, n: 0 }; y.n += m; supMes.set(ks, y); }
  });
  const mes_actual = { por_empresa: {}, por_supervisor: {} };
  [...empMes.keys()].sort().forEach(k => { mes_actual.por_empresa[k] = empMes.get(k); });
  desc([...supMes.values()]).slice(0, 40).forEach(x => { mes_actual.por_supervisor[x.label] = x.n; });
  const por_mes_empresa = {}; [...mesEmp.keys()].sort().reverse().forEach(k => { por_mes_empresa[k] = mesEmp.get(k); });
  return { success: true, resumen_global: g, por_mes, por_anio, por_empresa, por_estado, por_tipo, por_supervisor, mes_actual, por_mes_empresa, fuente: 'AZURE_SQL', pizarron: true };
}

module.exports = { leer, armar, invalidar, TTL_MS, _Q: { Q_BASE, Q_TIPO } };
