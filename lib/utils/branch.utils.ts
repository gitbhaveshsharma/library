/**
 * Branch Utilities
 * Helper functions for branch operations, QR code handling, and distance calculations
 */

import {
  BRANCH_AMENITIES,
  BRANCH_STUDENT_STATUS_LABELS,
  JOIN_METHOD_LABELS,
} from '@/lib/types/branch.types'
import type {
  Branch,
  BranchWithManager,
  BranchWithLibrary,
  BranchWithStats,
  BranchStudent,
  BranchStudentWithProfile,
  BranchStudentStatus,
  JoinMethod,
  LocationCoordinates,
  BranchDistance,
  OperatingHours,
  QRCode,
} from '@/lib/types/branch.types'

/**
 * Format branch display name
 */
export function formatBranchDisplayName(branch: Branch): string {
  return branch.name || 'Unnamed Branch'
}

/**
 * Get branch initials for avatar
 */
export function getBranchInitials(branch: Branch): string {
  const name = branch.name || 'B'
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('')
}

/**
 * Format branch address
 */
export function formatBranchAddress(branch: Branch): string | null {
  if (!branch.address) return null
  return branch.address
}

/**
 * Format branch student status for display
 */
export function formatBranchStudentStatus(status: BranchStudentStatus): string {
  return BRANCH_STUDENT_STATUS_LABELS[status] || status
}

/**
 * Format join method for display
 */
export function formatJoinMethod(method: JoinMethod): string {
  return JOIN_METHOD_LABELS[method] || method
}

/**
 * Get branch student status color
 */
export function getBranchStudentStatusColor(status: BranchStudentStatus): string {
  switch (status) {
    case 'active':
      return 'green'
    case 'blocked':
      return 'red'
    case 'pending':
      return 'yellow'
    case 'inactive':
      return 'gray'
    default:
      return 'gray'
  }
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
export function calculateDistance(
  coord1: LocationCoordinates,
  coord2: LocationCoordinates
): number {
  const R = 6371 // Earth's radius in kilometers
  const dLat = toRadians(coord2.latitude - coord1.latitude)
  const dLon = toRadians(coord2.longitude - coord1.longitude)
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coord1.latitude)) * Math.cos(toRadians(coord2.latitude)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const distance = R * c
  
  return Math.round(distance * 100) / 100 // Round to 2 decimal places
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180)
}

/**
 * Format distance for display
 */
