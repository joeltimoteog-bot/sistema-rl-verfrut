-- 04-eti-comunicados.sql — _ETI_COMUNICADOS_V1 (16-dic-2026, decisión de Joel)
-- Comunicados programados en Programación ETI (tema 'COMUNICADOS': cambio de horario, cálculo remunerativo, etc.).
-- El supervisor lo realiza y lo registra ESCANEANDO en Capacitaciones del Sistema RR.LL. con el tipo COMUNICADO.
-- Regla (la misma del rango de las capacitaciones ETI, sin informe):
--   · Un registro de Capacitaciones (rl.cap_cabeceras) con tipo COMUNICADO del supervisor (o de su reemplazo) en cualquier
--     día del rango -> la programación queda "ejecutada" (cierreRango.tipo = 'sin_informe', informeExigible = false).
--   · Si el rango terminó sin registros y lo registró después (hasta 60 días, sin reprogramación) -> 'tardio' (con retraso).
--   · Si se borra el registro o se reprograman las fechas, vuelve el estado que tenía antes.
-- NO toca eti.rangos_calculo ni eti.recalcular_rangos (capacitaciones ETI y reforzamiento siguen igual).
-- Deshacer: 04-eti-comunicados-REVERTIR.sql

BEGIN;
CREATE OR REPLACE FUNCTION eti.comunicados_calculo(p_hoy date DEFAULT (now() AT TIME ZONE 'America/Lima')::date)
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
    WHERE upper(btrim(coalesce(pe.datos->>'tema', ''))) = 'COMUNICADOS'
  ), p2 AS (
    SELECT p.*, p.fechas[1] AS ini, p.fechas[array_length(p.fechas, 1)] AS fin FROM p WHERE array_length(p.fechas, 1) > 0
  ), per AS (   -- logins del supervisor + reemplazos registrados que cruzan el rango (igual que eti.rangos_calculo)
    SELECT p2.id, array_agg(DISTINCT l) FILTER (WHERE l IS NOT NULL AND l <> '') AS logins
    FROM p2
    LEFT JOIN LATERAL (
      SELECT lower(btrim(u.datos->>'usuario')) AS l FROM eti.usuarios_eti u
       WHERE eti._rg_nn(u.datos->>'supervisorNombre') = eti._rg_nn(p2.datos->>'supervisor')
      UNION
      SELECT lower(btrim(c->>'reemplazo')) FROM jsonb_array_elements(cob) c
       WHERE (eti._rg_nn(c->>'titular_nombre') = eti._rg_nn(p2.datos->>'supervisor')
              OR lower(btrim(c->>'titular')) IN (SELECT lower(btrim(u2.datos->>'usuario')) FROM eti.usuarios_eti u2
                                                 WHERE eti._rg_nn(u2.datos->>'supervisorNombre') = eti._rg_nn(p2.datos->>'supervisor')))
         AND eti._rg_fecha(c->>'desde') <= p2.fin
         AND (coalesce(c->>'hasta', '') = '' OR eti._rg_fecha(c->>'hasta') >= p2.ini)
    ) x ON true
    GROUP BY p2.id
  ), reg AS (   -- días con escaneo tipo COMUNICADO dentro del rango
    SELECT p2.id, array_agg(DISTINCT c.fecha::date ORDER BY c.fecha::date) FILTER (WHERE c.fecha IS NOT NULL) AS dias
    FROM p2 JOIN per ON per.id = p2.id
    LEFT JOIN rl.cap_cabeceras c ON per.logins IS NOT NULL AND lower(btrim(c.creada_por::text)) = ANY (per.logins)
         AND upper(coalesce(c.tipo::text, '')) LIKE '%COMUNICADO%' AND c.fecha::date BETWEEN p2.ini AND p2.fin
    GROUP BY p2.id
  ), tar AS (   -- primer escaneo COMUNICADO después del rango (hasta 60 días y hasta hoy) que no cae en otro comunicado del mismo supervisor
    SELECT p2.id, min(c.fecha::date) AS freal
    FROM p2 JOIN per ON per.id = p2.id
    JOIN rl.cap_cabeceras c ON per.logins IS NOT NULL AND lower(btrim(c.creada_por::text)) = ANY (per.logins)
         AND upper(coalesce(c.tipo::text, '')) LIKE '%COMUNICADO%' AND c.fecha::date > p2.fin AND c.fecha::date <= p2.fin + 60 AND c.fecha::date <= p_hoy
         AND NOT EXISTS (SELECT 1 FROM p2 o WHERE o.id <> p2.id AND eti._rg_nn(o.datos->>'supervisor') = eti._rg_nn(p2.datos->>'supervisor')
                           AND c.fecha::date BETWEEN o.ini AND o.fin)
    GROUP BY p2.id
  ), des AS (
    SELECT p2.id, p2.datos, p2.ini, p2.fin, coalesce(array_length(reg.dias, 1), 0) AS nreg, reg.dias, tar.freal,
      (p2.datos ? 'cierreRango') AS tiene,
      CASE WHEN coalesce(array_length(reg.dias, 1), 0) > 0 THEN 'sin_informe'
           WHEN p_hoy > p2.fin AND tar.freal IS NOT NULL THEN 'tardio'
           ELSE NULL END AS tipo
    FROM p2 JOIN per ON per.id = p2.id LEFT JOIN reg ON reg.id = p2.id LEFT JOIN tar ON tar.id = p2.id
  ), cal AS (
    SELECT des.*,
      (coalesce(des.datos->>'estado', '') = 'ejecutada' AND NOT des.tiene AND des.tipo IS DISTINCT FROM 'tardio') AS natural,
      CASE WHEN des.tipo IS NULL THEN NULL ELSE jsonb_strip_nulls(jsonb_build_object(
        'tipo', des.tipo, 'auto', true, 'comunicado', true, 'ini', des.ini, 'fin', des.fin, 'registros', des.nreg,
        'informeExigible', false,
        'fechaReal', CASE WHEN des.tipo = 'tardio' THEN des.freal END,
        'diasRegistro', to_jsonb(coalesce(des.dias, '{}'::date[])),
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
        || jsonb_build_object('estado', coalesce(cal.datos->'cierreRango'->>'estadoAntes', 'pendiente'))
        || CASE WHEN cal.datos->'cierreRango' ? 'ejecutadaEnAntes' THEN jsonb_build_object('ejecutadaEn', cal.datos->'cierreRango'->'ejecutadaEnAntes') ELSE '{}'::jsonb END
      ELSE NULL END
  FROM cal;
END
$f$;

CREATE OR REPLACE FUNCTION eti.recalcular_comunicados() RETURNS int LANGUAGE plpgsql AS $f$
DECLARE n int := 0;
BEGIN
  IF coalesce(current_setting('eti.rango_apagado', true), '') = '1' THEN RETURN 0; END IF;
  WITH c AS (SELECT * FROM eti.comunicados_calculo() WHERE accion IN ('cerrar', 'actualizar', 'reabrir') AND nuevo IS NOT NULL),
  u AS (UPDATE eti.programaciones_eti pe SET datos = c.nuevo, actualizado = now(), origen = 'rango'
          FROM c WHERE pe.id = c.id AND pe.datos IS DISTINCT FROM c.nuevo RETURNING pe.id, c.accion, c.tipo)
  INSERT INTO eti._bitacora (coleccion, id, op, usuario, origen)
    SELECT 'programaciones_eti', u.id, 'update', 'servidor', 'comunicado: ' || u.accion || ' (' || u.tipo || ')' FROM u;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END
$f$;

REVOKE ALL ON FUNCTION eti.comunicados_calculo(date) FROM PUBLIC;
REVOKE ALL ON FUNCTION eti.recalcular_comunicados() FROM PUBLIC;
DO $$ BEGIN
  EXECUTE 'REVOKE ALL ON FUNCTION eti.comunicados_calculo(date) FROM anon, authenticated';
  EXECUTE 'REVOKE ALL ON FUNCTION eti.recalcular_comunicados() FROM anon, authenticated';
EXCEPTION WHEN undefined_object THEN NULL; END $$;
COMMIT;

-- Aplicar ahora y dejar programado cada 10 minutos (a los 5 minutos de la tarea de capacitaciones):
SELECT eti.recalcular_comunicados() AS comunicados_cambiados;
SELECT cron.schedule('eti-comunicados', '5-59/10 * * * *', 'SELECT eti.recalcular_comunicados()');
