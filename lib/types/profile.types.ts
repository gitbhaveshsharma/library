/**
 * Profile Types
 * Matches the database schema from 001_initial_schema.sql
 */

export type UserRole = 'SA' | 'A' | 'M' | 'S'

export interface Profile {
  id: string
  full_name: string
  email: string | null
  phone: string | null
  role: UserRole
  avatar_url: string | null
  is_active: boolean
  onboarding_completed: boolean
  created_at: string
  updated_at: string
}

export interface ProfileCreateInput {
  id: string
  full_name: string
  email?: string | null
  phone?: string | null
  role?: UserRole
  avatar_url?: string | null
  is_active?: boolean
  onboarding_completed?: boolean
}

export interface ProfileUpdateInput {
  full_name?: string
  email?: string | null
  phone?: string | null
  avatar_url?: string | null
  is_active?: boolean
  onboarding_completed?: boolean
}

export interface ProfileWithLibrary extends Profile {
  library?: {
    id: string
    name: string
    subscription_plan: string
  } | null
}

export interface ProfileWithBranch extends Profile {
  branch?: {
    id: string
    name: string
    library_id: string
  } | null
}

// Role helpers
export const ROLE_LABELS: Record<UserRole, string> = {
  SA: 'Super Admin',
  A: 'Admin',
  M: 'Manager',
  S: 'Student',
}

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  SA: 4,
  A: 3,
  M: 2,
  S: 1,
}
