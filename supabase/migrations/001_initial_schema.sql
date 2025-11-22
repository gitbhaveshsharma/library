-- Migration: 001_initial_schema.sql
-- Description: Create initial tables for Library Management System
-- Date: 2025-10-14

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- =============================================================================
-- PROFILES TABLE
-- =============================================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  role TEXT CHECK (role IN ('SA', 'A', 'M', 'S')) NOT NULL DEFAULT 'S',
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_active ON profiles(is_active);

-- =============================================================================
-- LIBRARIES TABLE  
-- =============================================================================
CREATE TABLE libraries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  contact_number TEXT,
  email TEXT,
  website TEXT,
  address TEXT,
  timezone TEXT DEFAULT 'UTC',
  subscription_plan TEXT CHECK (subscription_plan IN ('free', 'basic', 'premium', 'enterprise')) DEFAULT 'free',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_owner_library UNIQUE(owner_id)
);

-- Indexes
CREATE INDEX idx_libraries_owner ON libraries(owner_id);
CREATE INDEX idx_libraries_active ON libraries(is_active);

-- =============================================================================
-- BRANCHES TABLE
-- =============================================================================
CREATE TABLE branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  library_id UUID REFERENCES libraries(id) ON DELETE CASCADE NOT NULL,
  manager_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  address TEXT,
  wifi_ssid TEXT,
  wifi_password TEXT,
  qr_code_data TEXT,
  location GEOGRAPHY(POINT, 4326),
  capacity INTEGER CHECK (capacity > 0),
  operating_hours JSONB,
  amenities TEXT[],
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_manager_branch UNIQUE(manager_id)
);

-- Indexes
CREATE INDEX idx_branches_library ON branches(library_id);
CREATE INDEX idx_branches_manager ON branches(manager_id);
CREATE INDEX idx_branches_active ON branches(is_active);
CREATE INDEX idx_branches_location ON branches USING GIST(location);
CREATE INDEX idx_branches_qr_code ON branches(qr_code_data);

-- =============================================================================
-- BRANCH_STUDENTS TABLE
-- =============================================================================
CREATE TABLE branch_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  joined_by TEXT CHECK (joined_by IN ('qr', 'manager', 'owner', 'admin')) NOT NULL,
  status TEXT CHECK (status IN ('active', 'blocked', 'pending', 'inactive')) DEFAULT 'active',
  approved_by UUID REFERENCES profiles(id),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_student_branch UNIQUE(student_id, branch_id)
);

-- Indexes
CREATE INDEX idx_branch_students_branch ON branch_students(branch_id);
CREATE INDEX idx_branch_students_student ON branch_students(student_id);
CREATE INDEX idx_branch_students_status ON branch_students(status);
-- =============================================================================
-- PUNCH_SESSIONS TABLE (fixed)
-- =============================================================================
CREATE TABLE punch_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  end_time TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  session_date DATE,
  start_method TEXT CHECK (start_method IN ('manual', 'qr', 'wifi', 'geo', 'nfc')) NOT NULL,
  end_method TEXT CHECK (end_method IN ('manual', 'auto', 'timeout')),
  start_location GEOGRAPHY(POINT, 4326),
  end_location GEOGRAPHY(POINT, 4326),
  device_info JSONB,
  session_type TEXT CHECK (session_type IN ('study', 'meeting', 'event')) DEFAULT 'study',
  notes TEXT,
  is_valid BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT valid_session_times CHECK (end_time IS NULL OR end_time >= start_time),
  CONSTRAINT valid_duration CHECK (duration_minutes IS NULL OR duration_minutes >= 0)
);

-- =============================================================================
-- TRIGGER FUNCTION: AUTO-CALCULATE DURATION + SESSION DATE
-- =============================================================================
CREATE OR REPLACE FUNCTION update_session_fields()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-set session_date
  NEW.session_date := DATE(NEW.start_time);
  
  -- Auto-calculate duration if end_time is provided
  IF NEW.end_time IS NOT NULL THEN
    NEW.duration_minutes := FLOOR(EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time)) / 60);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- TRIGGER: before insert or update
CREATE TRIGGER trg_update_session_fields
BEFORE INSERT OR UPDATE ON punch_sessions
FOR EACH ROW
EXECUTE FUNCTION update_session_fields();

-- Indexes
CREATE INDEX idx_punch_sessions_branch ON punch_sessions(branch_id);
CREATE INDEX idx_punch_sessions_student ON punch_sessions(student_id);
CREATE INDEX idx_punch_sessions_date ON punch_sessions(session_date);
CREATE INDEX idx_punch_sessions_active ON punch_sessions(start_time) WHERE end_time IS NULL;
CREATE INDEX idx_punch_sessions_location ON punch_sessions USING GIST(start_location);

-- =============================================================================
-- QR_CODES TABLE
-- =============================================================================
CREATE TABLE qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE NOT NULL,
  code_data TEXT NOT NULL UNIQUE,
  scans_count INTEGER DEFAULT 0,
  last_scanned_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_qr_codes_branch ON qr_codes(branch_id);
CREATE INDEX idx_qr_codes_code_data ON qr_codes(code_data);
CREATE INDEX idx_qr_codes_active ON qr_codes(is_active);

-- =============================================================================
-- SESSION_ANALYTICS TABLE
-- =============================================================================
CREATE TABLE session_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id UUID REFERENCES branches(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  total_sessions INTEGER DEFAULT 0,
  total_students INTEGER DEFAULT 0,
  total_duration_minutes INTEGER DEFAULT 0,
  avg_session_duration NUMERIC(10, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_branch_date UNIQUE(branch_id, date)
);

-- Indexes
CREATE INDEX idx_session_analytics_branch ON session_analytics(branch_id);
CREATE INDEX idx_session_analytics_date ON session_analytics(date);
