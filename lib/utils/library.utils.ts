/**
 * Library Utilities
 * Helper functions for library operations, formatting, and validation
 */

import {
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_LIMITS,
} from '@/lib/types/library.types'
import type {
  Library,
  LibraryWithOwner,
  LibraryWithBranches,
  LibraryWithStats,
  SubscriptionPlan,
  LibraryStatus,
} from '@/lib/types/library.types'

/**
 * Format subscription plan for display
 */
export function formatSubscriptionPlan(plan: SubscriptionPlan): string {
  return SUBSCRIPTION_PLANS[plan] || plan
}

/**
 * Get subscription plan color
 */
export function getSubscriptionPlanColor(plan: SubscriptionPlan): string {
  switch (plan) {
    case 'free':
      return 'gray'
    case 'basic':
      return 'blue'
    case 'premium':
      return 'purple'
    case 'enterprise':
      return 'gold'
    default:
      return 'gray'
  }
}

/**
 * Check if subscription plan allows feature
 */
export function hasSubscriptionFeature(plan: SubscriptionPlan, feature: string): boolean {
  const limits = SUBSCRIPTION_LIMITS[plan]
  return limits.features.includes(feature)
}

/**
 * Get subscription limits for a plan
 */
export function getSubscriptionLimits(plan: SubscriptionPlan) {
  return SUBSCRIPTION_LIMITS[plan]
}

/**
 * Check if plan allows unlimited resources
 */
export function isUnlimitedPlan(plan: SubscriptionPlan): boolean {
  const limits = SUBSCRIPTION_LIMITS[plan]
  return limits.max_branches === -1 && limits.max_students_per_branch === -1
}

/**
 * Calculate subscription usage percentage
 */
export interface SubscriptionUsage {
  branches: {
    used: number
    limit: number
    percentage: number
    isUnlimited: boolean
  }
  studentsPerBranch: {
    max: number
    limit: number
    percentage: number
    isUnlimited: boolean
  }
}

export function calculateSubscriptionUsage(
  library: LibraryWithStats,
  maxStudentsInAnyBranch = 0
): SubscriptionUsage {
  const limits = SUBSCRIPTION_LIMITS[library.subscription_plan]
  const totalBranches = library.stats?.total_branches || 0

  return {
    branches: {
      used: totalBranches,
      limit: limits.max_branches,
      percentage: limits.max_branches === -1 ? 0 : (totalBranches / limits.max_branches) * 100,
      isUnlimited: limits.max_branches === -1,
    },
    studentsPerBranch: {
      max: maxStudentsInAnyBranch,
      limit: limits.max_students_per_branch,
      percentage: limits.max_students_per_branch === -1 ? 0 : 
        (maxStudentsInAnyBranch / limits.max_students_per_branch) * 100,
      isUnlimited: limits.max_students_per_branch === -1,
    },
  }
}

/**
 * Check if library can add more branches
 */
export function canAddMoreBranches(library: LibraryWithStats): boolean {
  const limits = SUBSCRIPTION_LIMITS[library.subscription_plan]
  if (limits.max_branches === -1) return true
  
  const currentBranches = library.stats?.total_branches || 0
  return currentBranches < limits.max_branches
}

/**
 * Get remaining branch slots
 */
export function getRemainingBranchSlots(library: LibraryWithStats): number | null {
  const limits = SUBSCRIPTION_LIMITS[library.subscription_plan]
  if (limits.max_branches === -1) return null // Unlimited
  
  const currentBranches = library.stats?.total_branches || 0
  return Math.max(0, limits.max_branches - currentBranches)
}

/**
 * Format library display name
 */
export function formatLibraryDisplayName(library: Library): string {
  return library.name || 'Unnamed Library'
}

/**
 * Get library initials for avatar
 */
export function getLibraryInitials(library: Library): string {
  const name = library.name || 'L'
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('')
}

/**
 * Format library address
 */
export function formatLibraryAddress(library: Library): string | null {
  if (!library.address) return null
  return library.address
}

