-- DropIndex
DROP INDEX "shops_owner_id_idx";

-- AlterTable
ALTER TABLE "shops" ADD COLUMN     "place_name" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "shops_owner_id_key" ON "shops"("owner_id");

