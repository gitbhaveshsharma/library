/**
 * Branch Types  
 * Matches the database schema from 001_initial_schema.sql
 */

export type BranchStudentStatus = 'active' | 'blocked' | 'pending' | 'inactive'
export type JoinMethod = 'qr' | 'manager' | 'owner' | 'admin'

export interface Branch {
  id: string
  library_id: string
  manager_id: string | null
  name: string
  description: string | null
  address: string | null
  wifi_ssid: string | null
  wifi_password: string | null
  qr_code_data: string | null
  location: {
    type: 'Point'
    coordinates: [number, number] // [longitude, latitude]
  } | null
  capacity: number | null
  operating_hours: Record<string, any> | null
  amenities: string[] | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface BranchCreateInput {
  library_id: string
  manager_id?: string | null
  name: string
  description?: string | null
  address?: string | null
  wifi_ssid?: string | null
  wifi_password?: string | null
  location?: {
    type: 'Point'
    coordinates: [number, number]
  } | null
  capacity?: number | null
  operating_hours?: Record<string, any> | null
  amenities?: string[] | null
  is_active?: boolean
}

export interface BranchUpdateInput {
  manager_id?: string | null
  name?: string
  description?: string | null
  address?: string | null
  wifi_ssid?: string | null
  wifi_password?: string | null
  location?: {
    type: 'Point'
    coordinates: [number, number]
  } | null
  capacity?: number | null
  operating_hours?: Record<string, any> | null
  amenities?: string[] | null
  is_active?: boolean
}

export interface BranchStudent {
  id: string
  branch_id: string
  student_id: string
  joined_at: string
  joined_by: JoinMethod
  status: BranchStudentStatus
  approved_by: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface BranchStudentCreateInput {
  branch_id: string
  student_id: string
  joined_by: JoinMethod
  status?: BranchStudentStatus
  approved_by?: string | null
  notes?: string | null
}

export interface BranchStudentUpdateInput {
  status?: BranchStudentStatus
  approved_by?: string | null
  notes?: string | null
}

export interface BranchWithManager extends Branch {
  manager?: {
    id: string
    full_name: string
    email: string | null
    phone: string | null
    avatar_url: string | null
  } | null
}

export interface BranchWithLibrary extends Branch {
  library?: {
    id: string
    name: string
    subscription_plan: string
    owner_id: string
  } | null
}

export interface BranchWithStats extends Branch {
  stats?: {
    total_students: number
    active_students: number
    pending_students: number
    active_sessions: number
    sessions_today: number
    total_duration_today: number
  } | null
}

export interface BranchStudentWithProfile extends BranchStudent {
  student?: {
    id: string
    full_name: string
    email: string | null
    phone: string | null
    avatar_url: string | null
  } | null
}

// Operating hours interface
export interface OperatingHours {
  monday?: { open: string; close: string; closed?: boolean }
  tuesday?: { open: string; close: string; closed?: boolean }
  wednesday?: { open: string; close: string; closed?: boolean }
  thursday?: { open: string; close: string; closed?: boolean }
  friday?: { open: string; close: string; closed?: boolean }
  saturday?: { open: string; close: string; closed?: boolean }
  sunday?: { open: string; close: string; closed?: boolean }
}

// QR Code related types
export interface QRCode {
  id: string
  branch_id: string
  code_data: string
  scans_count: number
  last_scanned_at: string | null
  is_active: boolean
  expires_at: string | null
  created_at: string
}

// Branch amenities
export const BRANCH_AMENITIES = [
  'WiFi',
  'Parking',
  'Cafe',
  'Study Rooms',
  'Computer Lab',
  'Library',
  'Air Conditioning',
  'Restrooms',
  'Security',
  'Wheelchair Access',
  'Prayer Room',
  'Lockers',
  'Printing Services',
  'Vending Machines',
  'Kids Section',
] as const

export type BranchAmenity = typeof BRANCH_AMENITIES[number]

// Status helpers
export const BRANCH_STUDENT_STATUS_LABELS: Record<BranchStudentStatus, string> = {
  active: 'Active',
  blocked: 'Blocked',
  pending: 'Pending Approval',
  inactive: 'Inactive',
}

export const JOIN_METHOD_LABELS: Record<JoinMethod, string> = {
  qr: 'QR Code',
  manager: 'Added by Manager',
  owner: 'Added by Owner',
  admin: 'Added by Admin',
}

// Status colors
export const getBranchStudentStatusColor = (status: BranchStudentStatus): string => {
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

// Location helpers
export interface LocationCoordinates {
  latitude: number
  longitude: number
}

export const formatCoordinates = (location: Branch['location']): LocationCoordinates | null => {
  if (!location?.coordinates) return null
  return {
    latitude: location.coordinates[1],
    longitude: location.coordinates[0],
  }
}

export const createLocationFromCoordinates = (lat: number, lng: number): Branch['location'] => ({
  type: 'Point',
  coordinates: [lng, lat], // PostGIS format: [longitude, latitude]
})

// Distance calculation helper type
export interface BranchDistance extends Branch {
  distance?: number // in kilometers
}