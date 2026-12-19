-- _INV_DANADO_V1 — REVERTIR: quita las columnas de producto danado (se pierde lo registrado como danado).
ALTER TABLE rl.inve_recepciones DROP CONSTRAINT IF EXISTS inve_recepciones_danado_ok;
ALTER TABLE rl.inve_recepciones DROP COLUMN IF EXISTS danado_obs;
ALTER TABLE rl.inve_recepciones DROP COLUMN IF EXISTS danado_tipo;
ALTER TABLE rl.inve_recepciones DROP COLUMN IF EXISTS danado;
