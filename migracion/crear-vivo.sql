-- _VIVO_SB_V1 (09-dic-2026): Monitor en vivo sin Firebase (fase 4a, en paralelo a Firebase)
create table if not exists rl.presencia_vivo (
  usuario text primary key,
  nombre text,
  rol text,
  empresa text,
  sistema text,
  modulo text,
  pagina text,
  online boolean not null default true,
  ultimo timestamptz not null default now(),
  desde timestamptz not null default now()
);
create index if not exists ix_presencia_vivo_ultimo on rl.presencia_vivo (ultimo desc);
alter table rl.presencia_vivo enable row level security;

create table if not exists rl.trafico_eventos (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  usuario text not null,
  nombre text,
  rol text,
  sistema text,
  accion text not null,
  destino text,
  detalle text,
  tipo text
);
create index if not exists ix_trafico_eventos_ts on rl.trafico_eventos (ts desc);
alter table rl.trafico_eventos enable row level security;
-- Revertir: drop table rl.trafico_eventos; drop table rl.presencia_vivo;
