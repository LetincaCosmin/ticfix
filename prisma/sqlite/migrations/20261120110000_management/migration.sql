ALTER TABLE "User" ADD COLUMN "preferredTheme" TEXT NOT NULL DEFAULT 'dark';
CREATE TABLE "BusinessPhoto" ("id" TEXT NOT NULL PRIMARY KEY,"businessId" TEXT NOT NULL,"url" TEXT NOT NULL,"alt" TEXT NOT NULL,"createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "BusinessPhoto_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE);
CREATE INDEX "BusinessPhoto_businessId_idx" ON "BusinessPhoto"("businessId");
DROP TRIGGER business_state_insert;
DROP TRIGGER business_state_update;
CREATE TRIGGER business_state_insert BEFORE INSERT ON Business
WHEN NEW.status NOT IN ('PENDING','APPROVED','REJECTED','SUSPENDED') OR (NEW.published = 1 AND NEW.status <> 'APPROVED')
BEGIN SELECT RAISE(ABORT, 'invalid_business_publication'); END;
CREATE TRIGGER business_state_update BEFORE UPDATE ON Business
WHEN NEW.status NOT IN ('PENDING','APPROVED','REJECTED','SUSPENDED') OR (NEW.published = 1 AND NEW.status <> 'APPROVED')
BEGIN SELECT RAISE(ABORT, 'invalid_business_publication'); END;
