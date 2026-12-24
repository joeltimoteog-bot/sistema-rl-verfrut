-- _CAP_DNI_IDX_V1 (23-dic-2026, Fase 4, aprobado por Joel; ya aplicado en produccion el 23-dic 22:56):
-- indice para buscar asistentes de capacitaciones por DNI (modulo KPIs, cron rl-kpi-reloj cada 15 min).
-- Medido: de 276 ms promedio (hasta 2.8 s leyendo de disco) a ~1.4 ms. No cambia datos ni resultados.
create index if not exists ix_cap_asistentes_dni on rl.cap_asistentes (dni);
analyze rl.cap_asistentes;
