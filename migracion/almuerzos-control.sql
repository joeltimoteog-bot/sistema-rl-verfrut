-- ════════════════════════════════════════════════════════════════════════════
-- _ALM_CONTROL_V1 (17-dic-2026) — Programar Almuerzos: control diario e indicadores
-- Decision de Joel: registro completo de cada dia (quien recibio y por que no), novedades con
-- fecha (vacaciones, permiso, descanso medico, suspension), falta del dia, altas y bajas con fecha.
-- Tablas NUEVAS y aparte: la lista (rl.almuerzos) y la bitacora (rl.almuerzos_bitacora) NO se tocan
-- (siguen copiandose a la hoja de respaldo como siempre).
-- Revertir: almuerzos-control-REVERTIR.sql   ·   Apagar sin borrar: secreto ALM_CONTROL=off
-- ════════════════════════════════════════════════════════════════════════════
BEGIN;

-- 1) Registro de cada dia: una fila por persona de la lista
CREATE TABLE IF NOT EXISTS rl.alm_dia (
  fecha          date        NOT NULL,
  dni            text        NOT NULL,
  nombre         text,
  empresa        text,
  comedor        text,
  recibio        boolean     NOT NULL,
  motivo         text,                    -- por que no recibio: VACACIONES, PERMISO, ..., FALTA
  fuente         text        NOT NULL,    -- ENVIO (correo del dia) | FALTA (marcada) | BITACORA (dias anteriores, sin motivos)
  registrado_por text,
  actualizado    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (fecha, dni)
);

-- 2) Novedades con fecha: la persona no se programa entre "desde" y "hasta"
CREATE TABLE IF NOT EXISTS rl.alm_novedades (
  id          bigserial   PRIMARY KEY,
  dni         text        NOT NULL,
  nombre      text,
  empresa     text,
  motivo      text        NOT NULL,
  desde       date        NOT NULL,
  hasta       date        NOT NULL,
  obs         text,
  creado_por  text,
  creado      timestamptz NOT NULL DEFAULT now(),
  anulado     boolean     NOT NULL DEFAULT false,
  anulado_por text,
  anulado_en  timestamptz,
  CONSTRAINT alm_novedades_rango CHECK (hasta >= desde)
);
CREATE INDEX IF NOT EXISTS alm_novedades_dni ON rl.alm_novedades (dni, hasta);

-- 3) Altas y bajas con fecha
CREATE TABLE IF NOT EXISTS rl.alm_movimientos (
  id      bigserial   PRIMARY KEY,
  dni     text        NOT NULL,
  nombre  text,
  empresa text,
  tipo    text        NOT NULL CHECK (tipo IN ('ALTA', 'BAJA')),
  motivo  text,
  fecha   date        NOT NULL,
  por     text,
  creado  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS alm_movimientos_fecha ON rl.alm_movimientos (fecha);

-- Solo el servidor del sistema las usa (sin acceso publico)
ALTER TABLE rl.alm_dia         ENABLE ROW LEVEL SECURITY;
ALTER TABLE rl.alm_novedades   ENABLE ROW LEVEL SECURITY;
ALTER TABLE rl.alm_movimientos ENABLE ROW LEVEL SECURITY;

-- 4) Dias anteriores: se copian de la bitacora SOLO quienes recibieron (la bitacora no guardaba a los demas)
INSERT INTO rl.alm_dia (fecha, dni, nombre, empresa, comedor, recibio, motivo, fuente, registrado_por)
SELECT DISTINCT ON (b.fecha::date, lpad(regexp_replace(b.dni::text, '\D', '', 'g'), 8, '0'))
       b.fecha::date, lpad(regexp_replace(b.dni::text, '\D', '', 'g'), 8, '0'), b.nombre, b.empresa, b.comedor,
       true, NULL, 'BITACORA', b.enviado_por
FROM rl.almuerzos_bitacora b
WHERE b.fecha IS NOT NULL AND regexp_replace(coalesce(b.dni::text, ''), '\D', '', 'g') <> ''
ORDER BY b.fecha::date, lpad(regexp_replace(b.dni::text, '\D', '', 'g'), 8, '0'), b.fila DESC
ON CONFLICT (fecha, dni) DO NOTHING;

COMMIT;

-- Verificacion (solo conteos)
SELECT 'alm_dia' t, count(*) filas, count(DISTINCT fecha) dias FROM rl.alm_dia
UNION ALL SELECT 'alm_novedades', count(*), NULL FROM rl.alm_novedades
UNION ALL SELECT 'alm_movimientos', count(*), NULL FROM rl.alm_movimientos;
