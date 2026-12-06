-- 03-eti-tardio.sql — _ETI_TARDIO_V1 (06-dic-2026, decisión de Joel, maqueta V4 aprobada)
-- Cambia SOLO eti.rangos_calculo (la usa eti.recalcular_rangos cada 10 min):
--   · Un registro hecho DESPUÉS del rango ya no cuenta como si fuera dentro (antes marcaba la primera fecha pendiente).
--   · Si el rango terminó sin registros y la registró después, sin reprogramación: queda "ejecutada" con
--     cierreRango.tipo = 'tardio' y cierreRango.fechaReal (la pantalla la muestra "Ejecutada con retraso" y no suma al %).
--   · Un escaneo del RR.LL. después del rango no cuenta si cae dentro de otra programación ETI del mismo supervisor.
-- Deshacer: 03-eti-tardio-REVERTIR.sql (vuelve la función anterior y recalcula).

BEGIN;
-- Cálculo SIN escribir nada: qué haría con cada programación (para revisar antes de aplicar)
-- _ETI_TARDIO_V1 (06-dic-2026): + días reales y tipo 'tardio'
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
         -- _ETI_TARDIO_V1: una fecha del rango marcada por un registro hecho FUERA del rango (ejecuciones prog -> real) no cuenta
         AND NOT (EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p2.datos->'ejecuciones') = 'array' THEN p2.datos->'ejecuciones' ELSE '[]'::jsonb END) x
                           WHERE eti._rg_fecha(x->>'prog') = e AND eti._rg_fecha(x->>'real') IS NOT NULL)
                  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p2.datos->'ejecuciones') = 'array' THEN p2.datos->'ejecuciones' ELSE '[]'::jsonb END) x
                           WHERE eti._rg_fecha(x->>'prog') = e AND (eti._rg_fecha(x->>'real') IS NULL OR eti._rg_fecha(x->>'real') BETWEEN p2.ini AND p2.fin)))
      UNION
      SELECT eti._rg_fecha(x->>'real') FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p2.datos->'ejecuciones') = 'array' THEN p2.datos->'ejecuciones' ELSE '[]'::jsonb END) x
       WHERE eti._rg_fecha(x->>'real') BETWEEN p2.ini AND p2.fin
      UNION   -- _ETI_TARDIO_V1: fecha real del registro de Capacitaciones ETI ligado a la programación
      SELECT eti._rg_fecha(rc.datos->>'fechaEjecucion') FROM eti.capacitaciones rc
       WHERE rc.id = ANY (ARRAY(SELECT DISTINCT x FROM (SELECT p2.datos->>'registroId' AS x UNION ALL SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(p2.datos->'registroIds') = 'array' THEN p2.datos->'registroIds' ELSE '[]'::jsonb END)) z WHERE coalesce(x, '') <> '')) AND eti._rg_fecha(rc.datos->>'fechaEjecucion') BETWEEN p2.ini AND p2.fin
    ) r ON true
    GROUP BY p2.id
  ), tar AS (   -- _ETI_TARDIO_V1: primer registro DESPUÉS del rango (hasta 60 días y hasta hoy). Un escaneo del RR.LL. no cuenta
               -- si cae dentro del rango de otra programación ETI del mismo supervisor (es de esa otra).
    SELECT p2.id, min(d) AS freal
    FROM p2 JOIN per ON per.id = p2.id
    LEFT JOIN LATERAL (
      SELECT eti._rg_fecha(x->>'real') AS d FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p2.datos->'ejecuciones') = 'array' THEN p2.datos->'ejecuciones' ELSE '[]'::jsonb END) x
       WHERE eti._rg_fecha(x->>'real') > p2.fin
      UNION
      SELECT e FROM unnest(p2.ejec) e WHERE e > p2.fin
      UNION
      SELECT eti._rg_fecha(rc.datos->>'fechaEjecucion') FROM eti.capacitaciones rc
       WHERE rc.id = ANY (ARRAY(SELECT DISTINCT x FROM (SELECT p2.datos->>'registroId' AS x UNION ALL SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(p2.datos->'registroIds') = 'array' THEN p2.datos->'registroIds' ELSE '[]'::jsonb END)) z WHERE coalesce(x, '') <> '')) AND eti._rg_fecha(rc.datos->>'fechaEjecucion') > p2.fin
      UNION   -- escaneos del RR.LL. después del rango: solo si la programación NO figura ejecutada (las antiguas ejecutadas sin detalle no se tocan)
      SELECT c.fecha::date FROM rl.cap_cabeceras c
       WHERE coalesce(p2.datos->>'estado', '') <> 'ejecutada' AND per.logins IS NOT NULL AND lower(btrim(c.creada_por)) = ANY (per.logins)
         AND eti._rg_tema_eti(c.tema) AND c.fecha::date > p2.fin AND c.fecha::date <= p2.fin + 60
         AND NOT EXISTS (SELECT 1 FROM p2 o WHERE o.id <> p2.id AND eti._rg_nn(o.datos->>'supervisor') = eti._rg_nn(p2.datos->>'supervisor')
                           AND c.fecha::date BETWEEN o.ini AND o.fin)
    ) t ON true
    WHERE t.d IS NOT NULL AND t.d <= p_hoy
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
      (p2.datos ? 'cierreRango') AS tiene, tar.freal,
      CASE WHEN inf.inf_id IS NOT NULL THEN 'informe'
           WHEN p_hoy > p2.fin AND coalesce(array_length(reg.dias, 1), 0) > 0 THEN 'sin_informe'
           WHEN p_hoy > p2.fin AND tar.freal IS NOT NULL THEN 'tardio'   -- _ETI_TARDIO_V1: sin registros en el rango y registrada después (sin reprogramación)
           ELSE NULL END AS tipo
    FROM p2 JOIN per ON per.id = p2.id LEFT JOIN reg ON reg.id = p2.id LEFT JOIN inf ON inf.id = p2.id LEFT JOIN tar ON tar.id = p2.id
  ), cal AS (
    SELECT des.*,
      -- ya ejecutada por su cuenta (todas las fechas registradas, o marcada antes de este cálculo) -> no se toca, salvo que haya sido tardía
      (coalesce(des.datos->>'estado', '') = 'ejecutada' AND NOT des.tiene AND des.tipo IS DISTINCT FROM 'tardio') AS natural,
      CASE WHEN des.tipo IS NULL THEN NULL ELSE jsonb_strip_nulls(jsonb_build_object(
        'tipo', des.tipo, 'auto', true, 'ini', des.ini, 'fin', des.fin, 'registros', des.nreg,
        'informeExigible', des.fin >= DATE '2026-11-05' AND des.tipo <> 'tardio',
        'fechaReal', CASE WHEN des.tipo = 'tardio' THEN des.freal END,   -- el informe INF-SC-GH-03 existe desde el 05-nov-2026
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

REVOKE ALL ON FUNCTION eti.rangos_calculo(date) FROM PUBLIC;
DO $$ BEGIN EXECUTE 'REVOKE ALL ON FUNCTION eti.rangos_calculo(date) FROM anon, authenticated'; EXCEPTION WHEN undefined_object THEN NULL; END $$;

COMMIT;
