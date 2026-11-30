-- ═══════════════════════════════════════════════════════════════════════════
-- _CESES_V1 (29-nov-2026, pedido de Joel) — Finiquitos y suspensiones masivas como modulo del Sistema RR.LL.
-- Tablas NUEVAS en el Supabase del RR.LL. (esquema rl). No toca ninguna tabla existente.
-- Las fechas se guardan como texto AAAA-MM-DD, igual que en la hoja de origen (CESES_SPL_BASE), para migrar sin transformar.
-- Usuarios, roles, permisos y sesiones NO se crean: el modulo usa el login y el Acceso a Modulos del RR.LL.
-- Trabajadores NO se duplican: el modulo lee el padron del RR.LL. (rl.trabajadores_rapel / _verfrut).
-- Volver atras: ceses-crear-tablas-REVERTIR.sql
-- ═══════════════════════════════════════════════════════════════════════════
create table if not exists rl.ces_programacion (
  id bigint primary key,                    -- mismo id que la hoja "programacion"
  dni text, nombres text, empresa text, f_inicio text, f_renovacion text, f_termino text, fundo text, cargo text, direccion text,
  anios text, meses text, dias text, estado text, ruta text, codigo text, fundo_zona text, estatus text, semana_mes text,
  fecha_firma text, mes text, anio text, fecha_doc text, fecha_inicio_sl text, fecha_fin_sl text, fecha_retorno text, cant_dias text,
  observacion text, estado_retorno text, fecha_pago text, status02 text, responsable_sector text, apoyos text, horario_firma text,
  origen text, creado_en text,
  creado_por text, actualizado_por text, actualizado timestamptz not null default now()
);
create index if not exists ix_ces_prog_dni     on rl.ces_programacion (dni);
create index if not exists ix_ces_prog_fecha   on rl.ces_programacion (fecha_doc);
create index if not exists ix_ces_prog_estatus on rl.ces_programacion (estatus, fecha_doc);
create index if not exists ix_ces_prog_ruta    on rl.ces_programacion (upper(btrim(ruta)), fecha_doc);
create index if not exists ix_ces_prog_retorno on rl.ces_programacion (fecha_retorno);
create sequence if not exists rl.ces_programacion_id_seq;   -- los registros nuevos del modulo toman su id de aqui (la carga la deja en el id mas alto)

create table if not exists rl.ces_modificaciones (
  id_mod text primary key,
  fecha_hora text, usuario text, id_registro bigint, dni text, nombres text, tipo text,
  antes text, despues text, motivo text, clave_original text, lote_mod text,
  creado timestamptz not null default now()
);
create index if not exists ix_ces_mod_registro on rl.ces_modificaciones (id_registro);
create index if not exists ix_ces_mod_dni      on rl.ces_modificaciones (dni);

create table if not exists rl.ces_responsables (
  fundo text primary key, analista text, correo_analista text, supervisor text, correo_supervisor text,
  actualizado timestamptz not null default now()
);

create table if not exists rl.ces_firmas (
  fecha_doc text not null, sector text not null, responsable text, apoyos text, horario text, sector_reasignado text,
  actualizado timestamptz not null default now(),
  primary key (fecha_doc, sector)
);

-- Nadie entra a estas tablas por la API publica de Supabase: solo el servidor del RR.LL.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on table rl.ces_programacion, rl.ces_modificaciones, rl.ces_responsables, rl.ces_firmas from anon;
    revoke all on sequence rl.ces_programacion_id_seq from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on table rl.ces_programacion, rl.ces_modificaciones, rl.ces_responsables, rl.ces_firmas from authenticated;
    revoke all on sequence rl.ces_programacion_id_seq from authenticated;
  end if;
end $$;
