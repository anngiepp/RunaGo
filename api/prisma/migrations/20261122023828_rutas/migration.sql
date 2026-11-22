-- CreateTable
CREATE TABLE "rutas" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "veces_agregada" INTEGER NOT NULL DEFAULT 0,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rutas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rutas_eventos" (
    "ruta_id" INTEGER NOT NULL,
    "evento_id" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL,

    CONSTRAINT "rutas_eventos_pkey" PRIMARY KEY ("ruta_id","evento_id")
);

-- CreateTable
CREATE TABLE "rutas_guardadas" (
    "usuario_id" INTEGER NOT NULL,
    "ruta_id" INTEGER NOT NULL,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rutas_guardadas_pkey" PRIMARY KEY ("usuario_id","ruta_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "rutas_nombre_key" ON "rutas"("nombre");

-- CreateIndex
CREATE INDEX "rutas_eventos_evento_id_idx" ON "rutas_eventos"("evento_id");

-- CreateIndex
CREATE UNIQUE INDEX "rutas_eventos_ruta_id_orden_key" ON "rutas_eventos"("ruta_id", "orden");

-- CreateIndex
CREATE INDEX "rutas_guardadas_ruta_id_idx" ON "rutas_guardadas"("ruta_id");

-- AddForeignKey
ALTER TABLE "rutas_eventos" ADD CONSTRAINT "rutas_eventos_ruta_id_fkey" FOREIGN KEY ("ruta_id") REFERENCES "rutas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutas_eventos" ADD CONSTRAINT "rutas_eventos_evento_id_fkey" FOREIGN KEY ("evento_id") REFERENCES "eventos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutas_guardadas" ADD CONSTRAINT "rutas_guardadas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutas_guardadas" ADD CONSTRAINT "rutas_guardadas_ruta_id_fkey" FOREIGN KEY ("ruta_id") REFERENCES "rutas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
