-- Rutas que cada usuario agregó completas a su plan
-- CreateTable
CREATE TABLE "rutas_en_plan" (
    "usuario_id" INTEGER NOT NULL,
    "ruta_id" INTEGER NOT NULL,
    "agregada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rutas_en_plan_pkey" PRIMARY KEY ("usuario_id","ruta_id")
);

-- CreateIndex
CREATE INDEX "rutas_en_plan_ruta_id_idx" ON "rutas_en_plan"("ruta_id");

-- AddForeignKey
ALTER TABLE "rutas_en_plan" ADD CONSTRAINT "rutas_en_plan_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutas_en_plan" ADD CONSTRAINT "rutas_en_plan_ruta_id_fkey" FOREIGN KEY ("ruta_id") REFERENCES "rutas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

