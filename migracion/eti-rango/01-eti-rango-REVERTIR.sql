-- 01-eti-rango-REVERTIR.sql — deshace _ETI_RANGO_V1
-- 1) devuelve cada programación cerrada por el cálculo a su estado anterior  2) quita la tarea programada  3) borra las funciones
BEGIN;
UPDATE eti.programaciones_eti SET
  datos = (datos - 'cierreRango' - 'ejecutadaEn')
          || jsonb_build_object('estado', coalesce(datos->'cierreRango'->>'estadoAntes', 'pendiente'))
          || CASE WHEN datos->'cierreRango' ? 'ejecutadaEnAntes' THEN jsonb_build_object('ejecutadaEn', datos->'cierreRango'->'ejecutadaEnAntes') ELSE '{}'::jsonb END,
  actualizado = now(), origen = 'rango-revertir'
WHERE datos ? 'cierreRango' AND coalesce((datos->'cierreRango'->>'auto')::boolean, false);
DO $$ BEGIN PERFORM cron.unschedule('eti-rango'); EXCEPTION WHEN others THEN NULL; END $$;
DROP FUNCTION IF EXISTS eti.recalcular_rangos();
DROP FUNCTION IF EXISTS eti.rangos_calculo(date);
DROP FUNCTION IF EXISTS eti._rg_fecha(text);
DROP FUNCTION IF EXISTS eti._rg_tema_eti(text);
DROP FUNCTION IF EXISTS eti._rg_nn(text);
COMMIT;
