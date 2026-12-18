-- DropIndex
DROP INDEX "adoption_requests_user_id_pet_id_key";

-- AlterTable
ALTER TABLE "adoption_requests" ADD COLUMN     "decided_at" TIMESTAMP(3),
ADD COLUMN     "decided_by_id" TEXT;

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "kind" TEXT,
ADD COLUMN     "vars" JSONB;

-- AlterTable
ALTER TABLE "pets" ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "location_id" TEXT;

-- AlterTable
ALTER TABLE "reviews" ALTER COLUMN "rating" DROP NOT NULL;

-- CreateTable
CREATE TABLE "shelters" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "about" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shelters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_hits" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rate_hits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shelters_slug_key" ON "shelters"("slug");

-- CreateIndex
CREATE INDEX "rate_hits_key_created_at_idx" ON "rate_hits"("key", "created_at");

-- CreateIndex
CREATE INDEX "adoption_requests_pet_id_status_idx" ON "adoption_requests"("pet_id", "status");

-- CreateIndex
CREATE INDEX "adoption_requests_user_id_request_date_idx" ON "adoption_requests"("user_id", "request_date");

-- CreateIndex
CREATE INDEX "pets_status_created_at_idx" ON "pets"("status", "created_at");

-- CreateIndex
CREATE INDEX "pets_location_id_idx" ON "pets"("location_id");

-- AddForeignKey
ALTER TABLE "pets" ADD CONSTRAINT "pets_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "shelters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adoption_requests" ADD CONSTRAINT "adoption_requests_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- One open application per person and pet. Someone who withdrew or was turned down may apply again.
CREATE UNIQUE INDEX "adoption_requests_one_open_per_pet"
  ON "adoption_requests"("user_id", "pet_id")
  WHERE "status" IN ('PENDING', 'APPROVED');

-- A pet used to be locked as soon as the first person applied. Applications now stay open
-- until staff choose someone, so reopen pets that were only locked by that old rule.
UPDATE "pets" p SET "status" = 'ADOPTED'
  WHERE p."status" = 'PENDING'
    AND EXISTS (SELECT 1 FROM "adoption_requests" r WHERE r."pet_id" = p."id" AND r."status" = 'APPROVED');
UPDATE "pets" SET "status" = 'AVAILABLE' WHERE "status" = 'PENDING';
