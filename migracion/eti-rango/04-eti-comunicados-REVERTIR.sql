-- 04-eti-comunicados-REVERTIR.sql — deshace _ETI_COMUNICADOS_V1 en la base.
-- Quita la tarea programada y las dos funciones. Las programaciones de comunicados que ya quedaron "ejecutadas"
-- por el cálculo vuelven a su estado anterior (el que guardó cierreRango.estadoAntes).
SELECT cron.unschedule('eti-comunicados');
BEGIN;
UPDATE eti.programaciones_eti
   SET datos = (datos - 'cierreRango' - 'ejecutadaEn')
               || jsonb_build_object('estado', coalesce(datos->'cierreRango'->>'estadoAntes', 'pendiente'))
               || CASE WHEN datos->'cierreRango' ? 'ejecutadaEnAntes' THEN jsonb_build_object('ejecutadaEn', datos->'cierreRango'->'ejecutadaEnAntes') ELSE '{}'::jsonb END,
       actualizado = now(), origen = 'rango'
 WHERE upper(btrim(coalesce(datos->>'tema', ''))) = 'COMUNICADOS' AND datos->'cierreRango'->>'comunicado' = 'true';
DROP FUNCTION IF EXISTS eti.recalcular_comunicados();
DROP FUNCTION IF EXISTS eti.comunicados_calculo(date);
COMMIT;
