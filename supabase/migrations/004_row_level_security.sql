-- Migration: 004_row_level_security.sql
-- Description: Enable RLS and create security policies
-- Date: 2025-10-14

-- =============================================================================
-- ENABLE ROW LEVEL SECURITY
-- =============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE libraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE branch_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE punch_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- HELPER FUNCTIONS FOR POLICIES
-- =============================================================================

-- Function to check if user is Super Admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'SA' AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user owns library
CREATE OR REPLACE FUNCTION owns_library(library_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM libraries 
    WHERE id = library_uuid AND owner_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user manages branch
CREATE OR REPLACE FUNCTION manages_branch(branch_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM branches 
    WHERE id = branch_uuid AND manager_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is student in branch
CREATE OR REPLACE FUNCTION is_student_in_branch(branch_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM branch_students 
    WHERE branch_id = branch_uuid 
    AND student_id = auth.uid() 
    AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- PROFILES TABLE POLICIES
-- =============================================================================

-- Users can read their own profile
CREATE POLICY "Users can read own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile (limited fields)
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id 
    AND role = (SELECT role FROM profiles WHERE id = auth.uid()) -- Prevent role changes
  );

-- Super Admins can read all profiles
CREATE POLICY "Super Admins can read all profiles" ON profiles
  FOR SELECT USING (is_super_admin());

-- Super Admins can update any profile
CREATE POLICY "Super Admins can update any profile" ON profiles
  FOR UPDATE USING (is_super_admin());

-- Super Admins can insert profiles (for manual creation)
CREATE POLICY "Super Admins can create profiles" ON profiles
  FOR INSERT WITH CHECK (is_super_admin());

-- CRITICAL FIX: Allow automatic profile creation during user registration
-- This policy allows the handle_new_user() trigger function to create profiles
CREATE POLICY "Allow automatic profile creation" ON profiles
  FOR INSERT WITH CHECK (
    auth.uid() = id OR  -- User creating their own profile
    auth.uid() IS NULL  -- System/trigger creating profile (bypass RLS)
  );

-- CRITICAL FIX: Allow profile upsert during OTP verification
-- This policy allows profile updates during the authentication flow
CREATE POLICY "Allow profile upsert during auth" ON profiles
  FOR UPDATE USING (
    auth.uid() = id OR  -- User updating their own profile
    auth.uid() IS NULL  -- System/trigger updating profile (bypass RLS)
  )
  WITH CHECK (
    auth.uid() = id OR  -- User updating their own profile
    auth.uid() IS NULL  -- System/trigger updating profile (bypass RLS)
  );

-- Library owners can read their managers and students
CREATE POLICY "Library owners can read their users" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM branches b
      JOIN libraries l ON b.library_id = l.id
      JOIN branch_students bs ON b.id = bs.branch_id
      WHERE l.owner_id = auth.uid() 
      AND (profiles.id = b.manager_id OR profiles.id = bs.student_id)
    )
  );

-- Branch managers can read their students
CREATE POLICY "Branch managers can read their students" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM branches b
      JOIN branch_students bs ON b.id = bs.branch_id
      WHERE b.manager_id = auth.uid() 
      AND profiles.id = bs.student_id
    )
  );

-- =============================================================================
-- LIBRARIES TABLE POLICIES
-- =============================================================================

-- Library owners can read their own libraries
CREATE POLICY "Owners can read own libraries" ON libraries
  FOR SELECT USING (auth.uid() = owner_id OR is_super_admin());

-- Library owners can update their own libraries
CREATE POLICY "Owners can update own libraries" ON libraries
  FOR UPDATE USING (auth.uid() = owner_id OR is_super_admin())
  WITH CHECK (auth.uid() = owner_id OR is_super_admin());

-- Library owners can delete their own libraries
CREATE POLICY "Owners can delete own libraries" ON libraries
  FOR DELETE USING (auth.uid() = owner_id OR is_super_admin());

