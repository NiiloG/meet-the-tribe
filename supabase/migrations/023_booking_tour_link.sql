-- Link a booking back to the tour it was raised from.
-- Enquiries sent from a tour modal previously left no record of which tour the
-- visitor was looking at, so a booking could not be traced to its source.

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS tour_id uuid REFERENCES tours(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS bookings_tour_idx ON bookings (tour_id);
