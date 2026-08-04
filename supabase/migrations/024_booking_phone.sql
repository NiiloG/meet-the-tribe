-- Phone / WhatsApp number for the person making the booking.
-- Without it, a request that never gets sent through WhatsApp leaves the guide
-- with an email address only and no way to call back.

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS guest_phone text;
