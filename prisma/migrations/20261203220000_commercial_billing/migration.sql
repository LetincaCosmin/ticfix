BEGIN;
-- AlterEnum
ALTER TYPE "BusinessStatus" ADD VALUE 'DRAFT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "InvoiceStatus" ADD VALUE 'ISSUED';
ALTER TYPE "InvoiceStatus" ADD VALUE 'AWAITING_PAYMENT';
ALTER TYPE "InvoiceStatus" ADD VALUE 'PAID';
ALTER TYPE "InvoiceStatus" ADD VALUE 'OVERDUE';
ALTER TYPE "InvoiceStatus" ADD VALUE 'CORRECTED';

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "billingWelcomeLimit" INTEGER,
ADD COLUMN     "billingWelcomeUsed" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "commercialAcceptedAt" TIMESTAMPTZ(3),
ADD COLUMN     "commercialTermsVersion" TEXT,
ADD COLUMN     "financiallyRestricted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "fiscalProfileId" TEXT;

-- AlterTable
ALTER TABLE "BusinessLocation" ADD COLUMN     "fiscalProfileId" TEXT;

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "documentKind" TEXT NOT NULL DEFAULT 'PROFORMA',
ADD COLUMN     "documentPath" TEXT,
ADD COLUMN     "documentSha256" TEXT,
ADD COLUMN     "dueAt" TIMESTAMPTZ(3),
ADD COLUMN     "fiscalProfileId" TEXT,
ADD COLUMN     "fiscalSnapshot" JSONB,
ADD COLUMN     "issuedAt" TIMESTAMPTZ(3),
ADD COLUMN     "periodKey" TEXT,
ADD COLUMN     "subtotalBani" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "vatBani" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "vatRateBps" INTEGER;

-- AlterTable
ALTER TABLE "InvoiceLine" ADD COLUMN     "billingEntryId" TEXT;

