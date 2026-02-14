-- Supabase SQL Migration for Car Dealership Lead Wishlist System
-- Complete schema with RLS policies, indexes, and trigger functions

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES TABLE - extends auth.users
-- ============================================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'salesperson' CHECK (role IN ('salesperson', 'admin')),
  dealership_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_profiles_role ON profiles(role);

-- Profiles RLS Policies
CREATE POLICY "Users can read own profile" ON profiles
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins can read all profiles" ON profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- ============================================================================
-- 2. VEHICLES TABLE - inventory from Vauto
-- ============================================================================
CREATE TABLE vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vin TEXT UNIQUE,
  stock_number TEXT,
  year INT NOT NULL,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  trim TEXT,
  price INT,
  mileage INT,
  body TEXT,
  color TEXT,
  vehicle_class TEXT,
  recall_status TEXT,
  disposition TEXT,
  fb_status VARCHAR(20) NOT NULL DEFAULT 'none' CHECK (fb_status IN ('none', 'queued', 'posted', 'archived', 'failed')),
  fb_posted_at TIMESTAMPTZ,
  fb_queued_at TIMESTAMPTZ,
  fb_listing_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_vehicles_year_make_model ON vehicles(year, make, model);
CREATE INDEX idx_vehicles_vin ON vehicles(vin);
CREATE INDEX idx_vehicles_stock_number ON vehicles(stock_number);
CREATE INDEX idx_vehicles_price ON vehicles(price);
CREATE INDEX idx_vehicles_mileage ON vehicles(mileage);
CREATE INDEX idx_vehicles_color ON vehicles(color);
CREATE INDEX idx_vehicles_body ON vehicles(body);
CREATE INDEX idx_vehicles_fb_status ON vehicles(fb_status);
CREATE INDEX idx_vehicles_created_at ON vehicles(created_at);

-- Vehicles RLS Policies
CREATE POLICY "Authenticated users can read all vehicles" ON vehicles
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Service role can insert vehicles" ON vehicles
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service role can update vehicles" ON vehicles
  FOR UPDATE
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can delete vehicles" ON vehicles
  FOR DELETE
  USING (auth.role() = 'service_role');

-- ============================================================================
-- 3. WISHES TABLE - customer vehicle wants
-- ============================================================================
CREATE TABLE wishes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_email TEXT,
  make TEXT,
  model TEXT,
  year_min INT,
  year_max INT,
  mileage_max INT,
  budget_max INT,
  color_preference TEXT,
  body_type TEXT,
  notes TEXT,
  source VARCHAR(30) NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'desk_log')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'fulfilled')),
  fulfilled_vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  fulfilled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE wishes ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_wishes_user_id_status ON wishes(user_id, status);
CREATE INDEX idx_wishes_make_model ON wishes(make, model);
CREATE INDEX idx_wishes_year_min_max ON wishes(year_min, year_max);
CREATE INDEX idx_wishes_budget_max ON wishes(budget_max);
CREATE INDEX idx_wishes_status ON wishes(status);
CREATE INDEX idx_wishes_created_at ON wishes(created_at);
CREATE INDEX idx_wishes_fulfilled_vehicle_id ON wishes(fulfilled_vehicle_id);

-- Wishes RLS Policies
CREATE POLICY "Users can read own wishes" ON wishes
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can read all wishes" ON wishes
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Users can insert own wishes" ON wishes
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own wishes" ON wishes
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update all wishes" ON wishes
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Users can delete own wishes" ON wishes
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 4. WISH_MATCHES TABLE - scored matches between wishes and vehicles
-- ============================================================================
CREATE TABLE wish_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wish_id UUID NOT NULL REFERENCES wishes(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  match_score DECIMAL(5, 2) NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
  match_type VARCHAR(20) NOT NULL CHECK (match_type IN ('exact', 'close', 'partial')),
  scoring_breakdown JSONB,
  notified BOOLEAN NOT NULL DEFAULT FALSE,
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  dismissed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(wish_id, vehicle_id)
);

ALTER TABLE wish_matches ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_wish_matches_wish_id ON wish_matches(wish_id);
CREATE INDEX idx_wish_matches_vehicle_id ON wish_matches(vehicle_id);
CREATE INDEX idx_wish_matches_match_score ON wish_matches(match_score DESC);
CREATE INDEX idx_wish_matches_match_type ON wish_matches(match_type);
CREATE INDEX idx_wish_matches_notified ON wish_matches(notified);
CREATE INDEX idx_wish_matches_created_at ON wish_matches(created_at);

