-- _ALM_CONTROL_V1 — REVERTIR: borra las 3 tablas nuevas (la lista y la bitacora de almuerzos no se tocan).
-- OJO: se pierden las novedades, faltas, altas y bajas registradas desde que se publico.
-- Para solo apagarlo sin borrar nada: secreto ALM_CONTROL=off
BEGIN;
DROP TABLE IF EXISTS rl.alm_dia;
DROP TABLE IF EXISTS rl.alm_novedades;
DROP TABLE IF EXISTS rl.alm_movimientos;
COMMIT;
