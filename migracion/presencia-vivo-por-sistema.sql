-- _VIVO_SB_V3 (10-dic-2026): rl.presencia_vivo pasa a tener UNA FILA POR USUARIO Y SISTEMA.
-- Antes la llave era solo el usuario: si alguien tenia abiertos el RR.LL. y Evaluaciones / Capacitaciones ETI,
-- el ultimo latido pisaba al otro y el Monitor no veia los sistemas ETI. Ejecutar DESPUES de publicar el servidor
-- (el servidor nuevo funciona con la llave antigua y con la nueva). No borra filas.
update rl.presencia_vivo set sistema = 'RR.LL' where sistema is null or sistema = '';
alter table rl.presencia_vivo alter column sistema set default 'RR.LL';
alter table rl.presencia_vivo alter column sistema set not null;
alter table rl.presencia_vivo drop constraint presencia_vivo_pkey;
alter table rl.presencia_vivo add constraint presencia_vivo_pkey primary key (usuario, sistema);
select count(*) as filas, count(distinct usuario) as usuarios from rl.presencia_vivo;
-- Revertir (si hiciera falta; antes deja una fila por usuario):
--   delete from rl.presencia_vivo a using rl.presencia_vivo b where a.usuario = b.usuario and a.ultimo < b.ultimo;
--   alter table rl.presencia_vivo drop constraint presencia_vivo_pkey; alter table rl.presencia_vivo add constraint presencia_vivo_pkey primary key (usuario);