-- Library owners and super admins can create libraries
CREATE POLICY "Owners can create libraries" ON libraries
  FOR INSERT WITH CHECK (
    (auth.uid() = owner_id AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'A'))
    OR is_super_admin()
  );

-- Managers can read their library info
CREATE POLICY "Managers can read their library" ON libraries
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM branches 
      WHERE library_id = libraries.id AND manager_id = auth.uid()
    )
  );

-- =============================================================================
-- BRANCHES TABLE POLICIES
-- =============================================================================

-- Branch visibility policy
CREATE POLICY "Branch visibility" ON branches
  FOR SELECT USING (
    owns_library(library_id) OR
    manages_branch(id) OR
    is_student_in_branch(id) OR
    is_super_admin()
  );

-- Branch modification by owners and super admins
CREATE POLICY "Branch modification by owners" ON branches
  FOR UPDATE USING (owns_library(library_id) OR is_super_admin())
  WITH CHECK (owns_library(library_id) OR is_super_admin());

-- Branch creation by library owners and super admins
CREATE POLICY "Branch creation" ON branches
  FOR INSERT WITH CHECK (owns_library(library_id) OR is_super_admin());

-- Branch deletion by owners and super admins
CREATE POLICY "Branch deletion" ON branches
  FOR DELETE USING (owns_library(library_id) OR is_super_admin());

-- =============================================================================
-- BRANCH_STUDENTS TABLE POLICIES
-- =============================================================================

-- Students can see their own memberships
CREATE POLICY "Students can see own memberships" ON branch_students
  FOR SELECT USING (
    student_id = auth.uid() OR
    manages_branch(branch_id) OR
    EXISTS (
      SELECT 1 FROM branches b 
      JOIN libraries l ON b.library_id = l.id 
      WHERE b.id = branch_id AND l.owner_id = auth.uid()
    ) OR
    is_super_admin()
  );

-- Students can join branches (self-registration)
CREATE POLICY "Students can join branches" ON branch_students
  FOR INSERT WITH CHECK (
    student_id = auth.uid() 
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'S')
  );

-- Students can update their own membership (limited)
CREATE POLICY "Students can update own membership" ON branch_students
  FOR UPDATE USING (student_id = auth.uid())
  WITH CHECK (
    student_id = auth.uid() 
    AND student_id = (SELECT student_id FROM branch_students WHERE id = branch_students.id)
  );

-- Managers and owners can manage branch students
CREATE POLICY "Managers can manage students" ON branch_students
  FOR ALL USING (
    manages_branch(branch_id) OR
    EXISTS (
      SELECT 1 FROM branches b 
      JOIN libraries l ON b.library_id = l.id 
      WHERE b.id = branch_id AND l.owner_id = auth.uid()
    ) OR
    is_super_admin()
  );

-- =============================================================================
-- PUNCH_SESSIONS TABLE POLICIES
-- =============================================================================

-- Students can see their own sessions
CREATE POLICY "Students can see own sessions" ON punch_sessions
  FOR SELECT USING (
    student_id = auth.uid() OR
    manages_branch(branch_id) OR
    EXISTS (
      SELECT 1 FROM branches b 
      JOIN libraries l ON b.library_id = l.id 
      WHERE b.id = branch_id AND l.owner_id = auth.uid()
    ) OR
    is_super_admin()
  );

-- Students can create their own sessions
CREATE POLICY "Students can create own sessions" ON punch_sessions
  FOR INSERT WITH CHECK (
    student_id = auth.uid() 
    AND is_student_in_branch(branch_id)
  );

-- Students can update their own active sessions (end session)
CREATE POLICY "Students can end own sessions" ON punch_sessions
  FOR UPDATE USING (
    student_id = auth.uid() 
    AND student_id = (SELECT student_id FROM punch_sessions WHERE id = punch_sessions.id)
  )
  WITH CHECK (
    student_id = auth.uid()
    AND (end_time IS NOT NULL OR end_method IS NOT NULL) -- Only allow ending sessions
  );

