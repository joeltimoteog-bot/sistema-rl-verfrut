-- Revertir _AREA_V1: quita la columna area (se pierde lo marcado). Ejecutar solo si Joel lo decide.
alter table rl.usuarios drop column if exists area;
