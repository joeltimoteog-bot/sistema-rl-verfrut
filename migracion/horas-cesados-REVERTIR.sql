-- _HORAS_CESADOS_V1 — REVERTIR: borra la tabla de personal cesado (los registros de horas no se tocan).
-- OJO: se pierden las confirmaciones de cese hechas. Para solo apagarlo sin borrar: secreto HORAS_CESADOS=off
DROP TABLE IF EXISTS rl.horas_cesados;
