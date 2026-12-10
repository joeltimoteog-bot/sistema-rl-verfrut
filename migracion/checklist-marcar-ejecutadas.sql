-- _CHECKLIST_EJECUTADAS_V1 (10-dic-2026): las programaciones "EVALUACIONES DE CHECKLIST" se marcan solas
-- con las evaluaciones que el supervisor registro (QR o manual) en cada fecha programada (regla vigente: fecha por fecha).
-- Antes nadie llenaba fechasEjecutadas y el aviso flotante decia "VENCIDA" aunque el supervisor si habia evaluado.
-- Solo AGREGA fechas a fechasEjecutadas; cuando todas las fechas tienen evaluaciones, estado = 'ejecutada'.
-- Nunca quita nada ni toca otras programaciones.
create or replace function eti.checklist_marcar_ejecutadas() returns integer
language plpgsql as $$
declare n integer := 0; r record; nuevas jsonb; todas boolean;
begin
  for r in
    select p.id, p.datos, eti._rg_nn(coalesce(p.datos->>'supervisor','')) sup
    from eti.programaciones_eti p
    where p.datos->>'tema' ilike '%CHECKLIST%' and coalesce(p.datos->>'estado','') <> 'ejecutada'
  loop
    select coalesce(jsonb_agg(distinct x.fecha order by x.fecha), '[]'::jsonb) into nuevas
    from jsonb_array_elements_text(coalesce(r.datos->'fechas','[]'::jsonb)) x(fecha)
    where (coalesce(r.datos->'fechasEjecutadas','[]'::jsonb) ? x.fecha)
       or exists (select 1 from eti.respuestas_qr q where q.datos->>'fecha' = x.fecha and eti._rg_nn(coalesce(q.datos->>'sup','')) = r.sup)
       or exists (select 1 from eti.evaluaciones_conocimiento e where e.datos->>'fecha' = x.fecha and eti._rg_nn(coalesce(e.datos->>'sup','')) = r.sup);
    if nuevas <> coalesce(r.datos->'fechasEjecutadas','[]'::jsonb) and jsonb_array_length(nuevas) > jsonb_array_length(coalesce(r.datos->'fechasEjecutadas','[]'::jsonb)) then
      todas := jsonb_array_length(nuevas) >= jsonb_array_length(coalesce(r.datos->'fechas','[]'::jsonb)) and jsonb_array_length(coalesce(r.datos->'fechas','[]'::jsonb)) > 0;
      update eti.programaciones_eti
         set datos = datos || jsonb_build_object('fechasEjecutadas', nuevas)
                           || case when todas then jsonb_build_object('estado', 'ejecutada', 'ejecutadaEn', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'cierreChecklist', jsonb_build_object('tipo', 'evaluaciones', 'en', now())) else '{}'::jsonb end,
             actualizado = now()
       where id = r.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
-- Primera corrida (devuelve cuantas programaciones actualizo):
select eti.checklist_marcar_ejecutadas() as actualizadas;
-- Cada 10 minutos, junto a la tarea eti-rango:
select cron.schedule('eti-checklist', '*/10 * * * *', 'select eti.checklist_marcar_ejecutadas()');
-- Revertir: select cron.unschedule('eti-checklist'); drop function eti.checklist_marcar_ejecutadas();
