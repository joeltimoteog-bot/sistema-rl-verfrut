-- _EVAL_EJECUTADAS_V1 (10-dic-2026): las programaciones de EVALUACIONES ETI (eti.programaciones_eval) se marcan solas,
-- con la misma REGLA POR RANGO del Check List (decision de Joel, 10-dic-2026): si el supervisor tiene al menos una
-- evaluacion (QR o manual) en CUALQUIER dia entre la primera y la ultima fecha programada, se marcan todas las fechas
-- y la programacion queda 'ejecutada'. Asi deja de salir la alerta flotante "VENCIDA" cuando si evaluo.
-- Solo AGREGA fechas a fechasEjecutadas y pone estado = 'ejecutada'. Nunca quita nada ni toca otras tablas.
create or replace function eti.eval_marcar_ejecutadas() returns integer
language plpgsql as $$
declare n integer := 0; r record; nuevas jsonb; f1 text; f2 text; hay boolean;
begin
  for r in
    select p.id, p.datos, eti._rg_nn(coalesce(p.datos->>'sup','')) sup
    from eti.programaciones_eval p
    where coalesce(p.datos->>'estado','') <> 'ejecutada'
  loop
    select min(left(x.fecha, 10)), max(left(x.fecha, 10)) into f1, f2
    from jsonb_array_elements_text(coalesce(r.datos->'fechas','[]'::jsonb)) x(fecha)
    where x.fecha ~ '^\d{4}-\d{2}-\d{2}';
    if f1 is null or r.sup = '' then continue; end if;
    hay := exists (select 1 from eti.respuestas_qr q where left(q.datos->>'fecha', 10) between f1 and f2 and eti._rg_nn(coalesce(q.datos->>'sup','')) = r.sup)
        or exists (select 1 from eti.evaluaciones_conocimiento e where left(e.datos->>'fecha', 10) between f1 and f2 and eti._rg_nn(coalesce(e.datos->>'sup','')) = r.sup);
    if not hay then continue; end if;
    select coalesce(jsonb_agg(distinct x.fecha order by x.fecha), '[]'::jsonb) into nuevas
    from (select jsonb_array_elements_text(coalesce(r.datos->'fechas','[]'::jsonb))
          union select jsonb_array_elements_text(coalesce(r.datos->'fechasEjecutadas','[]'::jsonb))) x(fecha);
    update eti.programaciones_eval
       set datos = datos || jsonb_build_object('fechasEjecutadas', nuevas)
                         || jsonb_build_object('estado', 'ejecutada', 'ejecutadaEn', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'cierreEval', jsonb_build_object('tipo', 'evaluaciones-rango', 'desde', f1, 'hasta', f2, 'en', now())),
           actualizado = now()
     where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
select cron.schedule('eti-eval-rango', '*/10 * * * *', 'select eti.eval_marcar_ejecutadas()');
select eti.eval_marcar_ejecutadas() as actualizadas;
-- Revertir (en otra consulta): select cron.unschedule('eti-eval-rango'); drop function eti.eval_marcar_ejecutadas();