export function formatDistance(distance: number): string {
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`
  }
  return `${distance.toFixed(1)}km`
}

/**
 * Check if branch is currently open
 */
export function isBranchCurrentlyOpen(branch: Branch): boolean {
  if (!branch.operating_hours) return true // Assume open if no hours specified
  
  const now = new Date()
  const dayName = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()
  const currentTime = now.toTimeString().slice(0, 5) // HH:MM format
  
  const daySchedule = branch.operating_hours[dayName]
  if (!daySchedule || daySchedule.closed) return false
  
  if (!daySchedule.open || !daySchedule.close) return true
  
  return currentTime >= daySchedule.open && currentTime <= daySchedule.close
}

/**
 * Get next opening time for branch
 */
export function getNextOpeningTime(branch: Branch): Date | null {
  if (!branch.operating_hours) return null
  
  const now = new Date()
  const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  
  // Check next 7 days
  for (let i = 0; i < 7; i++) {
    const checkDate = new Date(now)
    checkDate.setDate(checkDate.getDate() + i)
    
    const dayName = daysOfWeek[checkDate.getDay()]
    const daySchedule = branch.operating_hours[dayName]
    
    if (!daySchedule || daySchedule.closed || !daySchedule.open) continue
    
    const [hours, minutes] = daySchedule.open.split(':').map(Number)
    checkDate.setHours(hours, minutes, 0, 0)
    
    // If it's today, only return if the opening time is in the future
    if (i === 0 && checkDate <= now) continue
    
    return checkDate
  }
  
  return null
}

/**
 * Format operating hours for display
 */
export function formatOperatingHours(hours: OperatingHours): string {
  const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  
  const formatted: string[] = []
  
  for (const day of daysOfWeek) {
    const daySchedule = hours[day as keyof OperatingHours]
    const dayName = day.charAt(0).toUpperCase() + day.slice(1, 3)
    
    if (!daySchedule || daySchedule.closed) {
      formatted.push(`${dayName}: Closed`)
    } else if (daySchedule.open && daySchedule.close) {
      formatted.push(`${dayName}: ${daySchedule.open} - ${daySchedule.close}`)
    } else {
      formatted.push(`${dayName}: Open`)
    }
  }
  
  return formatted.join('\n')
}

/**
 * Get compact operating hours (grouped by same schedule)
 */
export function getCompactOperatingHours(hours: OperatingHours): string {
  const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  const dayAbbr = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  
  const groups: { [key: string]: string[] } = {}
  
  for (let i = 0; i < daysOfWeek.length; i++) {
    const day = daysOfWeek[i]
    const daySchedule = hours[day as keyof OperatingHours]
    
    let schedule: string
    if (!daySchedule || daySchedule.closed) {
      schedule = 'Closed'
    } else if (daySchedule.open && daySchedule.close) {
      schedule = `${daySchedule.open} - ${daySchedule.close}`
    } else {
      schedule = 'Open'
    }
    
    if (!groups[schedule]) {
      groups[schedule] = []
    }
    groups[schedule].push(dayAbbr[i])
  }
  
  const formatted = Object.entries(groups).map(([schedule, days]) => {
    if (days.length === 7) {
      return `Daily: ${schedule}`
    } else if (days.length === 1) {
      return `${days[0]}: ${schedule}`
    } else {
      // Group consecutive days
      const ranges: string[] = []
      let start = 0
      
      while (start < days.length) {
        let end = start
        const startIndex = dayAbbr.indexOf(days[start])
        
        while (end + 1 < days.length && 
               dayAbbr.indexOf(days[end + 1]) === dayAbbr.indexOf(days[end]) + 1) {
          end++
        }
        
        if (start === end) {
          ranges.push(days[start])
        } else {
          ranges.push(`${days[start]}-${days[end]}`)
        }
        
        start = end + 1
      }
      
      return `${ranges.join(', ')}: ${schedule}`
    }
  })
  
  return formatted.join('; ')
}

/**
 * Validate operating hours format
 */
export function validateOperatingHours(hours: any): boolean {
  if (!hours || typeof hours !== 'object') return false
  
  const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
  
  for (const [day, schedule] of Object.entries(hours)) {
    if (!validDays.includes(day.toLowerCase())) {
      return false
    }
    
    if (typeof schedule !== 'object' || !schedule) {
      continue
    }
    
    const typedSchedule = schedule as any
    
    if (typedSchedule.closed === true) {
      continue
    }
    
    if (!typedSchedule.open || !typedSchedule.close) {
      return false
    }
    
    if (!timeRegex.test(typedSchedule.open) || !timeRegex.test(typedSchedule.close)) {
      return false
    }
    
    // Check if open time is before close time
    const [openHour, openMin] = typedSchedule.open.split(':').map(Number)
    const [closeHour, closeMin] = typedSchedule.close.split(':').map(Number)
    
    const openMinutes = openHour * 60 + openMin
    const closeMinutes = closeHour * 60 + closeMin
    
    if (openMinutes >= closeMinutes) {
      return false
    }
  }
  
  return true
}

/**
 * Get branch capacity utilization
 */
export interface BranchCapacityInfo {
  current: number
  capacity: number | null
  percentage: number | null
  isNearCapacity: boolean
  isFull: boolean
}

export function getBranchCapacityInfo(branch: BranchWithStats): BranchCapacityInfo {
  const current = branch.stats?.total_students || 0
  const capacity = branch.capacity
  
  if (!capacity) {
    return {
      current,
      capacity: null,
      percentage: null,
      isNearCapacity: false,
      isFull: false,
    }
  }
  
  const percentage = (current / capacity) * 100
  
  return {
    current,
    capacity,
    percentage,
    isNearCapacity: percentage >= 80,
    isFull: current >= capacity,
  }
}

/**
 * Sort branches by criteria
 */
export type BranchSortCriteria = 'name' | 'created_at' | 'total_students' | 'active_sessions' | 'distance'

export function sortBranches<T extends Branch>(
  branches: T[],
  criteria: BranchSortCriteria,
  ascending = true
): T[] {
  const sorted = [...branches].sort((a, b) => {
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
      case 'total_students':
        valueA = (a as any).stats?.total_students || 0
        valueB = (b as any).stats?.total_students || 0
        break
      case 'active_sessions':
        valueA = (a as any).stats?.active_sessions || 0
        valueB = (b as any).stats?.active_sessions || 0
        break
      case 'distance':
        valueA = (a as any).distance || 0
        valueB = (b as any).distance || 0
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
 * Filter branches by criteria
 */
export interface BranchFilterCriteria {
  is_active?: boolean
  has_manager?: boolean
  has_students?: boolean
  amenities?: string[]
  search_query?: string
  max_distance?: number
}

export function filterBranches<T extends Branch>(
  branches: T[],
  criteria: BranchFilterCriteria
): T[] {
  return branches.filter(branch => {
    // Filter by active status
    if (criteria.is_active !== undefined) {
      if (branch.is_active !== criteria.is_active) {
        return false
      }
    }
    
    // Filter by having manager
    if (criteria.has_manager !== undefined) {
      const hasManager = !!branch.manager_id
      if (hasManager !== criteria.has_manager) {
        return false
      }
    }
    
    // Filter by having students
    if (criteria.has_students !== undefined) {
      const hasStudents = ((branch as any).stats?.total_students || 0) > 0
      if (hasStudents !== criteria.has_students) {
        return false
      }
    }
    
    // Filter by amenities
    if (criteria.amenities && criteria.amenities.length > 0) {
      const branchAmenities = branch.amenities || []
      const hasRequiredAmenities = criteria.amenities.every(amenity =>
        branchAmenities.includes(amenity)
      )
      if (!hasRequiredAmenities) {
        return false
      }
    }
    
    // Filter by distance
    if (criteria.max_distance !== undefined) {
      const distance = (branch as any).distance
      if (distance !== undefined && distance > criteria.max_distance) {
        return false
      }
    }
    
    // Filter by search query
    if (criteria.search_query && criteria.search_query.trim() !== '') {
      const query = criteria.search_query.toLowerCase().trim()
      const searchableText = [
        branch.name,
        branch.description,
        branch.address,
        ...(branch.amenities || []),
      ].filter(Boolean).join(' ').toLowerCase()
      
      if (!searchableText.includes(query)) {
        return false
      }
    }
    
    return true
  })
}

/**
 * Generate QR code data for branch
 */
export function generateBranchQRData(branch: Branch): string {
  return `STUDYLIB_${branch.id}_${Date.now()}`
}

/**
 * Parse QR code data
 */
export interface ParsedQRData {
  isValid: boolean
  branchId?: string
  timestamp?: number
}

export function parseQRCodeData(qrData: string): ParsedQRData {
  const parts = qrData.split('_')
  
  if (parts.length !== 3 || parts[0] !== 'STUDYLIB') {
    return { isValid: false }
  }
  
  const branchId = parts[1]
  const timestamp = parseInt(parts[2], 10)
  
  if (!branchId || isNaN(timestamp)) {
    return { isValid: false }
  }
  
  return {
    isValid: true,
    branchId,
    timestamp,
  }
}

/**
 * Get branch amenities with icons
 */
export interface BranchAmenityInfo {
  name: string
  icon: string
  category: 'connectivity' | 'facilities' | 'services' | 'accessibility'
}

export function getBranchAmenityInfo(amenity: string): BranchAmenityInfo {
  const amenityMap: Record<string, BranchAmenityInfo> = {
    'WiFi': { name: 'WiFi', icon: '📶', category: 'connectivity' },
    'Parking': { name: 'Parking', icon: '🅿️', category: 'facilities' },
    'Cafe': { name: 'Cafe', icon: '☕', category: 'services' },
    'Study Rooms': { name: 'Study Rooms', icon: '📚', category: 'facilities' },
    'Computer Lab': { name: 'Computer Lab', icon: '💻', category: 'facilities' },
    'Library': { name: 'Library', icon: '📖', category: 'facilities' },
    'Air Conditioning': { name: 'Air Conditioning', icon: '❄️', category: 'facilities' },
    'Restrooms': { name: 'Restrooms', icon: '🚻', category: 'facilities' },
    'Security': { name: 'Security', icon: '🔒', category: 'services' },
    'Wheelchair Access': { name: 'Wheelchair Access', icon: '♿', category: 'accessibility' },
    'Prayer Room': { name: 'Prayer Room', icon: '🕌', category: 'facilities' },
    'Lockers': { name: 'Lockers', icon: '🔐', category: 'facilities' },
    'Printing Services': { name: 'Printing Services', icon: '🖨️', category: 'services' },
    'Vending Machines': { name: 'Vending Machines', icon: '🥤', category: 'services' },
    'Kids Section': { name: 'Kids Section', icon: '🧸', category: 'facilities' },
  }
  
  return amenityMap[amenity] || { 
    name: amenity, 
    icon: '🏢', 
    category: 'facilities' 
  }
}

/**
 * Format branch created date
 */
export function formatBranchCreatedDate(branch: Branch): string {
  const date = new Date(branch.created_at)
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

/**
 * Get time since branch creation
 */
export function getBranchAge(branch: Branch): string {
  const created = new Date(branch.created_at)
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

/**
 * Generate branch color theme based on name
 */
export function generateBranchColorTheme(branchName: string): {
  primary: string
  secondary: string
  accent: string
} {
  // Simple hash function to generate consistent colors
  let hash = 0
  for (let i = 0; i < branchName.length; i++) {
    const char = branchName.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32-bit integer
  }
  
  const hue = Math.abs(hash) % 360
  
  return {
    primary: `hsl(${hue}, 65%, 45%)`,
    secondary: `hsl(${(hue + 40) % 360}, 55%, 55%)`,
    accent: `hsl(${(hue + 80) % 360}, 75%, 35%)`,
  }
}