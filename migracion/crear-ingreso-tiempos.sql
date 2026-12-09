-- _TIEMPO_INGRESO_V1 (09-dic-2026): cuanto tarda cada ingreso al Sistema RR.LL. (solo tiempos)
create table if not exists rl.ingreso_tiempos (
  id bigint generated always as identity primary key,
  fecha timestamptz not null default now(),
  usuario text not null,
  credenciales_ms int,
  via text,
  ingreso_ms int,
  panel_ms int,
  equipo_nuevo boolean,
  dispositivo text,
  conexion text,
  pagina text
);
create index if not exists ix_ingreso_tiempos_fecha on rl.ingreso_tiempos (fecha desc);
alter table rl.ingreso_tiempos enable row level security;
-- Revertir: drop table rl.ingreso_tiempos;