-- Managers and owners can manage all sessions in their branches
CREATE POLICY "Managers can manage branch sessions" ON punch_sessions
  FOR ALL USING (
    manages_branch(branch_id) OR
    EXISTS (
      SELECT 1 FROM branches b 
      JOIN libraries l ON b.library_id = l.id 
      WHERE b.id = branch_id AND l.owner_id = auth.uid()
    ) OR
    is_super_admin()
  );

-- =============================================================================
-- QR_CODES TABLE POLICIES
-- =============================================================================

-- QR codes visibility
CREATE POLICY "QR codes visibility" ON qr_codes
  FOR SELECT USING (
    manages_branch(branch_id) OR
    EXISTS (
      SELECT 1 FROM branches b 
      JOIN libraries l ON b.library_id = l.id 
      WHERE b.id = branch_id AND l.owner_id = auth.uid()
    ) OR
    is_super_admin()
  );

-- QR codes management
CREATE POLICY "QR codes management" ON qr_codes
  FOR ALL USING (
    manages_branch(branch_id) OR
    EXISTS (
      SELECT 1 FROM branches b 
      JOIN libraries l ON b.library_id = l.id 
      WHERE b.id = branch_id AND l.owner_id = auth.uid()
    ) OR
    is_super_admin()
  );

-- =============================================================================
-- SESSION_ANALYTICS TABLE POLICIES
-- =============================================================================

-- Analytics visibility
CREATE POLICY "Analytics visibility" ON session_analytics
  FOR SELECT USING (
    manages_branch(branch_id) OR
    EXISTS (
      SELECT 1 FROM branches b 
      JOIN libraries l ON b.library_id = l.id 
      WHERE b.id = branch_id AND l.owner_id = auth.uid()
    ) OR
    is_super_admin()
  );

-- Analytics are automatically managed by triggers - allow system operations
CREATE POLICY "Analytics system managed insert" ON session_analytics
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Analytics system managed update" ON session_analytics
  FOR UPDATE USING (true)
  WITH CHECK (true);

-- Only super admins can delete analytics (for cleanup)
CREATE POLICY "Analytics delete by super admin only" ON session_analytics
  FOR DELETE USING (is_super_admin());

-- =============================================================================
-- NOTIFICATIONS TABLE POLICIES
-- =============================================================================

-- Users can read their own notifications
CREATE POLICY "Users can read own notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid());

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- System can create notifications (via functions)
CREATE POLICY "System can create notifications" ON notifications
  FOR INSERT WITH CHECK (true);

-- Users can delete their own notifications
CREATE POLICY "Users can delete own notifications" ON notifications
  FOR DELETE USING (user_id = auth.uid());

-- Super admins can manage all notifications
CREATE POLICY "Super admins can manage all notifications" ON notifications
  FOR ALL USING (is_super_admin());

-- =============================================================================
-- AUDIT_LOGS TABLE POLICIES
-- =============================================================================

-- Super admins can read all audit logs
CREATE POLICY "Super admins can read audit logs" ON audit_logs
  FOR SELECT USING (is_super_admin());

-- Library owners can read logs related to their libraries
CREATE POLICY "Owners can read their audit logs" ON audit_logs
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM libraries l
      WHERE l.owner_id = auth.uid()
      AND (
        (table_name = 'libraries' AND record_id = l.id) OR
        (table_name = 'branches' AND record_id IN (
          SELECT b.id FROM branches b WHERE b.library_id = l.id
        )) OR
        (table_name = 'branch_students' AND record_id IN (
          SELECT bs.id FROM branch_students bs 
          JOIN branches b ON bs.branch_id = b.id 
          WHERE b.library_id = l.id
        ))
      )
    )
  );

-- System can insert audit logs
CREATE POLICY "System can create audit logs" ON audit_logs
  FOR INSERT WITH CHECK (true);

-- No manual updates or deletes on audit logs
CREATE POLICY "Audit logs are immutable" ON audit_logs
  FOR UPDATE USING (false);

CREATE POLICY "Audit logs cannot be deleted" ON audit_logs
  FOR DELETE USING (is_super_admin()); -- Only super admins can delete for cleanup