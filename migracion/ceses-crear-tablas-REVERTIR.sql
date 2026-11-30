-- Revertir _CESES_V1: borra las tablas del modulo de finiquitos y suspensiones (y TODO lo cargado en ellas).
-- La hoja de Google CESES_SPL_BASE no se toca: sigue siendo la copia de origen. Ejecutar solo si Joel lo decide.
drop table if exists rl.ces_firmas;
drop table if exists rl.ces_responsables;
drop table if exists rl.ces_modificaciones;
drop table if exists rl.ces_programacion;
drop sequence if exists rl.ces_programacion_id_seq;
