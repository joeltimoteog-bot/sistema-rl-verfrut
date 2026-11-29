-- _AREA_V1 (29-nov-2026, autorizado por Joel): area del usuario (RRLL / BIENESTAR). Vacio = Relaciones Laborales.
-- Ejecutado el 29-nov-2026 en Supabase. 38 usuarios, ninguno con area al crearla.
alter table rl.usuarios add column if not exists area text;
