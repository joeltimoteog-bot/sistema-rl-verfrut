-- Revierte _SALUD_SUPABASE_V1: borra la tabla del registro de errores de los navegadores.
-- Antes de ejecutarlo: secreto SALUD_LOG=off (o volver salud.js a la version anterior) para que todo vaya a Google.
drop table if exists rl.salud_log;
