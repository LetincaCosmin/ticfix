BEGIN;
-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "beautyAllowed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "icon" TEXT NOT NULL DEFAULT 'flower',
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "acceptingBookings" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "administrativelyHidden" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "commercialAcceptedById" TEXT,
ADD COLUMN     "commercialModel" TEXT NOT NULL DEFAULT 'LEGACY',
ADD COLUMN     "commercialRateId" TEXT,
ADD COLUMN     "needsReclassification" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "BusinessPhoto" ADD COLUMN     "locationId" TEXT;

-- AlterTable
ALTER TABLE "BusinessLocation" ADD COLUMN     "phone" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "publicEmail" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "welcomeReserved" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "FiscalProfile" ADD COLUMN     "validatedAt" TIMESTAMPTZ(3),
ADD COLUMN     "validatedById" TEXT,
ADD COLUMN     "validationStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED';

-- CreateTable
CREATE TABLE "BusinessCategory" (
    "businessId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "BusinessCategory_pkey" PRIMARY KEY ("businessId","categoryId")
);

-- CreateIndex
CREATE INDEX "BusinessCategory_categoryId_idx" ON "BusinessCategory"("categoryId");

-- AddForeignKey
ALTER TABLE "BusinessPhoto" ADD CONSTRAINT "BusinessPhoto_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "BusinessLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessCategory" ADD CONSTRAINT "BusinessCategory_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessCategory" ADD CONSTRAINT "BusinessCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

UPDATE "Category" SET active=false,"beautyAllowed"=false;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-hairstyling','coafor-hairstyling','Coafor și hairstyling',true,true,1,'scissors') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-barber','frizerie-barber-shop','Frizerie și barber shop',true,true,2,'scissors') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-nails','manichiura-pedichiura','Manichiură și pedichiură',true,true,3,'sparkles') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-cosmetics','cosmetica','Cosmetică',true,true,4,'flower') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-brows','laminare-stilizare-sprancene','Laminare și stilizare sprâncene',true,true,5,'eye') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-lashes','extensii-gene','Extensii gene',true,true,6,'eye') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-hair-removal','epilare-definitiva','Epilare definitivă',true,true,7,'zap') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-spa','masaj-spa','Masaj și SPA',true,true,8,'waves') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-micropigmentation','micropigmentare','Micropigmentare',true,true,9,'palette') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-makeup','machiaj-profesional','Machiaj profesional',true,true,10,'palette') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-tattoo','tatuaje-piercing','Tatuaje și piercing',true,true,11,'gem') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
INSERT INTO "Category"(id,slug,name,active,"beautyAllowed","sortOrder",icon) VALUES('category-other-beauty','alte-servicii','Alte servicii',true,true,1000000,'flower') ON CONFLICT(id) DO UPDATE SET name=excluded.name,slug=excluded.slug,active=true,"beautyAllowed"=true,"sortOrder"=excluded."sortOrder",icon=excluded.icon;
UPDATE "Business" SET "needsReclassification"=true WHERE "categoryId" IN(SELECT id FROM "Category" WHERE NOT "beautyAllowed");
ALTER TABLE public."BusinessCategory" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BusinessCategory" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public."BusinessCategory" TO ticfix_app;
ALTER TABLE "Category" ADD CONSTRAINT "Category_other_last" CHECK(slug<>'alte-servicii' OR "sortOrder"=1000000);
CREATE FUNCTION ticfix_private.one_owner_business() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF NEW.role='OWNER' AND (SELECT "commercialModel" FROM public."Business" WHERE id=NEW."businessId")='WELCOME_V2' THEN
 PERFORM id FROM public."User" WHERE id=NEW."userId" FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public."BusinessMember" WHERE "userId"=NEW."userId" AND role='OWNER' AND "businessId"<>NEW."businessId") THEN RAISE EXCEPTION 'ONE_BUSINESS_PER_OWNER'; END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER one_owner_business BEFORE INSERT OR UPDATE ON public."BusinessMember" FOR EACH ROW EXECUTE FUNCTION ticfix_private.one_owner_business();
COMMIT;