-- CreateTable
CREATE TABLE "FiscalProfile" (
    "id" TEXT NOT NULL,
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
    "emailVerifiedAt" TIMESTAMPTZ(3),
    "anafVerifiedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "FiscalProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingRate" (
    "id" TEXT NOT NULL,
    "effectiveAt" TIMESTAMPTZ(3) NOT NULL,
    "priceBani" INTEGER NOT NULL,
    "welcomeCount" INTEGER NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingSettings" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "automaticPreparationEnabled" BOOLEAN NOT NULL DEFAULT false,
    "restrictionsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "fiscalConfigured" BOOLEAN NOT NULL DEFAULT false,
    "issuer" JSONB,
    "vatRateBps" INTEGER,
    "termsVersion" TEXT NOT NULL DEFAULT 'TICFIX-COMMERCIAL-1',
    "jobActorId" TEXT,
    "approvedAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BillingSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingEntry" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "fiscalProfileId" TEXT,
    "rateId" TEXT,
    "state" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "priceBani" INTEGER NOT NULL DEFAULT 0,
    "amountBani" INTEGER NOT NULL DEFAULT 0,
    "welcomeUsed" BOOLEAN NOT NULL DEFAULT false,
    "promotionId" TEXT,
    "historyId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingPromotion" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "used" INTEGER NOT NULL DEFAULT 0,
    "effectiveAt" TIMESTAMPTZ(3) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingPromotion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialPayment" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "amountBani" INTEGER NOT NULL,
    "receivedAt" TIMESTAMPTZ(3) NOT NULL,
    "evidence" TEXT NOT NULL,
    "confirmedById" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinancialPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingJobRun" (
    "id" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "result" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingJobRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransactionalEmail" (
    "id" TEXT NOT NULL,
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
    "nextAttemptAt" TIMESTAMPTZ(3),
    "sentAt" TIMESTAMPTZ(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransactionalEmail_pkey" PRIMARY KEY ("id")
);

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
CREATE UNIQUE INDEX "Invoice_businessId_fiscalProfileId_periodKey_key" ON "Invoice"("businessId", "fiscalProfileId", "periodKey");

-- CreateIndex
CREATE UNIQUE INDEX "InvoiceLine_billingEntryId_key" ON "InvoiceLine"("billingEntryId");

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_fiscalProfileId_fkey" FOREIGN KEY ("fiscalProfileId") REFERENCES "FiscalProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessLocation" ADD CONSTRAINT "BusinessLocation_fiscalProfileId_fkey" FOREIGN KEY ("fiscalProfileId") REFERENCES "FiscalProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_fiscalProfileId_fkey" FOREIGN KEY ("fiscalProfileId") REFERENCES "FiscalProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_billingEntryId_fkey" FOREIGN KEY ("billingEntryId") REFERENCES "BillingEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FiscalProfile" ADD CONSTRAINT "FiscalProfile_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingEntry" ADD CONSTRAINT "BillingEntry_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingEntry" ADD CONSTRAINT "BillingEntry_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingEntry" ADD CONSTRAINT "BillingEntry_fiscalProfileId_fkey" FOREIGN KEY ("fiscalProfileId") REFERENCES "FiscalProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingEntry" ADD CONSTRAINT "BillingEntry_rateId_fkey" FOREIGN KEY ("rateId") REFERENCES "BillingRate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingPromotion" ADD CONSTRAINT "BillingPromotion_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialPayment" ADD CONSTRAINT "FinancialPayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE public."FiscalProfile" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."FiscalProfile" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public."FiscalProfile" TO ticfix_app;
CREATE POLICY ticfix_server ON public."FiscalProfile" TO ticfix_app USING(true) WITH CHECK(true);
ALTER TABLE public."BillingRate" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BillingRate" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public."BillingRate" TO ticfix_app;
CREATE POLICY ticfix_server ON public."BillingRate" TO ticfix_app USING(true) WITH CHECK(true);
ALTER TABLE public."BillingSettings" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BillingSettings" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public."BillingSettings" TO ticfix_app;
CREATE POLICY ticfix_server ON public."BillingSettings" TO ticfix_app USING(true) WITH CHECK(true);
ALTER TABLE public."BillingEntry" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BillingEntry" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public."BillingEntry" TO ticfix_app;
CREATE POLICY ticfix_server ON public."BillingEntry" TO ticfix_app USING(true) WITH CHECK(true);
ALTER TABLE public."BillingPromotion" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BillingPromotion" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public."BillingPromotion" TO ticfix_app;
CREATE POLICY ticfix_server ON public."BillingPromotion" TO ticfix_app USING(true) WITH CHECK(true);
ALTER TABLE public."FinancialPayment" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."FinancialPayment" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public."FinancialPayment" TO ticfix_app;
CREATE POLICY ticfix_server ON public."FinancialPayment" TO ticfix_app USING(true) WITH CHECK(true);
ALTER TABLE public."BillingJobRun" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BillingJobRun" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public."BillingJobRun" TO ticfix_app;
CREATE POLICY ticfix_server ON public."BillingJobRun" TO ticfix_app USING(true) WITH CHECK(true);
ALTER TABLE public."TransactionalEmail" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."TransactionalEmail" FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public."TransactionalEmail" TO ticfix_app;
CREATE POLICY ticfix_server ON public."TransactionalEmail" TO ticfix_app USING(true) WITH CHECK(true);

GRANT INSERT,UPDATE ON public."Invoice",public."InvoiceLine" TO ticfix_app;
REVOKE UPDATE,DELETE ON public."FinancialPayment",public."BillingRate" FROM ticfix_app;
ALTER TABLE public."BillingRate" ADD CONSTRAINT billing_rate_values CHECK ("priceBani">=0 AND "welcomeCount">=0);
ALTER TABLE public."Business" ADD CONSTRAINT business_welcome CHECK ("billingWelcomeUsed">=0 AND ("billingWelcomeLimit" IS NULL OR "billingWelcomeUsed"<="billingWelcomeLimit"));
ALTER TABLE public."BillingEntry" ADD CONSTRAINT entry_values CHECK ("amountBani">=0 AND "priceBani">=0 AND state IN ('CHARGED','WELCOME','PROMOTION','NON_BILLABLE','REVIEW'));
ALTER TABLE public."BillingPromotion" ADD CONSTRAINT promotion_values CHECK (quantity>0 AND used>=0 AND used<=quantity AND ("expiresAt" IS NULL OR "expiresAt">"effectiveAt"));
ALTER TABLE public."FinancialPayment" ADD CONSTRAINT payment_positive CHECK ("amountBani">0);
ALTER TABLE public."Invoice" ADD CONSTRAINT invoice_finance_totals CHECK ("subtotalBani">=0 AND "vatBani">=0 AND ("periodKey" IS NULL OR "totalBani"="subtotalBani"+"vatBani"));
INSERT INTO public."BillingRate"(id,"effectiveAt","priceBani","welcomeCount","createdAt") VALUES('ticfix-commercial-initial',now(),50,10,now());
INSERT INTO public."BillingSettings"(id,"updatedAt") VALUES('main',now());
CREATE FUNCTION ticfix_private.immutable_billing() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF TG_TABLE_NAME IN ('BillingRate','FinancialPayment') OR TG_OP='DELETE' THEN RAISE EXCEPTION 'immutable_financial_record'; END IF;
 IF OLD.state<>'REVIEW' OR EXISTS(SELECT 1 FROM public."InvoiceLine" l WHERE l."billingEntryId"=OLD.id)
 OR NEW."bookingId"<>OLD."bookingId" OR NEW."businessId"<>OLD."businessId" OR NEW."historyId"<>OLD."historyId" OR NEW."occurredAt"<>OLD."occurredAt"
 THEN RAISE EXCEPTION 'immutable_billing_entry'; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION ticfix_private.immutable_billing() FROM PUBLIC;
CREATE TRIGGER billing_entry_immutable BEFORE UPDATE OR DELETE ON public."BillingEntry" FOR EACH ROW EXECUTE FUNCTION ticfix_private.immutable_billing();
CREATE TRIGGER billing_rate_immutable BEFORE UPDATE OR DELETE ON public."BillingRate" FOR EACH ROW EXECUTE FUNCTION ticfix_private.immutable_billing();
CREATE TRIGGER financial_payment_immutable BEFORE UPDATE OR DELETE ON public."FinancialPayment" FOR EACH ROW EXECUTE FUNCTION ticfix_private.immutable_billing();
CREATE FUNCTION ticfix_private.protect_fiscal_invoice() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF OLD."documentKind"='FISCAL' AND OLD."issuedAt" IS NOT NULL AND (TG_OP='DELETE' OR to_jsonb(NEW)-'status' IS DISTINCT FROM to_jsonb(OLD)-'status') THEN RAISE EXCEPTION 'issued_invoice_is_immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION ticfix_private.protect_fiscal_invoice() FROM PUBLIC;
CREATE TRIGGER fiscal_invoice_immutable BEFORE UPDATE OR DELETE ON public."Invoice" FOR EACH ROW EXECUTE FUNCTION ticfix_private.protect_fiscal_invoice();
CREATE FUNCTION ticfix_private.read_financial(path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public."Invoice" i JOIN public."User" u ON u."authId"=auth.uid()
 WHERE i."documentPath"=path AND (EXISTS(SELECT 1 FROM public."UserRole" r WHERE r."userId"=u.id AND r.role='ADMIN') OR EXISTS(SELECT 1 FROM public."FiscalProfile" f WHERE f.id=i."fiscalProfileId" AND f."ownerId"=u.id))) $$;
CREATE FUNCTION ticfix_private.write_financial(path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT path ~ '^invoices/[A-Za-z0-9-]+/[a-f0-9-]+[.]pdf$' AND EXISTS(SELECT 1 FROM public."User" u JOIN public."UserRole" r ON r."userId"=u.id WHERE u."authId"=auth.uid() AND r.role='ADMIN') AND EXISTS(SELECT 1 FROM public."Invoice" i WHERE i.id=split_part(path,'/',2) AND i.status='DRAFT') $$;
REVOKE ALL ON FUNCTION ticfix_private.read_financial(text),ticfix_private.write_financial(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ticfix_private.read_financial(text),ticfix_private.write_financial(text) TO authenticated;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('ticfix-financial','ticfix-financial',false,5000000,ARRAY['application/pdf']);
CREATE POLICY ticfix_financial_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='ticfix-financial' AND ticfix_private.read_financial(name));
CREATE POLICY ticfix_financial_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='ticfix-financial' AND ticfix_private.write_financial(name));

CREATE FUNCTION ticfix_private.protect_fiscal_line() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ DECLARE parent text; BEGIN
 parent:=CASE WHEN TG_OP='DELETE' THEN OLD."invoiceId" ELSE NEW."invoiceId" END;
 IF EXISTS(SELECT 1 FROM public."Invoice" i WHERE i.id=parent AND i."documentKind"='FISCAL' AND i."issuedAt" IS NOT NULL) THEN RAISE EXCEPTION 'issued_invoice_lines_are_immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF NEW."billingEntryId" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public."BillingEntry" e JOIN public."Invoice" i ON i.id=NEW."invoiceId" WHERE e.id=NEW."billingEntryId" AND e."businessId"=i."businessId" AND e."fiscalProfileId"=i."fiscalProfileId" AND e."periodKey"=i."periodKey" AND e.state='CHARGED' AND NEW.quantity=1 AND NEW."totalBani"=e."amountBani") THEN RAISE EXCEPTION 'invoice_entry_mismatch'; END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION ticfix_private.protect_fiscal_line() FROM PUBLIC;
CREATE TRIGGER fiscal_line_immutable BEFORE INSERT OR UPDATE OR DELETE ON public."InvoiceLine" FOR EACH ROW EXECUTE FUNCTION ticfix_private.protect_fiscal_line();

COMMIT;
