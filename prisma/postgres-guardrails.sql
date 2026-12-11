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
