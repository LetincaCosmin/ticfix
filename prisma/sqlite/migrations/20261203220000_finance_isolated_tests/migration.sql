DROP TRIGGER IF EXISTS block_values_insert;
DROP TRIGGER IF EXISTS block_values_update;
DROP TRIGGER IF EXISTS booking_source_insert;
DROP TRIGGER IF EXISTS booking_source_update;
DROP TRIGGER IF EXISTS booking_values_insert;
DROP TRIGGER IF EXISTS booking_values_update;
DROP TRIGGER IF EXISTS break_values_insert;
DROP TRIGGER IF EXISTS break_values_update;
DROP TRIGGER IF EXISTS business_state_insert;
DROP TRIGGER IF EXISTS business_state_update;
DROP TRIGGER IF EXISTS invoice_line_values_insert;
DROP TRIGGER IF EXISTS invoice_line_values_update;
DROP TRIGGER IF EXISTS invoice_values_insert;
DROP TRIGGER IF EXISTS invoice_values_update;
DROP TRIGGER IF EXISTS location_capacity_insert;
DROP TRIGGER IF EXISTS location_capacity_update;
DROP TRIGGER IF EXISTS location_coordinates_update;
DROP TRIGGER IF EXISTS location_step_insert;
DROP TRIGGER IF EXISTS location_step_update;
DROP TRIGGER IF EXISTS notification_level_insert;
DROP TRIGGER IF EXISTS notification_level_update;
DROP TRIGGER IF EXISTS review_values_insert;
DROP TRIGGER IF EXISTS review_values_update;
DROP TRIGGER IF EXISTS role_value_insert;
DROP TRIGGER IF EXISTS role_value_update;
DROP TRIGGER IF EXISTS schedule_values_insert;
DROP TRIGGER IF EXISTS schedule_values_update;
DROP TRIGGER IF EXISTS service_values_insert;
DROP TRIGGER IF EXISTS service_values_update;
-- AlterTable
ALTER TABLE "User" ADD COLUMN "authId" TEXT;

