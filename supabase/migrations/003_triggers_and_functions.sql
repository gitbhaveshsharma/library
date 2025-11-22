-- Migration: 003_triggers_and_functions.sql
-- Description: Add triggers, functions, and automation
-- Date: 2025-10-14

-- =============================================================================
-- UTILITY FUNCTIONS
-- =============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to all tables with updated_at
CREATE TRIGGER update_profiles_updated_at 
  BEFORE UPDATE ON profiles 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_libraries_updated_at 
  BEFORE UPDATE ON libraries 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_branches_updated_at 
  BEFORE UPDATE ON branches 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_branch_students_updated_at 
  BEFORE UPDATE ON branch_students 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- USER ONBOARDING AUTOMATION
-- =============================================================================

-- Function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_email TEXT;
  user_role TEXT;
  user_full_name TEXT;
  user_phone TEXT;
  library_id UUID;
BEGIN
  -- Get user data with better error handling
  user_email := COALESCE(NEW.email, NEW.raw_user_meta_data->>'email');
  user_role := COALESCE(NEW.raw_user_meta_data->>'role', 'S');
  user_full_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name', 
    NEW.raw_user_meta_data->>'fullName',
    NEW.raw_user_meta_data->>'name',
    split_part(COALESCE(user_email, 'user'), '@', 1)
  );
  user_phone := COALESCE(NEW.phone, NEW.raw_user_meta_data->>'phone');
  
  -- Ensure we have required data
  IF user_full_name IS NULL OR user_full_name = '' THEN
    user_full_name := 'User';
  END IF;
  
  -- Insert profile with proper error handling
  BEGIN
    INSERT INTO public.profiles (
      id, 
      email, 
      full_name, 
      phone,
      role, 
      is_active,
      onboarding_completed,
      created_at,
      updated_at
    )
    VALUES (
      NEW.id,
      user_email,
      user_full_name,
      user_phone,
      user_role,
      true,
      false,
      NOW(),
      NOW()
    );
  EXCEPTION WHEN OTHERS THEN
    -- Log the error but don't fail the user creation
    RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
    -- Still return NEW to allow auth.users creation to succeed
    RETURN NEW;
  END;
  
  -- Auto-create library for Library Owners
  IF user_role = 'A' THEN
    BEGIN
      INSERT INTO public.libraries (owner_id, name, description, is_active)
      VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'library_name', user_full_name || '''s Library'),
        'Automatically created library',
        true
      )
      RETURNING id INTO library_id;
      
      -- Create welcome notification for library owners
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES (
        NEW.id,
        'Welcome to StudyLib!',
        'Your library has been created. You can now add branches and start managing students.',
        'success'
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Failed to create library for user %: %', NEW.id, SQLERRM;
    END;
  END IF;
  
  -- Create welcome notification for other roles
  IF user_role != 'A' THEN
    BEGIN
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES (
        NEW.id,
        'Welcome to StudyLib!',
        'Your account has been created successfully. Complete your profile to get started.',
        'info'
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Failed to create notification for user %: %', NEW.id, SQLERRM;
    END;
  END IF;
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Final catch-all: log error but don't block user creation
  RAISE WARNING 'Unexpected error in handle_new_user for user %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user creation
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- BRANCH QR CODE AUTOMATION
-- =============================================================================

-- Function to generate QR code for branches
CREATE OR REPLACE FUNCTION generate_branch_qr_code()
RETURNS TRIGGER AS $$
DECLARE
  qr_data TEXT;
BEGIN
  -- Generate unique QR code data
  qr_data := 'STUDYLIB_' || NEW.id || '_' || EXTRACT(EPOCH FROM NOW())::BIGINT;
  NEW.qr_code_data := qr_data;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for QR code generation on branch creation
CREATE TRIGGER generate_qr_on_branch_insert
  BEFORE INSERT ON branches
  FOR EACH ROW EXECUTE FUNCTION generate_branch_qr_code();

-- Function to create QR code record after branch insertion
CREATE OR REPLACE FUNCTION create_qr_code_record()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert QR code record
  INSERT INTO qr_codes (branch_id, code_data, is_active)
  VALUES (NEW.id, NEW.qr_code_data, true);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to create QR code record
CREATE TRIGGER create_qr_record_after_branch_insert
  AFTER INSERT ON branches
  FOR EACH ROW EXECUTE FUNCTION create_qr_code_record();

-- =============================================================================
-- SESSION MANAGEMENT FUNCTIONS
-- =============================================================================

-- Function to end all active sessions for a student
CREATE OR REPLACE FUNCTION end_all_student_sessions(student_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE punch_sessions 
  SET 
    end_time = NOW(), 
    end_method = 'manual'
  WHERE 
    student_id = student_uuid 
    AND end_time IS NULL;
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  -- Log the action
  INSERT INTO audit_logs (user_id, action, table_name, record_id)
  VALUES (student_uuid, 'END_ALL_SESSIONS', 'punch_sessions', student_uuid);
  
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get student's active session
CREATE OR REPLACE FUNCTION get_active_session(student_uuid UUID)
RETURNS TABLE(
  session_id UUID, 
  branch_id UUID,
  branch_name TEXT, 
  start_time TIMESTAMPTZ, 
  current_duration_minutes INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ps.id,
    ps.branch_id,
    b.name,
    ps.start_time,
    EXTRACT(EPOCH FROM (NOW() - ps.start_time))::INTEGER / 60
  FROM punch_sessions ps
  JOIN branches b ON ps.branch_id = b.id
  WHERE 
    ps.student_id = student_uuid 
    AND ps.end_time IS NULL
    AND ps.is_valid = true
  ORDER BY ps.start_time DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate session start (prevent multiple active sessions)
CREATE OR REPLACE FUNCTION validate_session_start()
RETURNS TRIGGER AS $$
DECLARE
  active_session_count INTEGER;
BEGIN
  -- Check for existing active sessions
  SELECT COUNT(*) INTO active_session_count
  FROM punch_sessions
  WHERE 
    student_id = NEW.student_id 
    AND end_time IS NULL 
    AND is_valid = true;
  
  -- Prevent multiple active sessions
  IF active_session_count > 0 THEN
    RAISE EXCEPTION 'Student already has an active session. End current session before starting a new one.';
  END IF;
  
  -- Validate student is active member of branch
  IF NOT EXISTS (
    SELECT 1 FROM branch_students 
    WHERE 
      branch_id = NEW.branch_id 
      AND student_id = NEW.student_id 
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Student is not an active member of this branch.';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to validate session start
CREATE TRIGGER validate_session_start_trigger
  BEFORE INSERT ON punch_sessions
  FOR EACH ROW EXECUTE FUNCTION validate_session_start();

-- =============================================================================
-- ANALYTICS AUTOMATION
-- =============================================================================

-- Function to update session analytics
CREATE OR REPLACE FUNCTION update_session_analytics()
RETURNS TRIGGER AS $$
DECLARE
  session_date DATE;
  branch_uuid UUID;
BEGIN
  -- Use OLD for DELETE, NEW for INSERT/UPDATE
  IF TG_OP = 'DELETE' THEN
    session_date := OLD.start_time::DATE;
    branch_uuid := OLD.branch_id;
  ELSE
    session_date := NEW.start_time::DATE;
    branch_uuid := NEW.branch_id;
  END IF;
  
  -- Update or insert analytics record
  INSERT INTO session_analytics (
    branch_id,
    date,
    total_sessions,
    total_students,
    total_duration_minutes,
    avg_session_duration
  )
  SELECT 
    branch_uuid,
    session_date,
    COUNT(*),
    COUNT(DISTINCT student_id),
    COALESCE(SUM(duration_minutes), 0),
    COALESCE(AVG(duration_minutes), 0)
  FROM punch_sessions
  WHERE 
    branch_id = branch_uuid 
    AND start_time::DATE = session_date
    AND is_valid = true
  ON CONFLICT (branch_id, date)
  DO UPDATE SET
    total_sessions = EXCLUDED.total_sessions,
    total_students = EXCLUDED.total_students,
    total_duration_minutes = EXCLUDED.total_duration_minutes,
    avg_session_duration = EXCLUDED.avg_session_duration;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger to update analytics when sessions change
CREATE TRIGGER update_analytics_on_session_change
  AFTER INSERT OR UPDATE OR DELETE ON punch_sessions
  FOR EACH ROW EXECUTE FUNCTION update_session_analytics();

-- =============================================================================
-- AUDIT LOGGING
-- =============================================================================

-- Function for audit logging
CREATE OR REPLACE FUNCTION log_audit_trail()
RETURNS TRIGGER AS $$
DECLARE
  audit_user_id UUID;
BEGIN
  -- Get current user ID
  audit_user_id := auth.uid();
  
  -- Log the change
  IF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs (
      user_id,
      action,
      table_name,
      record_id,
      old_values
    ) VALUES (
      audit_user_id,
      'DELETE',
      TG_TABLE_NAME,
      OLD.id,
      to_jsonb(OLD)
    );
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_logs (
      user_id,
      action,
      table_name,
      record_id,
      old_values,
      new_values
    ) VALUES (
      audit_user_id,
      'UPDATE',
      TG_TABLE_NAME,
      NEW.id,
      to_jsonb(OLD),
      to_jsonb(NEW)
    );
    RETURN NEW;
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (
      user_id,
      action,
      table_name,
      record_id,
      new_values
    ) VALUES (
      audit_user_id,
      'INSERT',
      TG_TABLE_NAME,
      NEW.id,
      to_jsonb(NEW)
    );
    RETURN NEW;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply audit triggers to important tables
CREATE TRIGGER audit_profiles_changes
  AFTER INSERT OR UPDATE OR DELETE ON profiles
  FOR EACH ROW EXECUTE FUNCTION log_audit_trail();

CREATE TRIGGER audit_libraries_changes
  AFTER INSERT OR UPDATE OR DELETE ON libraries
  FOR EACH ROW EXECUTE FUNCTION log_audit_trail();

CREATE TRIGGER audit_branches_changes
  AFTER INSERT OR UPDATE OR DELETE ON branches
  FOR EACH ROW EXECUTE FUNCTION log_audit_trail();

CREATE TRIGGER audit_branch_students_changes
  AFTER INSERT OR UPDATE OR DELETE ON branch_students
  FOR EACH ROW EXECUTE FUNCTION log_audit_trail();