-- Nombre de usuario, celular y Google. Correo y contraseña pasan a ser opcionales
ALTER TABLE "usuarios" ADD COLUMN     "google_id" TEXT,
ADD COLUMN     "telefono" TEXT,
ADD COLUMN     "usuario" TEXT,
ALTER COLUMN "correo" DROP NOT NULL,
ALTER COLUMN "contrasena_hash" DROP NOT NULL;

-- Las cuentas que ya existían reciben un usuario automático: lo de antes de la @ del correo
-- (solo letras, números, punto y guion bajo) más su id, para que no se repita
UPDATE "usuarios"
SET "usuario" = left(regexp_replace(lower(split_part("correo", '@', 1)), '[^a-z0-9._]', '', 'g'), 20) || "id"
WHERE "usuario" IS NULL;

ALTER TABLE "usuarios" ALTER COLUMN "usuario" SET NOT NULL;

-- CreateTable
CREATE TABLE "codigos_verificacion" (
    "id" SERIAL NOT NULL,
    "telefono" TEXT NOT NULL,
    "codigo_hash" TEXT NOT NULL,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "expira_en" TIMESTAMP(3) NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "codigos_verificacion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "codigos_verificacion_telefono_idx" ON "codigos_verificacion"("telefono");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_usuario_key" ON "usuarios"("usuario");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_telefono_key" ON "usuarios"("telefono");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_google_id_key" ON "usuarios"("google_id");
