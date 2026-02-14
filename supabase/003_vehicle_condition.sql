-- Migration: Add vehicle_condition column to wishes table
-- This allows filtering wishes by new or used vehicle preference

ALTER TABLE wishes ADD COLUMN vehicle_condition VARCHAR(10)
  CHECK (vehicle_condition IN ('new', 'used'))
  DEFAULT NULL;

-- Add index for filtering
CREATE INDEX IF NOT EXISTS idx_wishes_vehicle_condition ON wishes(vehicle_condition);

COMMENT ON COLUMN wishes.vehicle_condition IS 'Whether the customer wants a new or used vehicle (null = no preference)';
