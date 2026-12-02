-- Rutas creadas por organizadores (las del seed también tienen autor)
ALTER TABLE "rutas" ADD COLUMN "organizador_id" INTEGER;

CREATE INDEX "rutas_organizador_id_idx" ON "rutas"("organizador_id");

ALTER TABLE "rutas" ADD CONSTRAINT "rutas_organizador_id_fkey" FOREIGN KEY ("organizador_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
