-- Revierte _INV_MERMA_V1. OJO: borra las mermas registradas y el historial de correcciones de armados.
-- Antes de usarlo, vuelve el servidor a la version anterior (sin merma).
drop table if exists rl.inve_mermas;
alter table rl.inve_armados drop column if exists cambios;
alter table rl.inve_armados drop column if exists editado_ts;
alter table rl.inve_armados drop column if exists editado_por;