-- CreateTable
CREATE TABLE "AuthRegistrationIntent" (
    "authId" TEXT NOT NULL PRIMARY KEY,
    "usage" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "FiscalProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT NOT NULL,
    "legalName" TEXT NOT NULL,
    "cui" TEXT NOT NULL,
    "legalForm" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "county" TEXT NOT NULL,
    "locality" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT 'RO',
    "tradeRegister" TEXT NOT NULL DEFAULT '',
    "vatStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "useAccountEmail" BOOLEAN NOT NULL DEFAULT true,
    "billingEmail" TEXT,
    "emailVerifiedAt" DATETIME,
    "anafVerifiedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FiscalProfile_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BillingRate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "effectiveAt" DATETIME NOT NULL,
    "priceBani" INTEGER NOT NULL,
    "welcomeCount" INTEGER NOT NULL,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "BillingSettings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'main',
    "automaticPreparationEnabled" BOOLEAN NOT NULL DEFAULT false,
    "restrictionsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "fiscalConfigured" BOOLEAN NOT NULL DEFAULT false,
    "issuer" JSONB,
    "vatRateBps" INTEGER,
    "termsVersion" TEXT NOT NULL DEFAULT 'TICFIX-COMMERCIAL-1',
    "jobActorId" TEXT,
    "approvedAt" DATETIME,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "BillingEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "fiscalProfileId" TEXT,
    "rateId" TEXT,
    "state" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "occurredAt" DATETIME NOT NULL,
    "priceBani" INTEGER NOT NULL DEFAULT 0,
    "amountBani" INTEGER NOT NULL DEFAULT 0,
    "welcomeUsed" BOOLEAN NOT NULL DEFAULT false,
    "promotionId" TEXT,
    "historyId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BillingEntry_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BillingEntry_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BillingEntry_fiscalProfileId_fkey" FOREIGN KEY ("fiscalProfileId") REFERENCES "FiscalProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BillingEntry_rateId_fkey" FOREIGN KEY ("rateId") REFERENCES "BillingRate" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BillingPromotion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "used" INTEGER NOT NULL DEFAULT 0,
    "effectiveAt" DATETIME NOT NULL,
    "expiresAt" DATETIME,
    "createdById" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BillingPromotion_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FinancialPayment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "invoiceId" TEXT NOT NULL,
    "amountBani" INTEGER NOT NULL,
    "receivedAt" DATETIME NOT NULL,
    "evidence" TEXT NOT NULL,
    "confirmedById" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FinancialPayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BillingJobRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "result" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "TransactionalEmail" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventKey" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fiscalProfileId" TEXT,
    "invoiceId" TEXT,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "html" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "providerId" TEXT,
    "nextAttemptAt" DATETIME,
    "sentAt" DATETIME,
    "lastError" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Business" (
    "fiscalProfileId" TEXT,
    "commercialAcceptedAt" DATETIME,
    "commercialTermsVersion" TEXT,
    "billingWelcomeLimit" INTEGER,
    "billingWelcomeUsed" INTEGER NOT NULL DEFAULT 0,
    "financiallyRestricted" BOOLEAN NOT NULL DEFAULT false,
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT,
    "logoUrl" TEXT,
    "phone" TEXT NOT NULL DEFAULT '',
    "publicEmail" TEXT NOT NULL DEFAULT '',
    "website" TEXT NOT NULL DEFAULT '',
    "facebook" TEXT NOT NULL DEFAULT '',
    "instagram" TEXT NOT NULL DEFAULT '',
    "tiktok" TEXT NOT NULL DEFAULT '',
    "otherLink" TEXT NOT NULL DEFAULT '',
    "categoryId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "isTestData" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reviewedAt" DATETIME,
    "rejectionReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Business_fiscalProfileId_fkey" FOREIGN KEY ("fiscalProfileId") REFERENCES "FiscalProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Business_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Business_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Business_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Business" ("categoryId", "createdAt", "createdById", "description", "facebook", "id", "imageUrl", "instagram", "isTestData", "logoUrl", "name", "otherLink", "phone", "publicEmail", "published", "rejectionReason", "reviewedAt", "reviewedById", "slug", "status", "tiktok", "updatedAt", "website") SELECT "categoryId", "createdAt", "createdById", "description", "facebook", "id", "imageUrl", "instagram", "isTestData", "logoUrl", "name", "otherLink", "phone", "publicEmail", "published", "rejectionReason", "reviewedAt", "reviewedById", "slug", "status", "tiktok", "updatedAt", "website" FROM "Business";
DROP TABLE "Business";
ALTER TABLE "new_Business" RENAME TO "Business";
CREATE UNIQUE INDEX "Business_slug_key" ON "Business"("slug");
CREATE INDEX "Business_status_published_categoryId_idx" ON "Business"("status", "published", "categoryId");
CREATE INDEX "Business_createdById_idx" ON "Business"("createdById");
CREATE TABLE "new_BusinessLocation" (
    "fiscalProfileId" TEXT,
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "localityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "street" TEXT NOT NULL DEFAULT '',
    "streetNumber" TEXT NOT NULL DEFAULT '',
    "postalCode" TEXT NOT NULL DEFAULT '',
    "addressDetails" TEXT NOT NULL DEFAULT '',
    "latitude" REAL,
    "longitude" REAL,
    "directionsUrl" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT,
    "timeZone" TEXT NOT NULL DEFAULT 'Europe/Bucharest',
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "calendarVersion" INTEGER NOT NULL DEFAULT 0,
    "slotStepMinutes" INTEGER NOT NULL DEFAULT 15,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BusinessLocation_fiscalProfileId_fkey" FOREIGN KEY ("fiscalProfileId") REFERENCES "FiscalProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BusinessLocation_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "BusinessLocation_localityId_fkey" FOREIGN KEY ("localityId") REFERENCES "Locality" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_BusinessLocation" ("active", "address", "addressDetails", "businessId", "calendarVersion", "capacity", "createdAt", "directionsUrl", "id", "imageUrl", "latitude", "localityId", "longitude", "name", "postalCode", "slotStepMinutes", "street", "streetNumber", "timeZone", "updatedAt") SELECT "active", "address", "addressDetails", "businessId", "calendarVersion", "capacity", "createdAt", "directionsUrl", "id", "imageUrl", "latitude", "localityId", "longitude", "name", "postalCode", "slotStepMinutes", "street", "streetNumber", "timeZone", "updatedAt" FROM "BusinessLocation";
DROP TABLE "BusinessLocation";
ALTER TABLE "new_BusinessLocation" RENAME TO "BusinessLocation";
CREATE INDEX "BusinessLocation_localityId_active_idx" ON "BusinessLocation"("localityId", "active");
CREATE INDEX "BusinessLocation_businessId_idx" ON "BusinessLocation"("businessId");
CREATE TABLE "new_Invoice" (
    "fiscalProfileId" TEXT,
    "periodKey" TEXT,
    "documentKind" TEXT NOT NULL DEFAULT 'PROFORMA',
    "subtotalBani" INTEGER NOT NULL DEFAULT 0,
    "vatBani" INTEGER NOT NULL DEFAULT 0,
    "vatRateBps" INTEGER,
    "issuedAt" DATETIME,
    "dueAt" DATETIME,
    "fiscalSnapshot" JSONB,
    "documentPath" TEXT,
    "documentSha256" TEXT,
    "id" TEXT NOT NULL PRIMARY KEY,
    "businessId" TEXT NOT NULL,
    "customerId" TEXT,
    "reference" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "currency" TEXT NOT NULL DEFAULT 'RON',
    "totalBani" INTEGER NOT NULL DEFAULT 0,
    "isTestData" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Invoice_fiscalProfileId_fkey" FOREIGN KEY ("fiscalProfileId") REFERENCES "FiscalProfile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Invoice_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Invoice_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Invoice" ("businessId", "createdAt", "currency", "customerId", "id", "isTestData", "reference", "status", "totalBani") SELECT "businessId", "createdAt", "currency", "customerId", "id", "isTestData", "reference", "status", "totalBani" FROM "Invoice";
DROP TABLE "Invoice";
ALTER TABLE "new_Invoice" RENAME TO "Invoice";
CREATE UNIQUE INDEX "Invoice_reference_key" ON "Invoice"("reference");
CREATE INDEX "Invoice_businessId_createdAt_idx" ON "Invoice"("businessId", "createdAt");
CREATE UNIQUE INDEX "Invoice_businessId_fiscalProfileId_periodKey_key" ON "Invoice"("businessId", "fiscalProfileId", "periodKey");
CREATE TABLE "new_InvoiceLine" (
    "billingEntryId" TEXT,
    "id" TEXT NOT NULL PRIMARY KEY,
    "invoiceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unitPriceBani" INTEGER NOT NULL,
    "totalBani" INTEGER NOT NULL,
    CONSTRAINT "InvoiceLine_billingEntryId_fkey" FOREIGN KEY ("billingEntryId") REFERENCES "BillingEntry" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "InvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_InvoiceLine" ("description", "id", "invoiceId", "quantity", "totalBani", "unitPriceBani") SELECT "description", "id", "invoiceId", "quantity", "totalBani", "unitPriceBani" FROM "InvoiceLine";
DROP TABLE "InvoiceLine";
ALTER TABLE "new_InvoiceLine" RENAME TO "InvoiceLine";
CREATE UNIQUE INDEX "InvoiceLine_billingEntryId_key" ON "InvoiceLine"("billingEntryId");
CREATE INDEX "InvoiceLine_invoiceId_idx" ON "InvoiceLine"("invoiceId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "FiscalProfile_ownerId_idx" ON "FiscalProfile"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "FiscalProfile_ownerId_cui_key" ON "FiscalProfile"("ownerId", "cui");

-- CreateIndex
CREATE UNIQUE INDEX "BillingRate_effectiveAt_key" ON "BillingRate"("effectiveAt");

-- CreateIndex
CREATE UNIQUE INDEX "BillingEntry_bookingId_key" ON "BillingEntry"("bookingId");

-- CreateIndex
CREATE INDEX "BillingEntry_businessId_periodKey_state_idx" ON "BillingEntry"("businessId", "periodKey", "state");

-- CreateIndex
CREATE INDEX "BillingPromotion_businessId_effectiveAt_idx" ON "BillingPromotion"("businessId", "effectiveAt");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialPayment_idempotencyKey_key" ON "FinancialPayment"("idempotencyKey");

-- CreateIndex
CREATE INDEX "FinancialPayment_invoiceId_idx" ON "FinancialPayment"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "BillingJobRun_eventKey_key" ON "BillingJobRun"("eventKey");

-- CreateIndex
CREATE UNIQUE INDEX "TransactionalEmail_eventKey_key" ON "TransactionalEmail"("eventKey");

-- CreateIndex
CREATE INDEX "TransactionalEmail_status_nextAttemptAt_idx" ON "TransactionalEmail"("status", "nextAttemptAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_authId_key" ON "User"("authId");

CREATE TRIGGER location_capacity_insert BEFORE INSERT ON BusinessLocation
WHEN NEW.capacity < 1 OR NEW.capacity > 50 OR NEW.calendarVersion < 0
BEGIN SELECT RAISE(ABORT, 'invalid_location_capacity'); END;
CREATE TRIGGER location_capacity_update BEFORE UPDATE ON BusinessLocation
WHEN NEW.capacity < 1 OR NEW.capacity > 50 OR NEW.calendarVersion < 0
BEGIN SELECT RAISE(ABORT, 'invalid_location_capacity'); END;
CREATE TRIGGER service_values_insert BEFORE INSERT ON Service
WHEN NEW.durationMinutes < 5 OR NEW.durationMinutes > 720 OR NEW.priceBani < 0
  OR NEW.bufferBeforeMinutes < 0 OR NEW.bufferBeforeMinutes > 180
  OR NEW.bufferAfterMinutes < 0 OR NEW.bufferAfterMinutes > 180 OR NEW.currency <> 'RON'
BEGIN SELECT RAISE(ABORT, 'invalid_service_values'); END;
CREATE TRIGGER service_values_update BEFORE UPDATE ON Service
WHEN NEW.durationMinutes < 5 OR NEW.durationMinutes > 720 OR NEW.priceBani < 0
  OR NEW.bufferBeforeMinutes < 0 OR NEW.bufferBeforeMinutes > 180
  OR NEW.bufferAfterMinutes < 0 OR NEW.bufferAfterMinutes > 180 OR NEW.currency <> 'RON'
BEGIN SELECT RAISE(ABORT, 'invalid_service_values'); END;
CREATE TRIGGER role_value_insert BEFORE INSERT ON UserRole
WHEN NEW.role NOT IN ('CLIENT','PROVIDER','ADMIN')
BEGIN SELECT RAISE(ABORT, 'invalid_role'); END;
CREATE TRIGGER role_value_update BEFORE UPDATE ON UserRole
WHEN NEW.role NOT IN ('CLIENT','PROVIDER','ADMIN')
BEGIN SELECT RAISE(ABORT, 'invalid_role'); END;
CREATE TRIGGER schedule_values_insert BEFORE INSERT ON BusinessSchedule
WHEN NEW.dayOfWeek < 0 OR NEW.dayOfWeek > 6 OR NEW.opensMinute < 0 OR NEW.closesMinute > 1440
  OR (NEW.closed = 0 AND NEW.opensMinute >= NEW.closesMinute)
BEGIN SELECT RAISE(ABORT, 'invalid_schedule'); END;
CREATE TRIGGER schedule_values_update BEFORE UPDATE ON BusinessSchedule
WHEN NEW.dayOfWeek < 0 OR NEW.dayOfWeek > 6 OR NEW.opensMinute < 0 OR NEW.closesMinute > 1440
  OR (NEW.closed = 0 AND NEW.opensMinute >= NEW.closesMinute)
BEGIN SELECT RAISE(ABORT, 'invalid_schedule'); END;
CREATE TRIGGER break_values_insert BEFORE INSERT ON ScheduleBreak
WHEN NEW.startsMinute < 0 OR NEW.endsMinute > 1440 OR NEW.startsMinute >= NEW.endsMinute
  OR NOT EXISTS (SELECT 1 FROM BusinessSchedule s WHERE s.id = NEW.scheduleId AND s.closed = 0 AND NEW.startsMinute >= s.opensMinute AND NEW.endsMinute <= s.closesMinute)
BEGIN SELECT RAISE(ABORT, 'invalid_schedule_break'); END;
CREATE TRIGGER break_values_update BEFORE UPDATE ON ScheduleBreak
WHEN NEW.startsMinute < 0 OR NEW.endsMinute > 1440 OR NEW.startsMinute >= NEW.endsMinute
  OR NOT EXISTS (SELECT 1 FROM BusinessSchedule s WHERE s.id = NEW.scheduleId AND s.closed = 0 AND NEW.startsMinute >= s.opensMinute AND NEW.endsMinute <= s.closesMinute)
BEGIN SELECT RAISE(ABORT, 'invalid_schedule_break'); END;
CREATE TRIGGER block_values_insert BEFORE INSERT ON CalendarBlock
WHEN NEW.startsAt >= NEW.endsAt
BEGIN SELECT RAISE(ABORT, 'invalid_calendar_block'); END;
CREATE TRIGGER block_values_update BEFORE UPDATE ON CalendarBlock
WHEN NEW.startsAt >= NEW.endsAt
BEGIN SELECT RAISE(ABORT, 'invalid_calendar_block'); END;
CREATE TRIGGER booking_values_insert BEFORE INSERT ON Booking
WHEN NEW.startsAt >= NEW.endsAt OR NEW.occupiedStartsAt > NEW.startsAt OR NEW.occupiedEndsAt < NEW.endsAt
  OR NEW.durationMinutes < 5 OR NEW.priceBani < 0 OR NEW.bufferBeforeMinutes < 0 OR NEW.bufferAfterMinutes < 0
  OR NEW.status NOT IN ('CONFIRMED','CANCELLED_BY_CLIENT','CANCELLED_BY_PROVIDER','CANCELLED_BY_ADMIN','COMPLETED','NO_SHOW')
BEGIN SELECT RAISE(ABORT, 'invalid_booking'); END;
CREATE TRIGGER booking_values_update BEFORE UPDATE ON Booking
WHEN NEW.startsAt >= NEW.endsAt OR NEW.occupiedStartsAt > NEW.startsAt OR NEW.occupiedEndsAt < NEW.endsAt
  OR NEW.durationMinutes < 5 OR NEW.priceBani < 0 OR NEW.bufferBeforeMinutes < 0 OR NEW.bufferAfterMinutes < 0
  OR NEW.status NOT IN ('CONFIRMED','CANCELLED_BY_CLIENT','CANCELLED_BY_PROVIDER','CANCELLED_BY_ADMIN','COMPLETED','NO_SHOW')
BEGIN SELECT RAISE(ABORT, 'invalid_booking'); END;
CREATE TRIGGER review_values_insert BEFORE INSERT ON Review
WHEN NEW.rating < 1 OR NEW.rating > 5
  OR NOT EXISTS (SELECT 1 FROM Booking b JOIN BusinessLocation l ON l.id=b.locationId WHERE b.id=NEW.bookingId AND b.clientId=NEW.userId AND l.businessId=NEW.businessId AND b.status='COMPLETED')
BEGIN SELECT RAISE(ABORT, 'review_requires_own_completed_booking'); END;
CREATE TRIGGER review_values_update BEFORE UPDATE ON Review
WHEN NEW.rating < 1 OR NEW.rating > 5
  OR NOT EXISTS (SELECT 1 FROM Booking b JOIN BusinessLocation l ON l.id=b.locationId WHERE b.id=NEW.bookingId AND b.clientId=NEW.userId AND l.businessId=NEW.businessId AND b.status='COMPLETED')
BEGIN SELECT RAISE(ABORT, 'review_requires_own_completed_booking'); END;
CREATE TRIGGER invoice_values_insert BEFORE INSERT ON Invoice
WHEN NEW.totalBani < 0 OR NEW.currency <> 'RON' OR NEW.status NOT IN ('DRAFT','VOID','ISSUED','AWAITING_PAYMENT','PAID','OVERDUE','CORRECTED')
BEGIN SELECT RAISE(ABORT, 'invalid_invoice_draft'); END;
CREATE TRIGGER invoice_values_update BEFORE UPDATE ON Invoice
WHEN NEW.totalBani < 0 OR NEW.currency <> 'RON' OR NEW.status NOT IN ('DRAFT','VOID','ISSUED','AWAITING_PAYMENT','PAID','OVERDUE','CORRECTED')
BEGIN SELECT RAISE(ABORT, 'invalid_invoice_draft'); END;
CREATE TRIGGER invoice_line_values_insert BEFORE INSERT ON InvoiceLine
WHEN NEW.quantity < 1 OR NEW.unitPriceBani < 0 OR NEW.totalBani <> NEW.quantity * NEW.unitPriceBani
BEGIN SELECT RAISE(ABORT, 'invalid_invoice_line'); END;
CREATE TRIGGER invoice_line_values_update BEFORE UPDATE ON InvoiceLine
WHEN NEW.quantity < 1 OR NEW.unitPriceBani < 0 OR NEW.totalBani <> NEW.quantity * NEW.unitPriceBani
BEGIN SELECT RAISE(ABORT, 'invalid_invoice_line'); END;
CREATE TRIGGER location_step_insert BEFORE INSERT ON "BusinessLocation" WHEN NEW.slotStepMinutes < 5 OR NEW.slotStepMinutes > 120 BEGIN SELECT RAISE(ABORT, 'Invalid slot step'); END;
CREATE TRIGGER location_step_update BEFORE UPDATE ON "BusinessLocation" WHEN NEW.slotStepMinutes < 5 OR NEW.slotStepMinutes > 120 BEGIN SELECT RAISE(ABORT, 'Invalid slot step'); END;
CREATE TRIGGER booking_source_insert BEFORE INSERT ON "Booking" WHEN NEW.source NOT IN ('ONLINE','MANUAL') BEGIN SELECT RAISE(ABORT, 'Invalid booking source'); END;
CREATE TRIGGER booking_source_update BEFORE UPDATE ON "Booking" WHEN NEW.source NOT IN ('ONLINE','MANUAL') BEGIN SELECT RAISE(ABORT, 'Invalid booking source'); END;
CREATE TRIGGER business_state_insert BEFORE INSERT ON Business
WHEN NEW.status NOT IN ('DRAFT','PENDING','APPROVED','REJECTED','SUSPENDED') OR (NEW.published = 1 AND NEW.status <> 'APPROVED')
BEGIN SELECT RAISE(ABORT, 'invalid_business_publication'); END;
CREATE TRIGGER business_state_update BEFORE UPDATE ON Business
WHEN NEW.status NOT IN ('DRAFT','PENDING','APPROVED','REJECTED','SUSPENDED') OR (NEW.published = 1 AND NEW.status <> 'APPROVED')
BEGIN SELECT RAISE(ABORT, 'invalid_business_publication'); END;
CREATE TRIGGER notification_level_insert BEFORE INSERT ON Notification WHEN NEW.level NOT IN ('INFO','IMPORTANT','URGENT') BEGIN SELECT RAISE(ABORT,'invalid_notification_level'); END;
CREATE TRIGGER notification_level_update BEFORE UPDATE ON Notification WHEN NEW.level NOT IN ('INFO','IMPORTANT','URGENT') BEGIN SELECT RAISE(ABORT,'invalid_notification_level'); END;
CREATE TRIGGER location_coordinates_update BEFORE UPDATE ON BusinessLocation WHEN (NEW.latitude IS NOT NULL AND (NEW.latitude < -90 OR NEW.latitude > 90)) OR (NEW.longitude IS NOT NULL AND (NEW.longitude < -180 OR NEW.longitude > 180)) BEGIN SELECT RAISE(ABORT,'invalid_coordinates'); END;
CREATE TRIGGER billing_entry_immutable_update BEFORE UPDATE ON BillingEntry WHEN OLD.state<>'REVIEW' OR EXISTS(SELECT 1 FROM InvoiceLine WHERE billingEntryId=OLD.id) OR NEW.bookingId<>OLD.bookingId OR NEW.businessId<>OLD.businessId OR NEW.historyId<>OLD.historyId OR NEW.occurredAt<>OLD.occurredAt BEGIN SELECT RAISE(ABORT,'immutable_billing_entry'); END;
CREATE TRIGGER billing_entry_immutable_delete BEFORE DELETE ON BillingEntry BEGIN SELECT RAISE(ABORT,'immutable_billing_entry'); END;
CREATE TRIGGER billing_rate_immutable_update BEFORE UPDATE ON BillingRate BEGIN SELECT RAISE(ABORT,'immutable_billing_rate'); END;
CREATE TRIGGER billing_rate_immutable_delete BEFORE DELETE ON BillingRate BEGIN SELECT RAISE(ABORT,'immutable_billing_rate'); END;
CREATE TRIGGER payment_immutable_update BEFORE UPDATE ON FinancialPayment BEGIN SELECT RAISE(ABORT,'immutable_payment'); END;
CREATE TRIGGER payment_immutable_delete BEFORE DELETE ON FinancialPayment BEGIN SELECT RAISE(ABORT,'immutable_payment'); END;
CREATE TRIGGER issued_invoice_update BEFORE UPDATE ON Invoice WHEN OLD.documentKind='FISCAL' AND OLD.issuedAt IS NOT NULL AND (NEW.reference<>OLD.reference OR NEW.totalBani<>OLD.totalBani OR NEW.subtotalBani<>OLD.subtotalBani OR NEW.vatBani<>OLD.vatBani OR NEW.documentPath IS NOT OLD.documentPath OR NEW.fiscalSnapshot IS NOT OLD.fiscalSnapshot OR NEW.businessId<>OLD.businessId OR NEW.fiscalProfileId IS NOT OLD.fiscalProfileId OR NEW.periodKey IS NOT OLD.periodKey OR NEW.dueAt IS NOT OLD.dueAt OR NEW.issuedAt IS NOT OLD.issuedAt) BEGIN SELECT RAISE(ABORT,'immutable_invoice'); END;
CREATE TRIGGER issued_invoice_delete BEFORE DELETE ON Invoice WHEN OLD.documentKind='FISCAL' AND OLD.issuedAt IS NOT NULL BEGIN SELECT RAISE(ABORT,'immutable_invoice'); END;
CREATE TRIGGER issued_line_insert BEFORE INSERT ON InvoiceLine WHEN EXISTS(SELECT 1 FROM Invoice WHERE id=NEW.invoiceId AND documentKind='FISCAL' AND issuedAt IS NOT NULL) BEGIN SELECT RAISE(ABORT,'immutable_invoice_line'); END;
CREATE TRIGGER issued_line_update BEFORE UPDATE ON InvoiceLine WHEN EXISTS(SELECT 1 FROM Invoice WHERE id=OLD.invoiceId AND documentKind='FISCAL' AND issuedAt IS NOT NULL) BEGIN SELECT RAISE(ABORT,'immutable_invoice_line'); END;
CREATE TRIGGER issued_line_delete BEFORE DELETE ON InvoiceLine WHEN EXISTS(SELECT 1 FROM Invoice WHERE id=OLD.invoiceId AND documentKind='FISCAL' AND issuedAt IS NOT NULL) BEGIN SELECT RAISE(ABORT,'immutable_invoice_line'); END;
