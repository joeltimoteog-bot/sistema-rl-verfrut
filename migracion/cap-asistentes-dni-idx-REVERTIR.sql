-- Revierte _CAP_DNI_IDX_V1: quita el indice (las consultas vuelven a recorrer toda la tabla, sin perder datos).
drop index if exists rl.ix_cap_asistentes_dni;
