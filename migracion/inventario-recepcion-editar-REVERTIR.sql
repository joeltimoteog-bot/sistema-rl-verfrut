-- _INV_REC_EDITAR_V1 — REVERTIR: quita las columnas del historial de correcciones.
-- OJO: las correcciones ya hechas se quedan (los datos corregidos no vuelven atras); solo se pierde su historial.
ALTER TABLE rl.inve_recepciones DROP COLUMN IF EXISTS cambios;
ALTER TABLE rl.inve_recepciones DROP COLUMN IF EXISTS editado_ts;
ALTER TABLE rl.inve_recepciones DROP COLUMN IF EXISTS editado_por;
