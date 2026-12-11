-- SQLite has no PostgreSQL range exclusion constraints. These triggers protect
-- structural invariants; scheduling/capacity enforcement is module 4.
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

CREATE TRIGGER business_state_insert BEFORE INSERT ON Business
WHEN NEW.status NOT IN ('PENDING','APPROVED','REJECTED') OR (NEW.published = 1 AND NEW.status <> 'APPROVED')
BEGIN SELECT RAISE(ABORT, 'invalid_business_publication'); END;
CREATE TRIGGER business_state_update BEFORE UPDATE ON Business
WHEN NEW.status NOT IN ('PENDING','APPROVED','REJECTED') OR (NEW.published = 1 AND NEW.status <> 'APPROVED')
BEGIN SELECT RAISE(ABORT, 'invalid_business_publication'); END;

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
WHEN NEW.totalBani < 0 OR NEW.currency <> 'RON' OR NEW.status NOT IN ('DRAFT','VOID')
BEGIN SELECT RAISE(ABORT, 'invalid_invoice_draft'); END;
CREATE TRIGGER invoice_values_update BEFORE UPDATE ON Invoice
WHEN NEW.totalBani < 0 OR NEW.currency <> 'RON' OR NEW.status NOT IN ('DRAFT','VOID')
BEGIN SELECT RAISE(ABORT, 'invalid_invoice_draft'); END;
CREATE TRIGGER invoice_line_values_insert BEFORE INSERT ON InvoiceLine
WHEN NEW.quantity < 1 OR NEW.unitPriceBani < 0 OR NEW.totalBani <> NEW.quantity * NEW.unitPriceBani
BEGIN SELECT RAISE(ABORT, 'invalid_invoice_line'); END;
CREATE TRIGGER invoice_line_values_update BEFORE UPDATE ON InvoiceLine
WHEN NEW.quantity < 1 OR NEW.unitPriceBani < 0 OR NEW.totalBani <> NEW.quantity * NEW.unitPriceBani
BEGIN SELECT RAISE(ABORT, 'invalid_invoice_line'); END;
