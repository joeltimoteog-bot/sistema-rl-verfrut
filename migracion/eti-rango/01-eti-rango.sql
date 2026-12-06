-- 01-eti-rango.sql — _ETI_RANGO_V1 (05-dic-2026, decisión de Joel)
-- Capacitaciones ETI programadas con un RANGO de fechas = UNA sola obligación.
--   · Los registros (escaneos del módulo Capacitaciones del RR.LL. con tema ETI, y los registros de Capacitaciones ETI)
--     de cualquier día del rango se SUMAN. Un día del rango sin registro no es falta.
--   · Mientras hoy esté dentro del rango no hay vencida.
--   · El INFORME INF-SC-GH-03 (eti.informes_cap) del mismo supervisor (o de su reemplazo registrado), con alguna fecha
--     dentro del rango, CIERRA la programación: queda "ejecutada" y las demás fechas se cierran.
--   · Si el rango terminó, hubo registros y no hay informe: queda "ejecutada" con informe pendiente
--     (el plazo del informe — 3 días hábiles desde el último día — lo calcula la pantalla con su calendario de días hábiles).
-- Solo temas CAPACITACIONES ETI y REFORZAMIENTO. EVALUACIONES DE CHECKLIST no cambia (se evalúa fecha por fecha).
-- Lo que pone este cálculo queda marcado en datos.cierreRango (auto = true) y se deshace solo si deja de cumplirse
-- (informe borrado, fechas reprogramadas): vuelve el estado que tenía antes.
-- No toca otras tablas. Deshacer: 01-eti-rango-REVERTIR.sql

BEGIN;

