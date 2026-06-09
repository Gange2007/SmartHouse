-- SmartHouse AI — PostgreSQL Schema
-- Run this in your Supabase SQL editor or local PostgreSQL instance

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users / Profiles
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Buy Predictions
CREATE TABLE IF NOT EXISTS predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  input JSONB NOT NULL,
  predicted_price NUMERIC(18, 2) NOT NULL,
  confidence NUMERIC(5, 2) NOT NULL,
  price_low NUMERIC(18, 2) NOT NULL,
  price_high NUMERIC(18, 2) NOT NULL,
  model_name TEXT NOT NULL,
  label TEXT,
  saved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_predictions_user ON predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_predictions_created ON predictions(created_at DESC);

-- Rent Predictions
CREATE TABLE IF NOT EXISTS rent_predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  input JSONB NOT NULL,
  predicted_rent NUMERIC(10, 2) NOT NULL,
  confidence NUMERIC(5, 2) NOT NULL,
  rent_low NUMERIC(10, 2) NOT NULL,
  rent_high NUMERIC(10, 2) NOT NULL,
  rental_demand NUMERIC(5, 2) NOT NULL,
  rental_yield NUMERIC(5, 2) NOT NULL,
  model_name TEXT NOT NULL,
  label TEXT,
  saved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rent_predictions_user ON rent_predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_rent_predictions_created ON rent_predictions(created_at DESC);

-- Saved Properties (bookmarks enriched with metadata)
CREATE TABLE IF NOT EXISTS saved_properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  prediction_id UUID REFERENCES predictions(id) ON DELETE SET NULL,
  rent_prediction_id UUID REFERENCES rent_predictions(id) ON DELETE SET NULL,
  property_type TEXT NOT NULL,
  city TEXT NOT NULL,
  locality TEXT,
  area NUMERIC(10, 2),
  bedrooms INT,
  price NUMERIC(18, 2),
  rent NUMERIC(10, 2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  resolved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security (Supabase)
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE rent_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_properties ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own buy predictions"
  ON predictions FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own rent predictions"
  ON rent_predictions FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own saved properties"
  ON saved_properties FOR ALL USING (auth.uid() = user_id);
