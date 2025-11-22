/**
 * Library Types
 * Matches the database schema from 001_initial_schema.sql
 */

export type SubscriptionPlan = 'free' | 'basic' | 'premium' | 'enterprise'

export interface Library {
  id: string
  owner_id: string
  name: string
  description: string | null
  logo_url: string | null
  contact_number: string | null
  email: string | null
  website: string | null
  address: string | null
  timezone: string
  subscription_plan: SubscriptionPlan
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface LibraryCreateInput {
  owner_id: string
  name: string
  description?: string | null
  logo_url?: string | null
  contact_number?: string | null
  email?: string | null
  website?: string | null
  address?: string | null
  timezone?: string
  subscription_plan?: SubscriptionPlan
  is_active?: boolean
}

export interface LibraryUpdateInput {
  name?: string
  description?: string | null
  logo_url?: string | null
  contact_number?: string | null
  email?: string | null
  website?: string | null
  address?: string | null
  timezone?: string
  subscription_plan?: SubscriptionPlan
  is_active?: boolean
}

export interface LibraryWithOwner extends Library {
  owner?: {
    id: string
    full_name: string
    email: string | null
    phone: string | null
  } | null
}

export interface LibraryWithBranches extends Library {
  branches?: Array<{
    id: string
    name: string
    address: string | null
    is_active: boolean
    manager_id: string | null
  }> | null
}

export interface LibraryWithStats extends Library {
  stats?: {
    total_branches: number
    active_branches: number
    total_students: number
    total_sessions_today: number
  } | null
}

// Subscription plan helpers
export const SUBSCRIPTION_PLANS: Record<SubscriptionPlan, string> = {
  free: 'Free',
  basic: 'Basic',
  premium: 'Premium',
  enterprise: 'Enterprise',
}

export const SUBSCRIPTION_LIMITS: Record<SubscriptionPlan, {
  max_branches: number
  max_students_per_branch: number
  features: string[]
}> = {
  free: {
    max_branches: 1,
    max_students_per_branch: 50,
    features: ['Basic Analytics', 'QR Code Check-in'],
  },
  basic: {
    max_branches: 3,
    max_students_per_branch: 100,
    features: ['Advanced Analytics', 'Notifications', 'Export Data'],
  },
  premium: {
    max_branches: 10,
    max_students_per_branch: 500,
    features: ['Custom Reports', 'API Access', 'Priority Support'],
  },
  enterprise: {
    max_branches: -1, // Unlimited
    max_students_per_branch: -1, // Unlimited
    features: ['White Label', 'Custom Integrations', 'Dedicated Support'],
  },
}

// Library status helpers
export interface LibraryStatus {
  is_active: boolean
  subscription_valid: boolean
  has_branches: boolean
  total_usage: number
}

export const getLibraryStatusColor = (status: LibraryStatus): string => {
  if (!status.is_active) return 'red'
  if (!status.subscription_valid) return 'orange'
  if (!status.has_branches) return 'yellow'
  return 'green'
}