CREATE OR REPLACE FUNCTION eti._rg_nn(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT btrim(regexp_replace(lower(translate(coalesce(t, ''), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun')), '\s+', ' ', 'g'))
$$;

-- mismo criterio que esTemaEtiRRLL (kpi-motor): BUENAS PRÁCTICAS SOCIALES... o LEGISLACIÓN LABORAL ... ÉTICA
CREATE OR REPLACE FUNCTION eti._rg_tema_eti(t text) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT upper(eti._rg_nn(t)) LIKE 'BUENAS PRACTICAS SOCIALES%'
      OR (upper(eti._rg_nn(t)) LIKE 'LEGISLACION LABORAL%' AND upper(eti._rg_nn(t)) LIKE '%ETICA%')
$$;

CREATE OR REPLACE FUNCTION eti._rg_fecha(t text) RETURNS date LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN t ~ '^\d{4}-\d{2}-\d{2}' THEN substr(t, 1, 10)::date ELSE NULL END
$$;

-- Cálculo SIN escribir nada: qué haría con cada programación (para revisar antes de aplicar)
CREATE OR REPLACE FUNCTION eti.rangos_calculo(p_hoy date DEFAULT (now() AT TIME ZONE 'America/Lima')::date)
RETURNS TABLE (id text, accion text, tipo text, registros int, nuevo jsonb)
LANGUAGE plpgsql STABLE AS $f$
DECLARE
  cob jsonb := '[]'::jsonb;
BEGIN
  BEGIN
    SELECT CASE WHEN jsonb_typeof((c.datos->>'json')::jsonb) = 'array' THEN (c.datos->>'json')::jsonb ELSE '[]'::jsonb END
      INTO cob FROM eti.config_eti c WHERE c.id = 'coberturas';
  EXCEPTION WHEN others THEN cob := '[]'::jsonb;
  END;
  cob := coalesce(cob, '[]'::jsonb);

  RETURN QUERY
  WITH p AS (
    SELECT pe.id, pe.datos,
      ARRAY(SELECT DISTINCT eti._rg_fecha(v) FROM jsonb_array_elements_text(
              CASE WHEN jsonb_typeof(pe.datos->'fechas') = 'array' AND jsonb_array_length(pe.datos->'fechas') > 0 THEN pe.datos->'fechas'
                   ELSE jsonb_build_array(pe.datos->>'fechaProgramada', coalesce(pe.datos->>'fechaFin', pe.datos->>'fechaProgramada')) END) v
            WHERE eti._rg_fecha(v) IS NOT NULL ORDER BY 1) AS fechas
    FROM eti.programaciones_eti pe
    WHERE upper(btrim(coalesce(pe.datos->>'tema', ''))) IN ('CAPACITACIONES ETI', 'REFORZAMIENTO')
  ), p2 AS (
    SELECT p.*, p.fechas[1] AS ini, p.fechas[array_length(p.fechas, 1)] AS fin,
      ARRAY(SELECT eti._rg_fecha(v) FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(p.datos->'fechasEjecutadas') = 'array' THEN p.datos->'fechasEjecutadas' ELSE '[]'::jsonb END) v
            WHERE eti._rg_fecha(v) IS NOT NULL) AS ejec
    FROM p WHERE array_length(p.fechas, 1) > 0
  ), per AS (   -- logins del supervisor de la programación + reemplazos registrados que cruzan el rango
    SELECT p2.id, array_agg(DISTINCT l) FILTER (WHERE l IS NOT NULL AND l <> '') AS logins
    FROM p2
    LEFT JOIN LATERAL (
      SELECT lower(btrim(u.datos->>'usuario')) AS l FROM eti.usuarios_eti u
       WHERE eti._rg_nn(u.datos->>'supervisorNombre') = eti._rg_nn(p2.datos->>'supervisor')   -- también cuentas ya inactivas: lo que registraron cuenta para su programación
      UNION
      SELECT lower(btrim(c->>'reemplazo')) FROM jsonb_array_elements(cob) c
       WHERE (eti._rg_nn(c->>'titular_nombre') = eti._rg_nn(p2.datos->>'supervisor')
              OR lower(btrim(c->>'titular')) IN (SELECT lower(btrim(u2.datos->>'usuario')) FROM eti.usuarios_eti u2
                                                 WHERE eti._rg_nn(u2.datos->>'supervisorNombre') = eti._rg_nn(p2.datos->>'supervisor')))
         AND eti._rg_fecha(c->>'desde') <= p2.fin
         AND (coalesce(c->>'hasta', '') = '' OR eti._rg_fecha(c->>'hasta') >= p2.ini)
    ) x ON true
    GROUP BY p2.id
  ), reg AS (   -- días con registro dentro del rango (escaneos RR.LL. + Capacitaciones ETI)
    SELECT p2.id, array_agg(DISTINCT d ORDER BY d) FILTER (WHERE d IS NOT NULL) AS dias
    FROM p2 JOIN per ON per.id = p2.id
    LEFT JOIN LATERAL (
      SELECT c.fecha::date AS d FROM rl.cap_cabeceras c
       WHERE per.logins IS NOT NULL AND lower(btrim(c.creada_por)) = ANY (per.logins)
         AND eti._rg_tema_eti(c.tema) AND c.fecha::date BETWEEN p2.ini AND p2.fin
      UNION
      SELECT e FROM unnest(p2.ejec) e WHERE e BETWEEN p2.ini AND p2.fin
      UNION
      SELECT eti._rg_fecha(x->>'real') FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p2.datos->'ejecuciones') = 'array' THEN p2.datos->'ejecuciones' ELSE '[]'::jsonb END) x
       WHERE eti._rg_fecha(x->>'real') BETWEEN p2.ini AND p2.fin
    ) r ON true
    GROUP BY p2.id
  ), inf AS (   -- primer informe del supervisor (o reemplazo) con alguna fecha dentro del rango
    SELECT DISTINCT ON (p2.id) p2.id, i.id AS inf_id, i.datos AS idat
    FROM p2 JOIN per ON per.id = p2.id
    JOIN eti.informes_cap i ON per.logins IS NOT NULL AND lower(btrim(i.datos->>'usuario')) = ANY (per.logins)
         AND eti._rg_tema_eti(i.datos->>'tema')
         AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(i.datos->'fechas') = 'array' THEN i.datos->'fechas' ELSE jsonb_build_array(i.datos->>'fecha') END) f
                      WHERE eti._rg_fecha(f) BETWEEN p2.ini AND p2.fin)
    ORDER BY p2.id, coalesce(i.datos->>'creado', ''), i.id
  ), des AS (   -- cierre deseado
    SELECT p2.id, p2.datos, p2.ini, p2.fin, p2.fechas, p2.ejec, coalesce(array_length(reg.dias, 1), 0) AS nreg, reg.dias, inf.inf_id, inf.idat,
      (p2.datos ? 'cierreRango') AS tiene,
      -- ya ejecutada por su cuenta (todas las fechas registradas, o marcada antes de este cálculo) -> no se toca
      (coalesce(p2.datos->>'estado', '') = 'ejecutada' AND NOT (p2.datos ? 'cierreRango')) AS natural,
      CASE WHEN inf.inf_id IS NOT NULL THEN 'informe'
           WHEN p_hoy > p2.fin AND coalesce(array_length(reg.dias, 1), 0) > 0 THEN 'sin_informe'
           ELSE NULL END AS tipo
    FROM p2 JOIN per ON per.id = p2.id LEFT JOIN reg ON reg.id = p2.id LEFT JOIN inf ON inf.id = p2.id
  ), cal AS (
    SELECT des.*,
      CASE WHEN des.tipo IS NULL THEN NULL ELSE jsonb_strip_nulls(jsonb_build_object(
        'tipo', des.tipo, 'auto', true, 'ini', des.ini, 'fin', des.fin, 'registros', des.nreg,
        'informeExigible', des.fin >= DATE '2026-11-05',   -- el informe INF-SC-GH-03 existe desde el 05-nov-2026
        'diasRegistro', to_jsonb(coalesce(des.dias, '{}'::date[])),
        'informeId', des.inf_id, 'fechaInforme', des.idat->>'fechaInforme',
        'informeCreado', des.idat->>'creado',
        'estadoAntes', coalesce(des.datos->'cierreRango'->>'estadoAntes', des.datos->>'estado', 'pendiente'),
        'ejecutadaEnAntes', CASE WHEN des.tiene THEN des.datos->'cierreRango'->'ejecutadaEnAntes' ELSE des.datos->'ejecutadaEn' END)) END AS cierre
    FROM des
  )
  SELECT cal.id,
    CASE WHEN cal.natural THEN 'nada'
         WHEN cal.tipo IS NOT NULL AND NOT cal.tiene THEN 'cerrar'
         WHEN cal.tipo IS NOT NULL AND (cal.datos->'cierreRango') - 'en' IS DISTINCT FROM cal.cierre THEN 'actualizar'
         WHEN cal.tipo IS NULL AND cal.tiene THEN 'reabrir'
         ELSE 'nada' END,
    CASE WHEN cal.natural THEN 'ejecutada' ELSE coalesce(cal.tipo, CASE WHEN p_hoy < cal.ini THEN 'proxima' WHEN p_hoy <= cal.fin THEN 'en_rango' ELSE 'vencida' END) END,
    cal.nreg,
    CASE
      WHEN cal.natural THEN NULL
      WHEN cal.tipo IS NOT NULL THEN cal.datos || jsonb_build_object(
        'estado', 'ejecutada',
        'ejecutadaEn', CASE WHEN cal.tiene THEN coalesce(cal.datos->>'ejecutadaEn', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
                            ELSE to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') END,
        'cierreRango', cal.cierre || jsonb_build_object('en', coalesce(cal.datos->'cierreRango'->>'en', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))))
      WHEN cal.tiene THEN (cal.datos - 'cierreRango' - 'ejecutadaEn')
        || jsonb_build_object('estado', CASE WHEN cal.fechas <@ cal.ejec THEN 'ejecutada' ELSE coalesce(cal.datos->'cierreRango'->>'estadoAntes', 'pendiente') END)
        || CASE WHEN cal.datos->'cierreRango' ? 'ejecutadaEnAntes' THEN jsonb_build_object('ejecutadaEn', cal.datos->'cierreRango'->'ejecutadaEnAntes') ELSE '{}'::jsonb END
      ELSE NULL END
  FROM cal;
