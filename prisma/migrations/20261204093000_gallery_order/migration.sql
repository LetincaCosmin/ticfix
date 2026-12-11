BEGIN;
ALTER TABLE "BusinessPhoto" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;
INSERT INTO "BusinessPhoto"(id,"businessId",url,alt,"createdAt","sortOrder") SELECT 'legacy-cover-'||b.id,b.id,b."imageUrl",'Imagine principala existenta',b."createdAt",0 FROM "Business" b WHERE b."imageUrl" IS NOT NULL AND b."imageUrl"<>'' AND NOT EXISTS(SELECT 1 FROM "BusinessPhoto" p WHERE p."businessId"=b.id AND p.url=b."imageUrl");
INSERT INTO "BusinessPhoto"(id,"businessId","locationId",url,alt,"createdAt","sortOrder") SELECT 'legacy-location-'||l.id,l."businessId",l.id,l."imageUrl",'Fotografie existenta',l."createdAt",0 FROM "BusinessLocation" l WHERE l."imageUrl" IS NOT NULL AND l."imageUrl"<>'' AND NOT EXISTS(SELECT 1 FROM "BusinessPhoto" p WHERE p."businessId"=l."businessId" AND p.url=l."imageUrl");
UPDATE "Business" SET "imageUrl"=(SELECT p.url FROM "BusinessPhoto" p WHERE p."businessId"="Business".id ORDER BY p."sortOrder",p."createdAt",p.id LIMIT 1) WHERE "imageUrl" IS NULL;
COMMIT;
