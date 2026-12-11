BEGIN;
-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CLIENT', 'PROVIDER', 'ADMIN');

-- CreateEnum
CREATE TYPE "BusinessStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "MembershipRole" AS ENUM ('OWNER', 'MANAGER');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'CANCELLED_BY_CLIENT', 'CANCELLED_BY_PROVIDER', 'CANCELLED_BY_ADMIN', 'COMPLETED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "BookingAction" AS ENUM ('CREATED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'VOID');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "authId" UUID,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "preferredTheme" TEXT NOT NULL DEFAULT 'dark',
    "firstName" TEXT NOT NULL DEFAULT '',
    "lastName" TEXT NOT NULL DEFAULT '',
    "localityId" TEXT,
    "avatarUrl" TEXT,
    "notifyBookings" BOOLEAN NOT NULL DEFAULT true,
    "notifyBusiness" BOOLEAN NOT NULL DEFAULT true,
    "notifyAdmin" BOOLEAN NOT NULL DEFAULT true,
    "isTestIdentity" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LocalSession" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LocalSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserRole" (
    "userId" TEXT NOT NULL,
    "role" "Role" NOT NULL,

    CONSTRAINT "UserRole_pkey" PRIMARY KEY ("userId","role")
);

-- CreateTable
CREATE TABLE "Locality" (
    "id" TEXT NOT NULL,
    "sirutaCode" TEXT,
    "name" TEXT NOT NULL,
    "county" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'RO',

    CONSTRAINT "Locality_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Business" (
    "id" TEXT NOT NULL,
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
    "status" "BusinessStatus" NOT NULL DEFAULT 'PENDING',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "isTestData" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMPTZ(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessPhoto" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BusinessPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessMember" (
    "businessId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "MembershipRole" NOT NULL DEFAULT 'OWNER',

    CONSTRAINT "BusinessMember_pkey" PRIMARY KEY ("businessId","userId")
);

-- CreateTable
CREATE TABLE "BusinessLocation" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "localityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "street" TEXT NOT NULL DEFAULT '',
    "streetNumber" TEXT NOT NULL DEFAULT '',
    "postalCode" TEXT NOT NULL DEFAULT '',
    "addressDetails" TEXT NOT NULL DEFAULT '',
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "directionsUrl" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT,
    "timeZone" TEXT NOT NULL DEFAULT 'Europe/Bucharest',
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "calendarVersion" INTEGER NOT NULL DEFAULT 0,
    "slotStepMinutes" INTEGER NOT NULL DEFAULT 15,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BusinessLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Service" (
    "id" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "durationMinutes" INTEGER NOT NULL,
    "bufferBeforeMinutes" INTEGER NOT NULL DEFAULT 0,
    "bufferAfterMinutes" INTEGER NOT NULL DEFAULT 0,
    "priceBani" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'RON',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessSchedule" (
    "id" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "opensMinute" INTEGER NOT NULL,
    "closesMinute" INTEGER NOT NULL,
    "closed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "BusinessSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleBreak" (
    "id" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "startsMinute" INTEGER NOT NULL,
    "endsMinute" INTEGER NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'Pauză',

    CONSTRAINT "ScheduleBreak_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalendarBlock" (
    "id" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CalendarBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "clientId" TEXT,
    "createdById" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "clientPhone" TEXT,
    "source" TEXT NOT NULL DEFAULT 'ONLINE',
    "internalNotes" TEXT NOT NULL DEFAULT '',
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "occupiedStartsAt" TIMESTAMPTZ(3) NOT NULL,
    "occupiedEndsAt" TIMESTAMPTZ(3) NOT NULL,
    "serviceNameSnapshot" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "bufferBeforeMinutes" INTEGER NOT NULL DEFAULT 0,
    "bufferAfterMinutes" INTEGER NOT NULL DEFAULT 0,
    "priceBani" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'RON',
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "idempotencyKey" TEXT,
    "isTestData" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingStatusHistory" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "fromStatus" "BookingStatus",
    "toStatus" "BookingStatus" NOT NULL,
    "action" "BookingAction" NOT NULL,
    "reason" TEXT,
    "previousStartsAt" TIMESTAMPTZ(3),
    "previousEndsAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favorite" (
    "userId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favorite_pkey" PRIMARY KEY ("userId","businessId")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),
    "source" TEXT NOT NULL DEFAULT 'TicFix',
    "level" TEXT NOT NULL DEFAULT 'INFO',
    "relatedType" TEXT,
    "relatedId" TEXT,
    "eventKey" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "businessId" TEXT,
    "scope" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "removedAt" TIMESTAMPTZ(3),

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "customerId" TEXT,
    "reference" TEXT NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "currency" TEXT NOT NULL DEFAULT 'RON',
    "totalBani" INTEGER NOT NULL DEFAULT 0,
    "isTestData" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvoiceLine" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unitPriceBani" INTEGER NOT NULL,
    "totalBani" INTEGER NOT NULL,

    CONSTRAINT "InvoiceLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthRegistrationIntent" (
    "authId" UUID NOT NULL,
    "usage" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthRegistrationIntent_pkey" PRIMARY KEY ("authId")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_authId_key" ON "User"("authId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "LocalSession_tokenHash_key" ON "LocalSession"("tokenHash");

-- CreateIndex
CREATE INDEX "LocalSession_userId_idx" ON "LocalSession"("userId");

-- CreateIndex
CREATE INDEX "LocalSession_expiresAt_idx" ON "LocalSession"("expiresAt");

-- CreateIndex
CREATE INDEX "UserRole_role_idx" ON "UserRole"("role");

-- CreateIndex
CREATE UNIQUE INDEX "Locality_sirutaCode_key" ON "Locality"("sirutaCode");

-- CreateIndex
CREATE INDEX "Locality_name_county_idx" ON "Locality"("name", "county");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Business_slug_key" ON "Business"("slug");

-- CreateIndex
CREATE INDEX "Business_status_published_categoryId_idx" ON "Business"("status", "published", "categoryId");

-- CreateIndex
CREATE INDEX "Business_createdById_idx" ON "Business"("createdById");

-- CreateIndex
CREATE INDEX "BusinessPhoto_businessId_idx" ON "BusinessPhoto"("businessId");

-- CreateIndex
CREATE INDEX "BusinessMember_userId_idx" ON "BusinessMember"("userId");

-- CreateIndex
CREATE INDEX "BusinessLocation_localityId_active_idx" ON "BusinessLocation"("localityId", "active");

-- CreateIndex
CREATE INDEX "BusinessLocation_businessId_idx" ON "BusinessLocation"("businessId");

-- CreateIndex
CREATE INDEX "Service_locationId_active_priceBani_idx" ON "Service"("locationId", "active", "priceBani");

-- CreateIndex
CREATE INDEX "Service_categoryId_idx" ON "Service"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "Service_id_locationId_key" ON "Service"("id", "locationId");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessSchedule_locationId_dayOfWeek_key" ON "BusinessSchedule"("locationId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "ScheduleBreak_scheduleId_startsMinute_idx" ON "ScheduleBreak"("scheduleId", "startsMinute");

-- CreateIndex
CREATE INDEX "CalendarBlock_locationId_startsAt_endsAt_idx" ON "CalendarBlock"("locationId", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "Booking_locationId_status_occupiedStartsAt_occupiedEndsAt_idx" ON "Booking"("locationId", "status", "occupiedStartsAt", "occupiedEndsAt");

-- CreateIndex
CREATE INDEX "Booking_clientId_startsAt_idx" ON "Booking"("clientId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_createdById_idempotencyKey_key" ON "Booking"("createdById", "idempotencyKey");

-- CreateIndex
CREATE INDEX "BookingStatusHistory_bookingId_createdAt_idx" ON "BookingStatusHistory"("bookingId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Review_bookingId_key" ON "Review"("bookingId");

-- CreateIndex
CREATE INDEX "Review_businessId_published_idx" ON "Review"("businessId", "published");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId", "readAt", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_eventKey_key" ON "Notification"("userId", "eventKey");

-- CreateIndex
CREATE INDEX "MediaAsset_ownerId_scope_idx" ON "MediaAsset"("ownerId", "scope");

-- CreateIndex
CREATE INDEX "MediaAsset_businessId_idx" ON "MediaAsset"("businessId");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_reference_key" ON "Invoice"("reference");

-- CreateIndex
CREATE INDEX "Invoice_businessId_createdAt_idx" ON "Invoice"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "InvoiceLine_invoiceId_idx" ON "InvoiceLine"("invoiceId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

-- AddForeignKey
ALTER TABLE "LocalSession" ADD CONSTRAINT "LocalSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessPhoto" ADD CONSTRAINT "BusinessPhoto_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessMember" ADD CONSTRAINT "BusinessMember_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessMember" ADD CONSTRAINT "BusinessMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessLocation" ADD CONSTRAINT "BusinessLocation_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessLocation" ADD CONSTRAINT "BusinessLocation_localityId_fkey" FOREIGN KEY ("localityId") REFERENCES "Locality"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "BusinessLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessSchedule" ADD CONSTRAINT "BusinessSchedule_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "BusinessLocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduleBreak" ADD CONSTRAINT "ScheduleBreak_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "BusinessSchedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarBlock" ADD CONSTRAINT "CalendarBlock_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "BusinessLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarBlock" ADD CONSTRAINT "CalendarBlock_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "BusinessLocation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_serviceId_locationId_fkey" FOREIGN KEY ("serviceId", "locationId") REFERENCES "Service"("id", "locationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingStatusHistory" ADD CONSTRAINT "BookingStatusHistory_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingStatusHistory" ADD CONSTRAINT "BookingStatusHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- All instant columns use TIMESTAMPTZ(3); monetary values remain integer bani.
ALTER TABLE public."User" ADD CONSTRAINT "User_authId_fkey" FOREIGN KEY ("authId") REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."User" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."LocalSession" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."LocalSession" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."UserRole" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."UserRole" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Locality" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Locality" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Category" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Category" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Business" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Business" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."BusinessPhoto" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BusinessPhoto" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."BusinessMember" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BusinessMember" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."BusinessLocation" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BusinessLocation" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Service" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Service" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."BusinessSchedule" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BusinessSchedule" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."ScheduleBreak" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."ScheduleBreak" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."CalendarBlock" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."CalendarBlock" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Booking" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Booking" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."BookingStatusHistory" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."BookingStatusHistory" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Favorite" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Favorite" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Review" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Review" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Notification" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Notification" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."MediaAsset" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."MediaAsset" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."Invoice" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."Invoice" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."InvoiceLine" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."InvoiceLine" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."AuditLog" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."AuditLog" FROM PUBLIC, anon, authenticated;
ALTER TABLE public."AuthRegistrationIntent" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."AuthRegistrationIntent" FROM PUBLIC, anon, authenticated;

-- Prisma owns authorization on server; Data API has no application table grants.
-- No PUBLIC schema-wide grants or mutable user metadata role assignment.
CREATE SCHEMA IF NOT EXISTS ticfix_private;
REVOKE ALL ON SCHEMA ticfix_private FROM PUBLIC;
GRANT USAGE ON SCHEMA ticfix_private TO anon, authenticated;
CREATE FUNCTION ticfix_private.can_store(path text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT auth.uid() IS NOT NULL
 AND split_part(path,'/',1)=auth.uid()::text
 AND path ~ '^[a-f0-9-]+/(AVATAR|LOGO|COVER|GALLERY)/[A-Za-z0-9_-]+/[a-f0-9-]+[.]webp$'
 AND ((split_part(path,'/',2)='AVATAR' AND split_part(path,'/',3)='self') OR
 (split_part(path,'/',2) IN ('LOGO','COVER','GALLERY') AND EXISTS(
 SELECT 1 FROM public."BusinessMember" m JOIN public."User" u ON u.id=m."userId"
 JOIN public."UserRole" r ON r."userId"=u.id AND r.role='PROVIDER'
 WHERE u."authId"=auth.uid() AND m."businessId"=split_part(path,'/',3))))
$$;
CREATE FUNCTION ticfix_private.media_referenced(path text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS(SELECT 1 FROM public."MediaAsset" a WHERE a.filename=path AND
 (EXISTS(SELECT 1 FROM public."User" u WHERE u."avatarUrl"='/api/media/'||a.id)
 OR EXISTS(SELECT 1 FROM public."Business" b WHERE b."imageUrl"='/api/media/'||a.id OR b."logoUrl"='/api/media/'||a.id)
 OR EXISTS(SELECT 1 FROM public."BusinessPhoto" p WHERE p.url='/api/media/'||a.id)))
$$;
CREATE FUNCTION ticfix_private.can_read_media(path text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT (auth.uid() IS NOT NULL AND split_part(path,'/',1)=auth.uid()::text) OR EXISTS(
 SELECT 1 FROM public."MediaAsset" a JOIN public."Business" b ON b.id=a."businessId"
 WHERE a.filename=path AND a."removedAt" IS NULL AND b.status='APPROVED' AND b.published AND NOT b."isTestData"
 AND (b."imageUrl"='/api/media/'||a.id OR b."logoUrl"='/api/media/'||a.id OR EXISTS(SELECT 1 FROM public."BusinessPhoto" p WHERE p."businessId"=b.id AND p.url='/api/media/'||a.id)))
 OR EXISTS(SELECT 1 FROM public."MediaAsset" a JOIN public."User" u ON u."authId"=auth.uid()
 WHERE a.filename=path AND (EXISTS(SELECT 1 FROM public."UserRole" r WHERE r."userId"=u.id AND r.role='ADMIN')
 OR EXISTS(SELECT 1 FROM public."BusinessMember" m WHERE m."userId"=u.id AND m."businessId"=a."businessId")))
$$;
REVOKE ALL ON FUNCTION ticfix_private.can_store(text),ticfix_private.media_referenced(text),ticfix_private.can_read_media(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ticfix_private.can_store(text),ticfix_private.media_referenced(text) TO authenticated;
GRANT EXECUTE ON FUNCTION ticfix_private.can_read_media(text) TO anon,authenticated;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('ticfix-media','ticfix-media',false,5000000,ARRAY['image/webp']);
CREATE POLICY ticfix_media_insert ON storage.objects FOR INSERT TO authenticated
 WITH CHECK(bucket_id='ticfix-media' AND ticfix_private.can_store(name));
CREATE POLICY ticfix_media_read ON storage.objects FOR SELECT TO anon,authenticated
 USING(bucket_id='ticfix-media' AND ticfix_private.can_read_media(name));
CREATE POLICY ticfix_media_delete ON storage.objects FOR DELETE TO authenticated
 USING(bucket_id='ticfix-media' AND split_part(name,'/',1)=auth.uid()::text AND NOT ticfix_private.media_referenced(name));
-- No UPDATE policy: existing files cannot be overwritten. Replace with new UUID.

ALTER TABLE public."BusinessLocation" ADD CONSTRAINT location_values CHECK (
 capacity BETWEEN 1 AND 50 AND "calendarVersion">=0 AND "slotStepMinutes" BETWEEN 5 AND 120
 AND (latitude IS NULL OR latitude BETWEEN -90 AND 90) AND (longitude IS NULL OR longitude BETWEEN -180 AND 180));
ALTER TABLE public."Service" ADD CONSTRAINT service_values CHECK (
 "durationMinutes" BETWEEN 5 AND 720 AND "priceBani">=0 AND currency='RON'
 AND "bufferBeforeMinutes" BETWEEN 0 AND 180 AND "bufferAfterMinutes" BETWEEN 0 AND 180);
ALTER TABLE public."Business" ADD CONSTRAINT business_publication CHECK (NOT published OR status='APPROVED');
ALTER TABLE public."BusinessSchedule" ADD CONSTRAINT schedule_values CHECK (
 "dayOfWeek" BETWEEN 0 AND 6 AND "opensMinute" BETWEEN 0 AND 1439 AND "closesMinute" BETWEEN 1 AND 1440 AND (closed OR "opensMinute"<"closesMinute"));
ALTER TABLE public."ScheduleBreak" ADD CONSTRAINT break_values CHECK ("startsMinute">=0 AND "endsMinute"<=1440 AND "startsMinute"<"endsMinute");
ALTER TABLE public."CalendarBlock" ADD CONSTRAINT block_values CHECK ("startsAt"<"endsAt");
ALTER TABLE public."Booking" ADD CONSTRAINT booking_values CHECK (
 "startsAt"<"endsAt" AND "occupiedStartsAt"<="startsAt" AND "occupiedEndsAt">="endsAt"
 AND "durationMinutes">=5 AND "priceBani">=0 AND "bufferBeforeMinutes">=0 AND "bufferAfterMinutes">=0 AND currency='RON' AND source IN ('ONLINE','MANUAL'));
ALTER TABLE public."Review" ADD CONSTRAINT review_rating CHECK (rating BETWEEN 1 AND 5);
ALTER TABLE public."Invoice" ADD CONSTRAINT invoice_values CHECK ("totalBani">=0 AND currency='RON');
ALTER TABLE public."InvoiceLine" ADD CONSTRAINT invoice_line_values CHECK (quantity>=1 AND "unitPriceBani">=0 AND "totalBani"::bigint=quantity::bigint*"unitPriceBani"::bigint);
ALTER TABLE public."Notification" ADD CONSTRAINT notification_level CHECK (level IN ('INFO','IMPORTANT','URGENT'));
ALTER TABLE public."AuthRegistrationIntent" ADD CONSTRAINT registration_usage CHECK (usage IN ('client','provider'));
ALTER TABLE public."MediaAsset" ADD CONSTRAINT media_values CHECK (scope IN ('AVATAR','LOGO','COVER','GALLERY') AND size BETWEEN 1 AND 5000000 AND "mimeType"='image/webp');
CREATE FUNCTION ticfix_private.validate_review() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."Booking" b JOIN public."BusinessLocation" l ON l.id=b."locationId"
 WHERE b.id=NEW."bookingId" AND b."clientId"=NEW."userId" AND l."businessId"=NEW."businessId" AND b.status='COMPLETED') THEN
 RAISE EXCEPTION 'review_requires_own_completed_booking' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER review_owner BEFORE INSERT OR UPDATE ON public."Review" FOR EACH ROW EXECUTE FUNCTION ticfix_private.validate_review();
CREATE FUNCTION ticfix_private.validate_break() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public."BusinessSchedule" s WHERE s.id=NEW."scheduleId" AND NOT s.closed AND NEW."startsMinute">=s."opensMinute" AND NEW."endsMinute"<=s."closesMinute") THEN
 RAISE EXCEPTION 'invalid_schedule_break' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER schedule_break_range BEFORE INSERT OR UPDATE ON public."ScheduleBreak" FOR EACH ROW EXECUTE FUNCTION ticfix_private.validate_break();
REVOKE ALL ON FUNCTION ticfix_private.validate_review(),ticfix_private.validate_break() FROM PUBLIC;

COMMIT;
