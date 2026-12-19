-- _INV_DANADO_V1 (19-dic-2026) — Inventario de canastas: producto danado o en mal estado en la recepcion.
-- Agrega 3 columnas a rl.inve_recepciones (lo que ya existe queda con danado = 0). No borra ni cambia datos.
-- Revertir: inventario-danado-REVERTIR.sql
ALTER TABLE rl.inve_recepciones ADD COLUMN IF NOT EXISTS danado numeric NOT NULL DEFAULT 0;
ALTER TABLE rl.inve_recepciones ADD COLUMN IF NOT EXISTS danado_tipo text;
ALTER TABLE rl.inve_recepciones ADD COLUMN IF NOT EXISTS danado_obs text;
DO $$ BEGIN
  ALTER TABLE rl.inve_recepciones ADD CONSTRAINT inve_recepciones_danado_ok CHECK (danado >= 0 AND danado <= unidades);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Verificacion (metadatos)
SELECT column_name, data_type, column_default FROM information_schema.columns
 WHERE table_schema = 'rl' AND table_name = 'inve_recepciones' AND column_name LIKE 'danado%' ORDER BY column_name;