/**
 * Get library contact info
 */
export interface LibraryContactInfo {
  hasEmail: boolean
  hasPhone: boolean
  hasWebsite: boolean
  hasAddress: boolean
  completeness: number
}

export function getLibraryContactInfo(library: Library): LibraryContactInfo {
  const hasEmail = !!library.email
  const hasPhone = !!library.contact_number
  const hasWebsite = !!library.website
  const hasAddress = !!library.address
  
  const total = 4
  const filled = [hasEmail, hasPhone, hasWebsite, hasAddress].filter(Boolean).length
  
  return {
    hasEmail,
    hasPhone,
    hasWebsite,
    hasAddress,
    completeness: (filled / total) * 100,
  }
}

/**
 * Validate library data completeness
 */
export interface LibraryCompleteness {
  isComplete: boolean
  missingFields: string[]
  completeness: number
  criticalMissing: string[]
}

export function validateLibraryCompleteness(library: Library): LibraryCompleteness {
  const required = ['name', 'description']
  const optional = ['logo_url', 'contact_number', 'email', 'website', 'address']
  const critical = ['name']
  
  const missingRequired = required.filter(field => {
    const value = library[field as keyof Library]
    return !value || (typeof value === 'string' && value.trim() === '')
  })
  
  const missingOptional = optional.filter(field => {
    const value = library[field as keyof Library]
    return !value || (typeof value === 'string' && value.trim() === '')
  })
  
  const criticalMissing = critical.filter(field => {
    const value = library[field as keyof Library]
    return !value || (typeof value === 'string' && value.trim() === '')
  })
  
  const totalFields = required.length + optional.length
  const filledFields = totalFields - missingRequired.length - missingOptional.length
  
  return {
    isComplete: missingRequired.length === 0,
    missingFields: [...missingRequired, ...missingOptional],
    completeness: (filledFields / totalFields) * 100,
    criticalMissing,
  }
}

/**
 * Get library status summary
 */
export function getLibraryStatus(library: LibraryWithStats): LibraryStatus {
  const hasActiveBranches = (library.stats?.active_branches || 0) > 0
  const hasStudents = (library.stats?.total_students || 0) > 0
  
  return {
    is_active: library.is_active,
    subscription_valid: true, // This would be determined by payment status
    has_branches: hasActiveBranches,
    total_usage: library.stats?.total_sessions_today || 0,
  }
}

/**
 * Format library stats for display
 */
export interface FormattedLibraryStats {
  totalBranches: string
  activeBranches: string
  totalStudents: string
  sessionsToday: string
  branchesLabel: string
  studentsLabel: string
}

export function formatLibraryStats(stats: LibraryWithStats['stats']): FormattedLibraryStats {
  if (!stats) {
    return {
      totalBranches: '0',
      activeBranches: '0',
      totalStudents: '0',
      sessionsToday: '0',
      branchesLabel: 'branches',
      studentsLabel: 'students',
    }
  }
  
  return {
    totalBranches: stats.total_branches.toString(),
    activeBranches: stats.active_branches.toString(),
    totalStudents: stats.total_students.toString(),
    sessionsToday: stats.total_sessions_today.toString(),
    branchesLabel: stats.total_branches === 1 ? 'branch' : 'branches',
    studentsLabel: stats.total_students === 1 ? 'student' : 'students',
  }
}

/**
 * Sort libraries by criteria
 */
export type LibrarySortCriteria = 'name' | 'created_at' | 'subscription_plan' | 'total_branches' | 'total_students'

