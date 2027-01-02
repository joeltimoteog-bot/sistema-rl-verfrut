-- _DNI_FUERA_V4 (29-dic-2026) - Acumulacion de Horas: trabajadores a los que se les pagan horas extras en planilla.
-- Tabla NUEVA y aparte: los registros de horas NO se tocan. El DNI no se escribe aqui: sale del unico pago
-- registrado (rl.horas_pagadas, 31-ago-2026). Revertir: horas-planilla-REVERTIR.sql. Apagar: secreto HORAS_PLANILLA=off
CREATE TABLE IF NOT EXISTS rl.horas_planilla (
  dni         text         PRIMARY KEY CHECK (dni ~ '^[0-9]{8}$'),
  horas       numeric(4,2) NOT NULL CHECK (horas > 0 AND horas <= 2),
  empresa     text,
  activo      boolean      NOT NULL DEFAULT true,
  actualizado timestamptz  NOT NULL DEFAULT now()
);
ALTER TABLE rl.horas_planilla ENABLE ROW LEVEL SECURITY;
INSERT INTO rl.horas_planilla (dni, horas, empresa)
SELECT DISTINCT lpad(regexp_replace(dni::text, '[^0-9]', '', 'g'), 8, '0'), 2, 'RAPEL'
  FROM rl.horas_pagadas WHERE fecha_del_dia >= '2026-08-31' AND fecha_del_dia < '2026-09-01'
ON CONFLICT (dni) DO NOTHING;

-- Verificacion (solo conteo: debe decir 1)
SELECT count(*) AS filas FROM rl.horas_planilla;
