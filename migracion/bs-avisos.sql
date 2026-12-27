-- _BS_AVISOS_V1 (26-dic-2026) — Bienestar: avisos dentro del sistema (reemplazan los correos de Google).
-- Crea la tabla rl.bs_avisos (vacia). Al crear un accidente, sugerencia, hallazgo, caso de hostigamiento, subsidio,
-- descanso medico o caso social, el servidor anota aqui un aviso. Cada usuario ve solo los de sus modulos y su sede.
-- No cambia ningun dato existente. Mientras no exista la tabla, el sistema funciona igual y no muestra avisos nuevos.
-- Revertir: bs-avisos-REVERTIR.sql
create table if not exists rl.bs_avisos (
  id serial primary key,
  fecha timestamp not null default (now() at time zone 'utc'),
  clave varchar(40) not null,
  modulo varchar(40) not null,
  registro_id varchar(40),
  olmos smallint not null default 0,
  titulo varchar(150) not null,
  empresa varchar(60),
  por varchar(60));
create index if not exists bs_avisos_fecha on rl.bs_avisos (fecha desc);
alter table rl.bs_avisos enable row level security;

-- Verificacion (metadatos)
select column_name, data_type from information_schema.columns
 where table_schema = 'rl' and table_name = 'bs_avisos' order by ordinal_position;
