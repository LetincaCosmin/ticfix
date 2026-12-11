ALTER TABLE "BusinessLocation" ADD COLUMN "slotStepMinutes" INTEGER NOT NULL DEFAULT 15;
ALTER TABLE "Booking" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'ONLINE';
ALTER TABLE "Booking" ADD COLUMN "internalNotes" TEXT NOT NULL DEFAULT '';
CREATE TRIGGER location_step_insert BEFORE INSERT ON "BusinessLocation" WHEN NEW.slotStepMinutes < 5 OR NEW.slotStepMinutes > 120 BEGIN SELECT RAISE(ABORT, 'Invalid slot step'); END;
CREATE TRIGGER location_step_update BEFORE UPDATE ON "BusinessLocation" WHEN NEW.slotStepMinutes < 5 OR NEW.slotStepMinutes > 120 BEGIN SELECT RAISE(ABORT, 'Invalid slot step'); END;
CREATE TRIGGER booking_source_insert BEFORE INSERT ON "Booking" WHEN NEW.source NOT IN ('ONLINE','MANUAL') BEGIN SELECT RAISE(ABORT, 'Invalid booking source'); END;
CREATE TRIGGER booking_source_update BEFORE UPDATE ON "Booking" WHEN NEW.source NOT IN ('ONLINE','MANUAL') BEGIN SELECT RAISE(ABORT, 'Invalid booking source'); END;