END
$f$;

-- Aplica el cálculo (solo filas que cambian). Devuelve cuántas programaciones cambió.
CREATE OR REPLACE FUNCTION eti.recalcular_rangos() RETURNS int LANGUAGE plpgsql AS $f$
DECLARE n int := 0;
BEGIN
  IF coalesce(current_setting('eti.rango_apagado', true), '') = '1' THEN RETURN 0; END IF;
  WITH c AS (SELECT * FROM eti.rangos_calculo() WHERE accion IN ('cerrar', 'actualizar', 'reabrir') AND nuevo IS NOT NULL),
  u AS (UPDATE eti.programaciones_eti pe SET datos = c.nuevo, actualizado = now(), origen = 'rango'
          FROM c WHERE pe.id = c.id AND pe.datos IS DISTINCT FROM c.nuevo RETURNING pe.id, c.accion, c.tipo)
  INSERT INTO eti._bitacora (coleccion, id, op, usuario, origen)
    SELECT 'programaciones_eti', u.id, 'update', 'servidor', 'rango: ' || u.accion || ' (' || u.tipo || ')' FROM u;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END
$f$;

REVOKE ALL ON FUNCTION eti.rangos_calculo(date) FROM PUBLIC;
REVOKE ALL ON FUNCTION eti.recalcular_rangos() FROM PUBLIC;
DO $$ BEGIN
  EXECUTE 'REVOKE ALL ON FUNCTION eti.rangos_calculo(date) FROM anon, authenticated';
  EXECUTE 'REVOKE ALL ON FUNCTION eti.recalcular_rangos() FROM anon, authenticated';
EXCEPTION WHEN undefined_object THEN NULL; END $$;

COMMIT;
