-- _E360_BANCO_V1 (22-dic-2026) — Evaluacion 360: banco de preguntas editable (solo jtimoteo).
-- Crea la tabla rl.e360_banco (vacia). Cada guardado del banco es una version nueva; no se borra ninguna.
-- Mientras no haya versiones, el sistema usa el banco base que viene en el servidor.
-- No cambia ningun dato existente. Revertir: e360-banco-REVERTIR.sql
create table if not exists rl.e360_banco (
  version int primary key check (version > 0),
  banco jsonb not null,
  usuario text not null,
  nota text,
  creado timestamptz not null default now());
alter table rl.e360_banco enable row level security;

-- Verificacion (metadatos)
select column_name, data_type from information_schema.columns
 where table_schema = 'rl' and table_name = 'e360_banco' order by ordinal_position;
