-- 05-eti-checklist-evidencia.sql — _ETI_CHK_EVIDENCIA_V1 (16-dic-2026, decisión de Joel: "por evidencia, corrigiendo la base")
-- Check List programado en Programación ETI (tema 'EVALUACIONES DE CHECKLIST'): cuenta por EVIDENCIA, con la misma regla
-- de rango que las capacitaciones ETI:
--   · Evaluación (QR o manual) en cualquier día del rango, hecha por el supervisor (o su reemplazo) o en el sector
--     programado (regla: lo evaluado en un sector programado cuenta para quien lo tiene programado)
--       -> "ejecutada" (cierreRango.tipo = 'sin_informe', checklist = true).
--   · Sin evaluación en el rango, pero sí después EN ESE SECTOR (hasta 60 días, sin reprogramación y sin caer en otro
--     check list del mismo supervisor) -> "ejecutada" con retraso (cierreRango.tipo = 'tardio', fechaReal).
--   · Marcada "ejecutada" a mano, ya vencida y SIN ninguna evaluación -> vuelve a "pendiente" (se ve vencida),
--     cierreRango.tipo = 'sin_evidencia', estadoAntes = 'ejecutada' (para poder revertir).
--   · Las respuestas QR anteriores al 15-oct-2026 no cuentan (eran pruebas: los datos reales empiezan ese día).
-- NO toca eti.rangos_calculo, eti.recalcular_rangos ni los comunicados.
-- Deshacer: 05-eti-checklist-evidencia-REVERTIR.sql

