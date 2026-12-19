-- _HORAS_CESADOS_V1 (18-dic-2026) — Acumulacion de Horas: personal cesado
-- Decision de Joel: el padron sugiere, un administrador de Horas confirma (o descarta). Tabla NUEVA y aparte:
-- los registros de horas NO se tocan. Revertir: horas-cesados-REVERTIR.sql   ·   Apagar sin borrar: secreto HORAS_CESADOS=off
CREATE TABLE IF NOT EXISTS rl.horas_cesados (
  dni         text        PRIMARY KEY,
  nombre      text,
  empresa     text,
  estado      text        NOT NULL CHECK (estado IN ('CESADO', 'VIGENTE')),   -- VIGENTE = descartado ("no es cesado") o reactivado
  fecha_cese  date,
  motivo      text,
  por         text,
  actualizado timestamptz NOT NULL DEFAULT now(),
  historial   jsonb       NOT NULL DEFAULT '[]'::jsonb                        -- quien, cuando, estado, fecha, motivo y como estaba antes
);
ALTER TABLE rl.horas_cesados ENABLE ROW LEVEL SECURITY;

-- Verificacion (metadatos)
SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'rl' AND table_name = 'horas_cesados' ORDER BY ordinal_position;
