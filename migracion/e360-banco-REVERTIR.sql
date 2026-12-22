-- Revierte _E360_BANCO_V1: borra la tabla del banco de preguntas (y sus versiones guardadas).
-- Despues de esto la Evaluacion 360 vuelve a usar el banco base del servidor. Las evaluaciones guardadas no se tocan.
drop table if exists rl.e360_banco;
