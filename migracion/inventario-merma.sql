-- _INV_MERMA_V1 (21-dic-2026) — Inventario de canastas: merma (unidades que se danan despues de la recepcion,
-- por ejemplo al abrir cajas o paquetes) y correccion de armados con historial.
-- Crea la tabla rl.inve_mermas (vacia) y agrega a rl.inve_armados quien corrigio, cuando y el historial.
-- No borra ni cambia ningun dato existente. Revertir: inventario-merma-REVERTIR.sql
create table if not exists rl.inve_mermas (
  id bigserial primary key, evento_id bigint not null references rl.inve_eventos(id), fecha date not null,
  producto text not null, cantidad numeric not null check (cantidad > 0), tipo text not null, obs text not null,
  usuario text, creado timestamptz not null default now(), anulado boolean not null default false, anulado_por text, anulado_ts timestamptz,
  editado_por text, editado_ts timestamptz, cambios jsonb not null default '[]'::jsonb);
create index if not exists inve_mermas_ev on rl.inve_mermas (evento_id);
alter table rl.inve_mermas enable row level security;
alter table rl.inve_armados add column if not exists editado_por text;
alter table rl.inve_armados add column if not exists editado_ts  timestamptz;
alter table rl.inve_armados add column if not exists cambios     jsonb not null default '[]'::jsonb;

-- Verificacion (metadatos)
select table_name, column_name from information_schema.columns
 where table_schema = 'rl' and ((table_name = 'inve_mermas') or (table_name = 'inve_armados' and column_name in ('editado_por', 'editado_ts', 'cambios')))
 order by 1, 2;
