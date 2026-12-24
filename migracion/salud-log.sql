-- _SALUD_SUPABASE_V1 (23-dic-2026, opcion B aprobada por Joel): registro de errores y lentitud de los navegadores
-- (antes en la hoja LOG_ERRORES de Google). Sin datos de trabajadores: usuario del sistema, pagina, accion y tiempos.
-- Se puede ejecutar dos veces sin problema. Revertir: migracion/salud-log-REVERTIR.sql
create table if not exists rl.salud_log (
  id bigint generated always as identity primary key,
  fecha timestamptz not null default now(),
  fecha_cliente text,
  origen text not null default 'cliente',
  usuario text,
  pagina text,
  tipo text,
  accion text,
  ms int,
  en_linea boolean not null default true,
  detalle text,
  navegador text
);
create index if not exists ix_salud_log_fecha on rl.salud_log (fecha);
alter table rl.salud_log enable row level security;
select column_name, data_type from information_schema.columns where table_schema = 'rl' and table_name = 'salud_log' order by ordinal_position;
