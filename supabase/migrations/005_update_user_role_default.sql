-- Migration: 005_update_user_role_default.sql
-- Description: Update handle_new_user function to set role 'A' for web signups
-- Date: 2025-10-26

-- =============================================================================
-- UPDATE HANDLE_NEW_USER FUNCTION
-- =============================================================================
-- This function is triggered when a new user is created via auth.users
-- Updated to set default role to 'A' (Admin) for web signups instead of 'S' (Student)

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
  
  -- UPDATED: Default role is now 'A' (Admin) for web signups
  user_role := COALESCE(NEW.raw_user_meta_data->>'role', 'A');
  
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
  
  -- Auto-create library for Library Owners (Admin role)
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

-- No need to recreate trigger as it already exists and points to this function
-- The trigger: on_auth_user_created is already created in 003_triggers_and_functions.sql

-- Add comment for documentation
COMMENT ON FUNCTION public.handle_new_user() IS 
'Trigger function for new user registration. Creates profile with role A (Admin) by default for web signups, auto-creates library for admins, and sends welcome notifications.';
