-- 06-eti-checklist-observaciones.sql — _ETI_CHK_OBS_V1 (16-dic-2026, decisión de Joel)
-- Amplía eti.checklist_calculo (05): cuando el Check List queda ejecutado, guarda en cierreRango:
--   · rutasEvaluadas: cuántas rutas del sector se evaluaron (desde el inicio del rango hasta la fecha que lo cerró)
--   · obs: rutas y temas con promedio bajo 70 % (misma regla de las Alertas de reforzamiento), cada uno con el área
--     que coordina el reforzamiento: Seguridad y Salud en el Trabajo -> Seguridad; Sustentabilidad -> Sustentabilidad y
--     Certificaciones; Bienestar Social, Legislación Laboral, Ética Empresarial y Compromiso Medioambiental -> Gestión Humana.
--   obs vacío = "Finalizado sin observación" (check en el calendario).
-- No cambia qué cuenta como ejecutado. La tarea eti-checklist (cada 10 min) completa los ya cerrados.
-- Deshacer: volver a ejecutar el bloque BEGIN…COMMIT de 05-eti-checklist-evidencia.sql (la tarea quita obs sola).

BEGIN;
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
  ), res AS (   -- _ETI_CHK_OBS_V1: % de cada RUTA en cada TEMA con lo evaluado en el sector desde el inicio hasta la fecha que la cerró
    SELECT p2.id, x.ruta, max(x.rnom) AS rnom, x.tid, max(x.tnom) AS tnom, sum(x.pct * x.n) / nullif(sum(x.n), 0) AS pct, sum(x.n) AS n
    FROM p2 LEFT JOIN tar ON tar.id = p2.id
    JOIN LATERAL (
      SELECT upper(btrim(coalesce(nullif(q.datos->>'cod', ''), q.datos->>'ruta'))) AS ruta, upper(btrim(coalesce(q.datos->>'ruta', ''))) AS rnom, s->>'id' AS tid, s->>'nom' AS tnom, (s->>'pct')::numeric AS pct, 1::numeric AS n
        FROM eti.respuestas_qr q, jsonb_array_elements(CASE WHEN jsonb_typeof(q.datos->'secs') = 'array' THEN q.datos->'secs' ELSE '[]'::jsonb END) s
       WHERE eti._rg_fecha(q.datos->>'fecha') >= DATE '2026-10-15' AND q.datos->>'ruta' !~* 'gesti[oó]n humana'
         AND eti._chk_sec(q.datos->>'sector') = eti._chk_sec(p2.datos->>'sector')
         AND eti._rg_fecha(q.datos->>'fecha') BETWEEN p2.ini AND coalesce(tar.freal, p2.fin)
      UNION ALL
      SELECT upper(btrim(coalesce(nullif(r->>'cod', ''), r->>'nom'))), upper(btrim(coalesce(r->>'nom', ''))), s->>'id', s->>'nom', (s->>'pct')::numeric, coalesce(nullif(r->>'ne', '')::numeric, 1)
        FROM eti.evaluaciones_conocimiento m, jsonb_array_elements(CASE WHEN jsonb_typeof(m.datos->'rutas') = 'array' THEN m.datos->'rutas' ELSE '[]'::jsonb END) r,
             jsonb_array_elements(CASE WHEN jsonb_typeof(r->'secs') = 'array' THEN r->'secs' ELSE '[]'::jsonb END) s
       WHERE coalesce(m.datos->>'modalidad', '') <> 'QR' AND eti._chk_sec(m.datos->>'sector') = eti._chk_sec(p2.datos->>'sector')
         AND eti._rg_fecha(m.datos->>'fecha') BETWEEN p2.ini AND coalesce(tar.freal, p2.fin)
    ) x ON x.pct IS NOT NULL AND coalesce(x.ruta, '') <> ''
    GROUP BY p2.id, x.ruta, x.tid
  ), ob AS (   -- rutas y temas bajo 70 % -> reforzamiento, con el área que lo coordina (decisión de Joel 16-dic-2026)
    SELECT res.id, count(DISTINCT res.ruta) AS nrutas,
      coalesce(jsonb_agg(jsonb_build_object('ruta', coalesce(nullif(res.rnom, ''), res.ruta), 'cod', CASE WHEN res.rnom <> res.ruta THEN res.ruta END, 'tema', res.tnom, 'temaId', res.tid, 'pct', round(res.pct, 3), 'n', res.n,
        'area', CASE res.tid WHEN 'sst' THEN 'Seguridad' WHEN 'sus' THEN 'Sustentabilidad y Certificaciones' ELSE 'Gestión Humana' END)
        ORDER BY res.pct) FILTER (WHERE res.pct < 0.70), '[]'::jsonb) AS obs
    FROM res GROUP BY res.id
  ), des AS (
    SELECT p2.id, p2.datos, p2.ini, p2.fin, coalesce(array_length(reg.dias, 1), 0) AS nreg, reg.dias, tar.freal, ob.obs, ob.nrutas,
      (p2.datos ? 'cierreRango') AS tiene,
      coalesce(p2.datos->'cierreRango'->>'estadoAntes', p2.datos->>'estado', 'pendiente') AS antes,
      CASE WHEN coalesce(array_length(reg.dias, 1), 0) > 0 THEN 'sin_informe'
           WHEN p_hoy > p2.fin AND tar.freal IS NOT NULL THEN 'tardio'
           WHEN p_hoy > p2.fin AND coalesce(p2.datos->'cierreRango'->>'estadoAntes', p2.datos->>'estado', '') = 'ejecutada' THEN 'sin_evidencia'
           ELSE NULL END AS tipo
    FROM p2 JOIN per ON per.id = p2.id LEFT JOIN reg ON reg.id = p2.id LEFT JOIN tar ON tar.id = p2.id LEFT JOIN ob ON ob.id = p2.id
  ), cal AS (
    SELECT des.*,
      CASE WHEN des.tipo IS NULL THEN NULL ELSE jsonb_strip_nulls(jsonb_build_object(
        'tipo', des.tipo, 'auto', true, 'checklist', true, 'ini', des.ini, 'fin', des.fin, 'registros', des.nreg,
        'informeExigible', false,
        'fechaReal', CASE WHEN des.tipo = 'tardio' THEN des.freal END,
        'diasRegistro', to_jsonb(coalesce(des.dias, '{}'::date[])),
        'rutasEvaluadas', CASE WHEN des.tipo IN ('sin_informe', 'tardio') THEN coalesce(des.nrutas, 0) END,
        'obs', CASE WHEN des.tipo IN ('sin_informe', 'tardio') THEN coalesce(des.obs, '[]'::jsonb) END,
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

COMMIT;
