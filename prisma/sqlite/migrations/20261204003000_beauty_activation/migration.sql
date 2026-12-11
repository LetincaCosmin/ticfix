ALTER TABLE "Category" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Category" ADD COLUMN "icon" TEXT NOT NULL DEFAULT 'flower';
ALTER TABLE "Category" ADD COLUMN "beautyAllowed" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Business" ADD COLUMN "commercialModel" TEXT NOT NULL DEFAULT 'LEGACY';
ALTER TABLE "Business" ADD COLUMN "acceptingBookings" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Business" ADD COLUMN "administrativelyHidden" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Business" ADD COLUMN "needsReclassification" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Business" ADD COLUMN "commercialAcceptedById" TEXT;
ALTER TABLE "Business" ADD COLUMN "commercialRateId" TEXT;
ALTER TABLE "Booking" ADD COLUMN "welcomeReserved" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "FiscalProfile" ADD COLUMN "validationStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED';
ALTER TABLE "FiscalProfile" ADD COLUMN "validatedAt" DATETIME;
ALTER TABLE "FiscalProfile" ADD COLUMN "validatedById" TEXT;
CREATE TABLE "BusinessCategory"("businessId" TEXT NOT NULL,"categoryId" TEXT NOT NULL,PRIMARY KEY("businessId","categoryId"),FOREIGN KEY("businessId") REFERENCES "Business"(id) ON DELETE CASCADE,FOREIGN KEY("categoryId") REFERENCES "Category"(id) ON DELETE RESTRICT);
CREATE INDEX "BusinessCategory_categoryId_idx" ON "BusinessCategory"("categoryId");

ALTER TABLE "BusinessLocation" ADD COLUMN phone TEXT NOT NULL DEFAULT '';
ALTER TABLE "BusinessLocation" ADD COLUMN "publicEmail" TEXT NOT NULL DEFAULT '';
ALTER TABLE "BusinessPhoto" ADD COLUMN "locationId" TEXT REFERENCES "BusinessLocation"(id) ON DELETE RESTRICT;
