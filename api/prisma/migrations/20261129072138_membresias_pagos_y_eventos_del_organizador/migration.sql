-- CreateEnum
CREATE TYPE "EstadoPago" AS ENUM ('SIMULADO');

-- AlterTable
ALTER TABLE "eventos" ADD COLUMN     "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "pagos" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "plan" "PlanMembresia" NOT NULL,
    "monto" DECIMAL(8,2) NOT NULL,
    "estado" "EstadoPago" NOT NULL DEFAULT 'SIMULADO',
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pagos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pagos_usuario_id_idx" ON "pagos"("usuario_id");

-- CreateIndex
CREATE INDEX "eventos_organizador_id_creado_en_idx" ON "eventos"("organizador_id", "creado_en");

-- AddForeignKey
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
