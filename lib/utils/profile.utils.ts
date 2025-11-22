/**
 * Profile Utility Functions
 * Helper functions for profile operations
 */

import type { Profile, UserRole } from '@/lib/types/profile.types'

/**
 * Get user initials from full name
 */
export function getInitials(fullName: string): string {
  if (!fullName || fullName.trim() === '') return '?'

  const names = fullName.trim().split(' ')
  if (names.length === 1) {
    return names[0].charAt(0).toUpperCase()
  }

  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase()
}

/**
 * Get display name from profile
 */
export function getDisplayName(profile: Profile | null): string {
  if (!profile) return 'Guest'
  return profile.full_name || profile.email || 'User'
}

/**
 * Get role label
 */
export function getRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    SA: 'Super Admin',
    A: 'Admin',
    M: 'Manager',
    S: 'Student',
  }
  return labels[role] || 'Unknown'
}

/**
 * Get role color class for Tailwind
 */
export function getRoleColorClass(role: UserRole): string {
  const colors: Record<UserRole, string> = {
    SA: 'bg-purple-500 text-white',
    A: 'bg-blue-500 text-white',
    M: 'bg-green-500 text-white',
    S: 'bg-gray-500 text-white',
  }
  return colors[role] || 'bg-gray-400 text-white'
}

/**
 * Check if user has required role or higher
 */
export function hasRole(userRole: UserRole, requiredRole: UserRole): boolean {
  const hierarchy: Record<UserRole, number> = {
    SA: 4,
    A: 3,
    M: 2,
    S: 1,
  }
  return hierarchy[userRole] >= hierarchy[requiredRole]
}

/**
 * Check if user is admin or higher
 */
export function isAdmin(role: UserRole): boolean {
  return hasRole(role, 'A')
}

/**
 * Check if user is manager or higher
 */
export function isManager(role: UserRole): boolean {
  return hasRole(role, 'M')
}

/**
 * Check if user is super admin
 */
export function isSuperAdmin(role: UserRole): boolean {
  return role === 'SA'
}

/**
 * Format profile for display
 */
export interface FormattedProfile {
  id: string
  name: string
  email: string
  role: string
  roleLabel: string
  roleColor: string
  initials: string
  avatarUrl: string | null
  isActive: boolean
  createdAt: string
}

export function formatProfile(profile: Profile): FormattedProfile {
  return {
    id: profile.id,
    name: profile.full_name,
    email: profile.email || 'No email',
    role: profile.role,
    roleLabel: getRoleLabel(profile.role),
    roleColor: getRoleColorClass(profile.role),
    initials: getInitials(profile.full_name),
    avatarUrl: profile.avatar_url,
    isActive: profile.is_active,
    createdAt: new Date(profile.created_at).toLocaleDateString(),
  }
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate phone format (basic international format)
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^\+?[1-9]\d{1,14}$/
  return phoneRegex.test(phone.replace(/[\s-]/g, ''))
}

/**
 * Sanitize profile name
 */
export function sanitizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

/**
 * Get profile completion percentage
 */
export function getProfileCompletionPercentage(profile: Profile): number {
  const fields = [
    profile.full_name,
    profile.email,
    profile.phone,
    profile.avatar_url,
  ]

  const completedFields = fields.filter((field) => field && field.trim() !== '').length
  return Math.round((completedFields / fields.length) * 100)
}

/**
 * Check if profile is complete
 */
export function isProfileComplete(profile: Profile): boolean {
  return (
    !!profile.full_name &&
    profile.full_name.trim() !== '' &&
    !!profile.email &&
    profile.onboarding_completed
  )
}

/**
 * Get missing profile fields
 */
export function getMissingFields(profile: Profile): string[] {
  const missing: string[] = []

  if (!profile.full_name || profile.full_name.trim() === '') {
    missing.push('Full Name')
  }

  if (!profile.email) {
    missing.push('Email')
  }

  if (!profile.phone) {
    missing.push('Phone Number')
  }

  if (!profile.avatar_url) {
    missing.push('Profile Picture')
  }

  return missing
}

/**
 * Generate a color from string (for avatar background)
 */
export function stringToColor(str: string): string {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }

  const colors = [
    'bg-red-500',
    'bg-blue-500',
    'bg-green-500',
    'bg-yellow-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-teal-500',
  ]

  return colors[Math.abs(hash) % colors.length]
}

/**
 * Format time ago
 */
export function timeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60,
  }

  for (const [unit, secondsInUnit] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / secondsInUnit)
    if (interval >= 1) {
      return `${interval} ${unit}${interval === 1 ? '' : 's'} ago`
    }
  }

  return 'just now'
}

/**
 * Get avatar URL or fallback
 */
export function getAvatarUrl(profile: Profile | null): string | undefined {
  return profile?.avatar_url || undefined
}

/**
 * Check if profile needs attention (incomplete, inactive, etc.)
 */
export function profileNeedsAttention(profile: Profile): {
  needsAttention: boolean
  reasons: string[]
} {
  const reasons: string[] = []

  if (!profile.is_active) {
    reasons.push('Account is inactive')
  }

  if (!profile.onboarding_completed) {
    reasons.push('Onboarding not completed')
  }

  if (!profile.email) {
    reasons.push('Email not set')
  }

  const completionPercentage = getProfileCompletionPercentage(profile)
  if (completionPercentage < 75) {
    reasons.push('Profile is incomplete')
  }

  return {
    needsAttention: reasons.length > 0,
    reasons,
  }
}