BEGIN;
CREATE OR REPLACE FUNCTION eti._chk_sec(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT eti._rg_nn(regexp_replace(coalesce(t, ''), '^\s*sector\s+', '', 'i'))
$$;

CREATE OR REPLACE FUNCTION eti.checklist_calculo(p_hoy date DEFAULT (now() AT TIME ZONE 'America/Lima')::date)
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
  WITH ev AS (   -- evaluaciones: QR (desde el 15-oct-2026) + manuales (no QR)
    SELECT lower(btrim(q.datos->>'usuarioSup')) AS u, eti._rg_fecha(q.datos->>'fecha') AS f, eti._chk_sec(q.datos->>'sector') AS s
      FROM eti.respuestas_qr q WHERE eti._rg_fecha(q.datos->>'fecha') >= DATE '2026-10-15'
    UNION ALL
    SELECT lower(btrim(m.datos->>'usuario')), eti._rg_fecha(m.datos->>'fecha'), eti._chk_sec(m.datos->>'sector')
      FROM eti.evaluaciones_conocimiento m WHERE coalesce(m.datos->>'modalidad', '') <> 'QR'
  ), p AS (
    SELECT pe.id, pe.datos,
      ARRAY(SELECT DISTINCT eti._rg_fecha(v) FROM jsonb_array_elements_text(
              CASE WHEN jsonb_typeof(pe.datos->'fechas') = 'array' AND jsonb_array_length(pe.datos->'fechas') > 0 THEN pe.datos->'fechas'
                   ELSE jsonb_build_array(pe.datos->>'fechaProgramada', coalesce(pe.datos->>'fechaFin', pe.datos->>'fechaProgramada')) END) v
            WHERE eti._rg_fecha(v) IS NOT NULL ORDER BY 1) AS fechas
    FROM eti.programaciones_eti pe
    WHERE upper(btrim(coalesce(pe.datos->>'tema', ''))) = 'EVALUACIONES DE CHECKLIST'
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
  ), reg AS (   -- días con evaluación dentro del rango
    SELECT p2.id, array_agg(DISTINCT ev.f ORDER BY ev.f) FILTER (WHERE ev.f IS NOT NULL) AS dias
    FROM p2 JOIN per ON per.id = p2.id
    LEFT JOIN ev ON ev.f BETWEEN p2.ini AND p2.fin
         AND ((per.logins IS NOT NULL AND ev.u = ANY (per.logins)) OR (ev.s <> '' AND ev.s = eti._chk_sec(p2.datos->>'sector')))
    GROUP BY p2.id
  ), tar AS (   -- primera evaluación EN EL SECTOR programado después del rango, que no cae en otro check list del supervisor
    SELECT p2.id, min(ev.f) AS freal
    FROM p2 JOIN per ON per.id = p2.id
    JOIN ev ON ev.f > p2.fin AND ev.f <= p2.fin + 60 AND ev.f <= p_hoy
         AND ev.s <> '' AND ev.s = eti._chk_sec(p2.datos->>'sector')   -- después del rango solo cuenta lo evaluado en ESE sector
         AND NOT EXISTS (SELECT 1 FROM p2 o WHERE o.id <> p2.id AND eti._rg_nn(o.datos->>'supervisor') = eti._rg_nn(p2.datos->>'supervisor')
                           AND ev.f BETWEEN o.ini AND o.fin)
    GROUP BY p2.id
  ), des AS (
    SELECT p2.id, p2.datos, p2.ini, p2.fin, coalesce(array_length(reg.dias, 1), 0) AS nreg, reg.dias, tar.freal,
      (p2.datos ? 'cierreRango') AS tiene,
      coalesce(p2.datos->'cierreRango'->>'estadoAntes', p2.datos->>'estado', 'pendiente') AS antes,
      CASE WHEN coalesce(array_length(reg.dias, 1), 0) > 0 THEN 'sin_informe'
           WHEN p_hoy > p2.fin AND tar.freal IS NOT NULL THEN 'tardio'
           WHEN p_hoy > p2.fin AND coalesce(p2.datos->'cierreRango'->>'estadoAntes', p2.datos->>'estado', '') = 'ejecutada' THEN 'sin_evidencia'
           ELSE NULL END AS tipo
    FROM p2 JOIN per ON per.id = p2.id LEFT JOIN reg ON reg.id = p2.id LEFT JOIN tar ON tar.id = p2.id
  ), cal AS (
    SELECT des.*,
      CASE WHEN des.tipo IS NULL THEN NULL ELSE jsonb_strip_nulls(jsonb_build_object(
        'tipo', des.tipo, 'auto', true, 'checklist', true, 'ini', des.ini, 'fin', des.fin, 'registros', des.nreg,
        'informeExigible', false,
        'fechaReal', CASE WHEN des.tipo = 'tardio' THEN des.freal END,
        'diasRegistro', to_jsonb(coalesce(des.dias, '{}'::date[])),
        'estadoAntes', des.antes,
        'ejecutadaEnAntes', CASE WHEN des.tiene THEN des.datos->'cierreRango'->'ejecutadaEnAntes' ELSE des.datos->'ejecutadaEn' END)) END AS cierre
    FROM des
  )
  SELECT cal.id,
    CASE WHEN cal.tipo IS NOT NULL AND NOT cal.tiene THEN 'cerrar'
         WHEN cal.tipo IS NOT NULL AND (cal.datos->'cierreRango') - 'en' IS DISTINCT FROM cal.cierre THEN 'actualizar'
         WHEN cal.tipo IS NULL AND cal.tiene THEN 'reabrir'
         ELSE 'nada' END,
    coalesce(cal.tipo, CASE WHEN cal.datos->>'estado' = 'ejecutada' THEN 'ejecutada' WHEN p_hoy < cal.ini THEN 'proxima' WHEN p_hoy <= cal.fin THEN 'en_rango' ELSE 'vencida' END),
    cal.nreg,
    CASE
      WHEN cal.tipo IN ('sin_informe', 'tardio') THEN cal.datos || jsonb_build_object(
        'estado', 'ejecutada',
        'ejecutadaEn', CASE WHEN cal.tiene THEN coalesce(cal.datos->>'ejecutadaEn', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
                            ELSE coalesce(cal.datos->>'ejecutadaEn', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')) END,
        'cierreRango', cal.cierre || jsonb_build_object('en', coalesce(cal.datos->'cierreRango'->>'en', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))))
      WHEN cal.tipo = 'sin_evidencia' THEN (cal.datos - 'ejecutadaEn') || jsonb_build_object(
        'estado', 'pendiente',
        'cierreRango', cal.cierre || jsonb_build_object('en', coalesce(cal.datos->'cierreRango'->>'en', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))))
      WHEN cal.tiene THEN (cal.datos - 'cierreRango' - 'ejecutadaEn')
        || jsonb_build_object('estado', coalesce(cal.datos->'cierreRango'->>'estadoAntes', 'pendiente'))
        || CASE WHEN cal.datos->'cierreRango' ? 'ejecutadaEnAntes' THEN jsonb_build_object('ejecutadaEn', cal.datos->'cierreRango'->'ejecutadaEnAntes') ELSE '{}'::jsonb END
      ELSE NULL END
  FROM cal;
END
$f$;

CREATE OR REPLACE FUNCTION eti.recalcular_checklist() RETURNS int LANGUAGE plpgsql AS $f$
DECLARE n int := 0;
BEGIN
  IF coalesce(current_setting('eti.rango_apagado', true), '') = '1' THEN RETURN 0; END IF;
  WITH c AS (SELECT * FROM eti.checklist_calculo() WHERE accion IN ('cerrar', 'actualizar', 'reabrir') AND nuevo IS NOT NULL),
  u AS (UPDATE eti.programaciones_eti pe SET datos = c.nuevo, actualizado = now(), origen = 'rango'
          FROM c WHERE pe.id = c.id AND pe.datos IS DISTINCT FROM c.nuevo RETURNING pe.id, c.accion, c.tipo)
  INSERT INTO eti._bitacora (coleccion, id, op, usuario, origen)
    SELECT 'programaciones_eti', u.id, 'update', 'servidor', 'checklist: ' || u.accion || ' (' || u.tipo || ')' FROM u;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END
$f$;

REVOKE ALL ON FUNCTION eti.checklist_calculo(date) FROM PUBLIC;
REVOKE ALL ON FUNCTION eti.recalcular_checklist() FROM PUBLIC;
DO $$ BEGIN
  EXECUTE 'REVOKE ALL ON FUNCTION eti.checklist_calculo(date) FROM anon, authenticated';
  EXECUTE 'REVOKE ALL ON FUNCTION eti.recalcular_checklist() FROM anon, authenticated';
EXCEPTION WHEN undefined_object THEN NULL; END $$;
COMMIT;

-- PASO 2 (después de revisar la vista previa: SELECT accion, tipo, count(*) FROM eti.checklist_calculo() GROUP BY 1, 2):
-- CREATE TABLE IF NOT EXISTS eti._copia_prog_chk_20261216 AS SELECT * FROM eti.programaciones_eti WHERE upper(btrim(coalesce(datos->>'tema', ''))) = 'EVALUACIONES DE CHECKLIST';
-- SELECT eti.recalcular_checklist() AS checklist_cambiados;
-- SELECT cron.schedule('eti-checklist', '7-59/10 * * * *', 'SELECT eti.recalcular_checklist()');
