-- 05-eti-checklist-evidencia-REVERTIR.sql — deshace _ETI_CHK_EVIDENCIA_V1 en la base.
-- Quita la tarea programada y devuelve las programaciones de Check List EXACTAMENTE como estaban antes
-- (desde la copia eti._copia_prog_chk_20261216, hecha antes de aplicar). Luego borra las funciones.
SELECT cron.unschedule('eti-checklist');
BEGIN;
UPDATE eti.programaciones_eti pe SET datos = c.datos, actualizado = now(), origen = 'rango'
  FROM eti._copia_prog_chk_20261216 c WHERE pe.id = c.id AND pe.datos IS DISTINCT FROM c.datos;
-- Check List creados DESPUÉS de la copia: solo se les quita lo que puso el cálculo
UPDATE eti.programaciones_eti
   SET datos = (datos - 'cierreRango' - 'ejecutadaEn')
               || jsonb_build_object('estado', coalesce(datos->'cierreRango'->>'estadoAntes', 'pendiente'))
               || CASE WHEN datos->'cierreRango' ? 'ejecutadaEnAntes' THEN jsonb_build_object('ejecutadaEn', datos->'cierreRango'->'ejecutadaEnAntes') ELSE '{}'::jsonb END,
       actualizado = now(), origen = 'rango'
 WHERE datos->'cierreRango'->>'checklist' = 'true' AND id NOT IN (SELECT id FROM eti._copia_prog_chk_20261216);
DROP FUNCTION IF EXISTS eti.recalcular_checklist();
DROP FUNCTION IF EXISTS eti.checklist_calculo(date);
DROP FUNCTION IF EXISTS eti._chk_sec(text);
COMMIT;