-- Wish Matches RLS Policies
CREATE POLICY "Users can read matches for their wishes" ON wish_matches
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM wishes
      WHERE wishes.id = wish_matches.wish_id AND wishes.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can read all matches" ON wish_matches
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Service role can insert matches" ON wish_matches
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service role can update matches" ON wish_matches
  FOR UPDATE
  USING (auth.role() = 'service_role');

-- ============================================================================
-- 5. DESK_LOG_IMPORTS TABLE - tracks CSV uploads
-- ============================================================================
CREATE TABLE desk_log_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  total_records INT NOT NULL DEFAULT 0,
  active_leads INT NOT NULL DEFAULT 0,
  wishes_created INT NOT NULL DEFAULT 0,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE desk_log_imports ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_desk_log_imports_user_id ON desk_log_imports(user_id);
CREATE INDEX idx_desk_log_imports_imported_at ON desk_log_imports(imported_at);

-- Desk Log Imports RLS Policies
CREATE POLICY "Authenticated users can read all imports" ON desk_log_imports
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Service role can insert imports" ON desk_log_imports
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service role can update imports" ON desk_log_imports
  FOR UPDATE
  USING (auth.role() = 'service_role');

-- ============================================================================
-- 6. DESK_LOG_RECORDS TABLE - individual rows from CSV
-- ============================================================================
CREATE TABLE desk_log_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id UUID NOT NULL REFERENCES desk_log_imports(id) ON DELETE CASCADE,
  autolead_id TEXT,
  full_name TEXT,
  vehicle_viewed TEXT,
  vehicle_year INT,
  vehicle_make TEXT,
  vehicle_model TEXT,
  lead_source TEXT,
  lead_status TEXT,
  trade_vehicle TEXT,
  end_visit_note TEXT,
  extracted_preferences JSONB,
  wish_id UUID REFERENCES wishes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE desk_log_records ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_desk_log_records_import_id ON desk_log_records(import_id);
CREATE INDEX idx_desk_log_records_autolead_id ON desk_log_records(autolead_id);
CREATE INDEX idx_desk_log_records_wish_id ON desk_log_records(wish_id);
CREATE INDEX idx_desk_log_records_lead_status ON desk_log_records(lead_status);
CREATE INDEX idx_desk_log_records_created_at ON desk_log_records(created_at);

-- Desk Log Records RLS Policies
CREATE POLICY "Authenticated users can read all records" ON desk_log_records
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Service role can insert records" ON desk_log_records
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service role can update records" ON desk_log_records
  FOR UPDATE
  USING (auth.role() = 'service_role');

-- ============================================================================
-- 7. NOTIFICATIONS TABLE - in-app alerts
-- ============================================================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wish_id UUID REFERENCES wishes(id) ON DELETE CASCADE,
  match_id UUID REFERENCES wish_matches(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL CHECK (type IN ('match_exact', 'match_close', 'match_partial', 'wish_created', 'desk_log_imported')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_notifications_user_id_read_at ON notifications(user_id, read_at);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_wish_id ON notifications(wish_id);
CREATE INDEX idx_notifications_match_id ON notifications(match_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- Notifications RLS Policies
CREATE POLICY "Users can read own notifications" ON notifications
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Service role can insert notifications" ON notifications
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- ============================================================================
-- TRIGGER FUNCTIONS
-- ============================================================================

-- Function to auto-create profile on new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', new.email),
    'salesperson'
  );
  RETURN new;
END;
$$;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  new.updated_at = NOW();
  RETURN new;
END;
$$;

-- Create triggers for updated_at on all tables that have it
DROP TRIGGER IF EXISTS on_profiles_updated ON profiles;
CREATE TRIGGER on_profiles_updated
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_vehicles_updated ON vehicles;
CREATE TRIGGER on_vehicles_updated
  BEFORE UPDATE ON vehicles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS on_wishes_updated ON wishes;
CREATE TRIGGER on_wishes_updated
  BEFORE UPDATE ON wishes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- GRANTS (for Supabase service role)
-- ============================================================================
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- ============================================================================
-- MIGRATION METADATA
-- ============================================================================
-- Migration: 001_initial_schema
-- Created: 2024
-- Description: Complete Supabase schema for car dealership lead wishlist system
-- Tables: profiles, vehicles, wishes, wish_matches, desk_log_imports, desk_log_records, notifications
-- Features: RLS, Indexes, Trigger Functions, Auto-timestamps
