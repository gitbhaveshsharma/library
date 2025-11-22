// Type definitions for the library management system
export interface User {
  id: string
  fullName: string
  email: string
  role: "SA" | "A" | "M" | "S" // Super Admin, Admin, Manager, Student
  avatar?: string
}

export interface Library {
  id: string
  ownerId: string
  name: string
  description?: string
  logoUrl?: string
  contactNumber?: string
  email?: string
  website?: string
  address?: string
  subscriptionPlan: "free" | "basic" | "premium" | "enterprise"
  isActive: boolean
  createdAt: Date
}

export interface Branch {
  id: string
  libraryId: string
  managerId?: string
  name: string
  description?: string
  address?: string
  wifiSsid?: string
  wifiPassword?: string
  qrCodeData?: string
  capacity?: number
  amenities?: string[]
  isActive: boolean
  operatingHours?: Record<string, any>
  createdAt: Date
}

export interface BranchStudent {
  id: string
  branchId: string
  studentId: string
  studentName: string
  studentEmail: string
  joinedAt: Date
  status: "active" | "blocked" | "pending" | "inactive"
}

export interface BranchManager {
  id: string
  name: string
  email: string
  phone?: string
  avatar?: string
}

export interface Notification {
  id: string
  libraryId: string
  title: string
  message: string
  type: "info" | "warning" | "success" | "error"
  targetAudience: "all" | "students" | "managers" | "specific"
  targetBranches?: string[]
  sentAt: Date
  readCount: number
  totalRecipients: number
  isActive: boolean
}

export interface Session {
  id: string
  branchId: string
  studentId: string
  studentName: string
  studentEmail: string
  startTime: Date
  endTime?: Date
  duration?: number // in minutes
  status: "active" | "completed" | "warning"
  warningCount: number
  notes?: string
}

export interface Student {
  id: string
  branchId: string
  studentId: string
  studentName: string
  studentEmail: string
  joinedAt: Date
  status: "active" | "blocked" | "pending" | "inactive"
  totalSessions: number
  totalDuration: number // in minutes
  lastSessionDate?: Date
}

export interface SessionAnalytics {
  date: Date
  totalSessions: number
  totalStudents: number
  totalDurationMinutes: number
  avgSessionDuration: number
}
