-- _INV_EVENTOS_V1 (12-dic-2026): Inventario de canastas por eventos. Tablas nuevas; no toca las tablas inv_* anteriores.
create table if not exists rl.inve_eventos (
  id bigserial primary key, titulo text not null, anio int not null, tipo text not null default 'CANASTA',
  desde date, hasta date, previstas int, estado text not null default 'ABIERTO',
  creado_por text, creado timestamptz not null default now(), cerrado_por text, cerrado timestamptz);
create table if not exists rl.inve_receta (
  id bigserial primary key, evento_id bigint not null references rl.inve_eventos(id), producto text not null,
  cantidad numeric not null check (cantidad > 0), unidad text, pedido numeric, orden int not null default 0);
create unique index if not exists inve_receta_uk on rl.inve_receta (evento_id, lower(btrim(producto)));
create table if not exists rl.inve_recepciones (
  id bigserial primary key, evento_id bigint not null references rl.inve_eventos(id), fecha date not null, producto text not null,
  marca text, contenido text, empaque text, empaques numeric not null check (empaques > 0), und_empaque numeric not null check (und_empaque > 0),
  unidades numeric not null check (unidades > 0), vence date, responsable text, obs text,
  usuario text, creado timestamptz not null default now(), anulado boolean not null default false, anulado_por text, anulado_ts timestamptz);
create table if not exists rl.inve_armados (
  id bigserial primary key, evento_id bigint not null references rl.inve_eventos(id), fecha date not null, cantidad int not null check (cantidad > 0),
  responsable text, obs text, consumo jsonb not null default '[]'::jsonb,
  usuario text, creado timestamptz not null default now(), anulado boolean not null default false, anulado_por text, anulado_ts timestamptz);
create table if not exists rl.inve_jornadas (
  evento_id bigint not null references rl.inve_eventos(id), fecha date not null, lista int not null default 0 check (lista >= 0), tickets int not null default 0 check (tickets >= 0),
  sectores text, responsable text, subresponsable text, autoriza text, cerrado boolean not null default false, cerrado_por text, cerrado_ts timestamptz,
  usuario text, actualizado timestamptz not null default now(), primary key (evento_id, fecha));
create table if not exists rl.inve_donaciones (
  id bigserial primary key, evento_id bigint not null references rl.inve_eventos(id), fecha date not null, cantidad int not null check (cantidad > 0),
  recibe text not null, autoriza text not null, sustento text,
  usuario text, creado timestamptz not null default now(), anulado boolean not null default false, anulado_por text, anulado_ts timestamptz);
create table if not exists rl.inve_cierres (
  id bigserial primary key, evento_id bigint not null references rl.inve_eventos(id), tipo text not null check (tipo in ('CANASTA','PRODUCTO')), producto text,
  cantidad numeric not null check (cantidad > 0), destino text not null, detalle text, autoriza text, fecha date not null,
  usuario text, creado timestamptz not null default now(), anulado boolean not null default false, anulado_por text, anulado_ts timestamptz);
create index if not exists inve_recepciones_ev on rl.inve_recepciones (evento_id);
create index if not exists inve_armados_ev on rl.inve_armados (evento_id);
create index if not exists inve_donaciones_ev on rl.inve_donaciones (evento_id);
create index if not exists inve_cierres_ev on rl.inve_cierres (evento_id);
alter table rl.inve_eventos enable row level security;
alter table rl.inve_receta enable row level security;
alter table rl.inve_recepciones enable row level security;
alter table rl.inve_armados enable row level security;
alter table rl.inve_jornadas enable row level security;
alter table rl.inve_donaciones enable row level security;
alter table rl.inve_cierres enable row level security;
-- El evento anterior (lo registrado en el modulo antes de los eventos: abril y mayo de 2026) queda como evento 0, solo de consulta.
insert into rl.inve_eventos (id, titulo, anio, tipo, desde, hasta, estado, creado_por)
values (0, 'Día del Trabajo', 2026, 'BOLSA', date '2026-04-27', date '2026-05-15', 'ANTERIOR', 'sistema')
on conflict (id) do nothing;

-- _INV_SEDE_V1 (12-dic-2026): cada evento es de una sede (Piura u Olmos). Lo que ya existe queda en Piura.
alter table rl.inve_eventos add column if not exists sede text not null default 'PIURA';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'inve_eventos_sede_chk') then
    alter table rl.inve_eventos add constraint inve_eventos_sede_chk check (sede in ('PIURA', 'OLMOS'));
  end if;
end $$;
create index if not exists inve_eventos_sede on rl.inve_eventos (sede);
