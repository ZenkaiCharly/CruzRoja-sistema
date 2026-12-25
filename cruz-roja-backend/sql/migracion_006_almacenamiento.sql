-- Tamaño de cada documento, para calcular el espacio usado en R2.
ALTER TABLE expediente.documentos ADD COLUMN IF NOT EXISTS tamano_bytes BIGINT NOT NULL DEFAULT 0;