export function sortLibraries<T extends Library>(
  libraries: T[],
  criteria: LibrarySortCriteria,
  ascending = true
): T[] {
  const sorted = [...libraries].sort((a, b) => {
    let valueA: any
    let valueB: any
    
    switch (criteria) {
      case 'name':
        valueA = a.name.toLowerCase()
        valueB = b.name.toLowerCase()
        break
      case 'created_at':
        valueA = new Date(a.created_at).getTime()
        valueB = new Date(b.created_at).getTime()
        break
      case 'subscription_plan':
        const planOrder = { free: 1, basic: 2, premium: 3, enterprise: 4 }
        valueA = planOrder[a.subscription_plan as SubscriptionPlan] || 0
        valueB = planOrder[b.subscription_plan as SubscriptionPlan] || 0
        break
      case 'total_branches':
        valueA = (a as any).stats?.total_branches || 0
        valueB = (b as any).stats?.total_branches || 0
        break
      case 'total_students':
        valueA = (a as any).stats?.total_students || 0
        valueB = (b as any).stats?.total_students || 0
        break
      default:
        return 0
    }
    
    if (valueA < valueB) return ascending ? -1 : 1
    if (valueA > valueB) return ascending ? 1 : -1
    return 0
  })
  
  return sorted
}

/**
 * Filter libraries by criteria
 */
export interface LibraryFilterCriteria {
  subscription_plan?: SubscriptionPlan[]
  is_active?: boolean
  has_branches?: boolean
  search_query?: string
}

export function filterLibraries<T extends Library>(
  libraries: T[],
  criteria: LibraryFilterCriteria
): T[] {
  return libraries.filter(library => {
    // Filter by subscription plan
    if (criteria.subscription_plan && criteria.subscription_plan.length > 0) {
      if (!criteria.subscription_plan.includes(library.subscription_plan as SubscriptionPlan)) {
        return false
      }
    }
    
    // Filter by active status
    if (criteria.is_active !== undefined) {
      if (library.is_active !== criteria.is_active) {
        return false
      }
    }
    
    // Filter by having branches
    if (criteria.has_branches !== undefined) {
      const hasBranches = ((library as any).stats?.total_branches || 0) > 0
      if (hasBranches !== criteria.has_branches) {
        return false
      }
    }
    
    // Filter by search query
    if (criteria.search_query && criteria.search_query.trim() !== '') {
      const query = criteria.search_query.toLowerCase().trim()
      const searchableText = [
        library.name,
        library.description,
        library.email,
        library.address,
      ].filter(Boolean).join(' ').toLowerCase()
      
      if (!searchableText.includes(query)) {
        return false
      }
    }
    
    return true
  })
}

/**
 * Generate library color theme
 */
export function generateLibraryColorTheme(libraryName: string): {
  primary: string
  secondary: string
  accent: string
} {
  // Simple hash function to generate consistent colors
  let hash = 0
  for (let i = 0; i < libraryName.length; i++) {
    const char = libraryName.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32-bit integer
  }
  
  const hue = Math.abs(hash) % 360
  
  return {
    primary: `hsl(${hue}, 70%, 50%)`,
    secondary: `hsl(${(hue + 30) % 360}, 60%, 60%)`,
    accent: `hsl(${(hue + 60) % 360}, 80%, 40%)`,
  }
}

/**
 * Validate library email format
 */
export function isValidLibraryEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate library website URL
 */
export function isValidLibraryWebsite(url: string): boolean {
  try {
    const parsedUrl = new URL(url)
    return ['http:', 'https:'].includes(parsedUrl.protocol)
  } catch {
    return false
  }
}

/**
 * Format library created date
 */
export function formatLibraryCreatedDate(library: Library): string {
  const date = new Date(library.created_at)
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

/**
 * Get time since library creation
 */
export function getLibraryAge(library: Library): string {
  const created = new Date(library.created_at)
  const now = new Date()
  const diffInMs = now.getTime() - created.getTime()
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))
  
  if (diffInDays < 1) return 'Today'
  if (diffInDays === 1) return '1 day ago'
  if (diffInDays < 30) return `${diffInDays} days ago`
  if (diffInDays < 365) {
    const months = Math.floor(diffInDays / 30)
    return months === 1 ? '1 month ago' : `${months} months ago`
  }
  
  const years = Math.floor(diffInDays / 365)
  return years === 1 ? '1 year ago' : `${years} years ago`
}