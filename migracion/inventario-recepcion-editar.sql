-- _INV_REC_EDITAR_V1 (18-dic-2026) — Inventario: corregir recepciones con historial
-- Agrega a rl.inve_recepciones quien corrigio, cuando y el historial de cambios (antes / despues / motivo).
-- No cambia ningun dato existente. Revertir: inventario-recepcion-editar-REVERTIR.sql
ALTER TABLE rl.inve_recepciones ADD COLUMN IF NOT EXISTS editado_por text;
ALTER TABLE rl.inve_recepciones ADD COLUMN IF NOT EXISTS editado_ts  timestamptz;
ALTER TABLE rl.inve_recepciones ADD COLUMN IF NOT EXISTS cambios     jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Verificacion (metadatos)
SELECT column_name, data_type FROM information_schema.columns
WHERE table_schema = 'rl' AND table_name = 'inve_recepciones' AND column_name IN ('editado_por', 'editado_ts', 'cambios') ORDER BY 1;
