-- _EQUIPO_PERSONAL_V1 (09-dic-2026): declaracion de equipo (empresa / personal) al ingresar desde un equipo nuevo
create table if not exists rl.equipo_declaraciones (
  id bigint generated always as identity primary key,
  fecha timestamptz not null default now(),
  usuario text not null,
  tipo text not null check (tipo in ('empresa','personal')),
  evento text not null check (evento in ('declaro','recordatorio','corrigio')),
  acepto boolean,
  dispositivo text,
  equipo_id text
);
create index if not exists ix_equipo_decl_usuario on rl.equipo_declaraciones (usuario, fecha desc);
alter table rl.equipo_declaraciones enable row level security;
-- Revertir: drop table rl.equipo_declaraciones;
