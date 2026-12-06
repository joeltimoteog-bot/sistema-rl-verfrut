-- 02-eti-rango-activar.sql — _ETI_RANGO_V1: aplicar y dejar programado (SOLO después de publicar el servidor con eti-sync protegido)
SELECT eti.recalcular_rangos() AS programaciones_cambiadas;
SELECT cron.schedule('eti-rango', '*/10 * * * *', 'SELECT eti.recalcular_rangos()');
