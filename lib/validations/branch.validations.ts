/**
 * Branch Validation Schemas
 * Zod schemas for branch creation, updates, and student management validation
 */

import { z } from 'zod'

// Day of week enum
export const dayOfWeekSchema = z.enum(
  ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  {
    required_error: 'Please select a valid day of the week',
  }
)

// Time format validation (HH:MM)
export const timeSchema = z
  .string()
  .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Time must be in HH:MM format (24-hour)')

// Coordinates validation
export const coordinatesSchema = z.object({
  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
})

// Operating hours schema
export const operatingHoursSchema = z.object({
  monday: z.object({
    open: timeSchema,
    close: timeSchema,
    is_closed: z.boolean().default(false),
  }).optional(),
  tuesday: z.object({
    open: timeSchema,
    close: timeSchema,
    is_closed: z.boolean().default(false),
  }).optional(),
  wednesday: z.object({
    open: timeSchema,
    close: timeSchema,
    is_closed: z.boolean().default(false),
  }).optional(),
  thursday: z.object({
    open: timeSchema,
    close: timeSchema,
    is_closed: z.boolean().default(false),
  }).optional(),
  friday: z.object({
    open: timeSchema,
    close: timeSchema,
    is_closed: z.boolean().default(false),
  }).optional(),
  saturday: z.object({
    open: timeSchema,
    close: timeSchema,
    is_closed: z.boolean().default(false),
  }).optional(),
  sunday: z.object({
    open: timeSchema,
    close: timeSchema,
    is_closed: z.boolean().default(false),
  }).optional(),
}).refine(
  (hours) => {
    // Validate that opening time is before closing time for each day
    for (const [day, schedule] of Object.entries(hours)) {
      if (schedule && !schedule.is_closed) {
        const openTime = new Date(`1970-01-01T${schedule.open}:00`)
        const closeTime = new Date(`1970-01-01T${schedule.close}:00`)
        if (openTime >= closeTime) {
          return false
        }
      }
    }
    return true
  },
  {
    message: 'Opening time must be before closing time for all days',
  }
)

// Branch status enum
export const branchStatusSchema = z.enum(['active', 'inactive', 'maintenance'], {
  required_error: 'Please select a branch status',
})

// Phone number validation (international format)
export const phoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{1,14}$/, 'Please enter a valid phone number with country code')
  .optional()
  .or(z.literal(''))

// Email validation
export const emailSchema = z
  .string()
  .email('Please enter a valid email address')
  .optional()
  .or(z.literal(''))

// Branch creation schema
export const branchCreateSchema = z.object({
  library_id: z.string().uuid('Invalid library ID'),
  
  name: z
    .string()
    .min(2, 'Branch name must be at least 2 characters')
    .max(100, 'Branch name must be less than 100 characters')
    .trim(),
  
  address: z
    .string()
    .min(5, 'Address must be at least 5 characters')
    .max(500, 'Address must be less than 500 characters')
    .trim(),
  
  location: coordinatesSchema.optional(),
  
  contact_number: phoneSchema,
  
  email: emailSchema,
  
  manager_name: z
    .string()
    .min(2, 'Manager name must be at least 2 characters')
    .max(100, 'Manager name must be less than 100 characters')
    .trim()
    .optional()
    .or(z.literal('')),
  
  manager_email: emailSchema,
  
  manager_phone: phoneSchema,
  
  capacity: z
    .number()
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(10000, 'Capacity cannot exceed 10,000'),
  
  operating_hours: operatingHoursSchema.optional(),
  
  status: branchStatusSchema.default('active'),
  
  is_active: z.boolean().default(true),
})

// Branch update schema
export const branchUpdateSchema = z.object({
  name: z
    .string()
    .min(2, 'Branch name must be at least 2 characters')
    .max(100, 'Branch name must be less than 100 characters')
    .trim()
    .optional(),
  
  address: z
    .string()
    .min(5, 'Address must be at least 5 characters')
    .max(500, 'Address must be less than 500 characters')
    .trim()
    .optional(),
  
  location: coordinatesSchema.optional(),
  
  contact_number: phoneSchema,
  
  email: emailSchema,
  
  manager_name: z
    .string()
    .min(2, 'Manager name must be at least 2 characters')
    .max(100, 'Manager name must be less than 100 characters')
    .trim()
    .optional()
    .or(z.literal(''))
    .optional(),
  
  manager_email: emailSchema,
  
  manager_phone: phoneSchema,
  
  capacity: z
    .number()
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(10000, 'Capacity cannot exceed 10,000')
    .optional(),
  
  operating_hours: operatingHoursSchema.optional(),
  
  status: branchStatusSchema.optional(),
  
  is_active: z.boolean().optional(),
})

// Student add to branch schema
export const addStudentToBranchSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID'),
  student_id: z.string().uuid('Invalid student ID'),
  student_name: z
    .string()
    .min(2, 'Student name must be at least 2 characters')
    .max(100, 'Student name must be less than 100 characters')
    .trim(),
  student_email: z.string().email('Please enter a valid email address'),
  student_phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Please enter a valid phone number')
    .optional()
    .or(z.literal('')),
  joined_at: z.date().optional(),
})

// Remove student from branch schema
export const removeStudentFromBranchSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID'),
  student_id: z.string().uuid('Invalid student ID'),
})

// QR code generation schema
export const qrCodeGenerateSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID'),
  expires_at: z.date().min(new Date(), 'Expiration date must be in the future').optional(),
})

// QR code join schema
export const qrCodeJoinSchema = z.object({
  qr_code: z
    .string()
    .min(1, 'QR code is required')
    .max(500, 'QR code is too long'),
  student_id: z.string().uuid('Invalid student ID'),
  student_name: z
    .string()
    .min(2, 'Student name must be at least 2 characters')
    .max(100, 'Student name must be less than 100 characters')
    .trim(),
  student_email: z.string().email('Please enter a valid email address'),
  student_phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Please enter a valid phone number')
    .optional(),
})

// Branch search schema
export const branchSearchSchema = z.object({
  query: z
    .string()
    .min(2, 'Search query must be at least 2 characters')
    .max(100, 'Search query must be less than 100 characters')
    .trim(),
  library_id: z.string().uuid('Invalid library ID').optional(),
  limit: z
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot exceed 100')
    .default(10),
})

// Branch location search schema
export const branchLocationSearchSchema = z.object({
  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
  radius_km: z
    .number()
    .min(0.1, 'Radius must be at least 0.1 km')
    .max(100, 'Radius cannot exceed 100 km')
    .default(10),
  library_id: z.string().uuid('Invalid library ID').optional(),
})

// Branch filter schema
export const branchFilterSchema = z.object({
  library_id: z.string().uuid('Invalid library ID').optional(),
  status: z.array(branchStatusSchema).optional(),
  is_active: z.boolean().optional(),
  has_students: z.boolean().optional(),
  min_capacity: z.number().int().min(0).optional(),
  max_capacity: z.number().int().min(0).optional(),
  search_query: z.string().optional(),
})

// Branch sort schema
export const branchSortSchema = z.object({
  criteria: z.enum(['name', 'created_at', 'capacity', 'student_count', 'status']),
  ascending: z.boolean().default(true),
})

// Operating hours update schema
export const operatingHoursUpdateSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID'),
  operating_hours: operatingHoursSchema,
})

// Branch capacity update schema
export const branchCapacityUpdateSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID'),
  capacity: z
    .number()
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(10000, 'Capacity cannot exceed 10,000'),
})

// Branch status update schema
export const branchStatusUpdateSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID'),
  status: branchStatusSchema,
})

// Complex validation functions
export const validateBranchData = {
  /**
   * Validate branch name uniqueness within library
   */
  nameUniqueness: z.object({
    name: z.string(),
    library_id: z.string().uuid(),
    excludeId: z.string().optional(),
  }),

  /**
   * Validate manager information completeness
   */
  managerInfo: z
    .object({
      manager_name: z.string().optional(),
      manager_email: emailSchema,
      manager_phone: phoneSchema,
    })
    .refine(
      (data) => {
        // If manager name is provided, at least one contact method should be provided
        if (data.manager_name && data.manager_name.trim()) {
          return !!(data.manager_email || data.manager_phone)
        }
        return true
      },
      {
        message: 'Please provide manager email or phone when manager name is specified',
        path: ['manager_contact'],
      }
    ),

  /**
   * Validate capacity vs current students
   */
  capacityCheck: z.object({
    new_capacity: z.number().int().min(1),
    current_students: z.number().int().min(0),
  }).refine(
    (data) => data.new_capacity >= data.current_students,
    {
      message: 'New capacity cannot be less than current number of students',
      path: ['capacity'],
    }
  ),

  /**
   * Validate operating hours consistency
   */
  operatingHoursConsistency: operatingHoursSchema.refine(
    (hours) => {
      const daysWithHours = Object.values(hours).filter(day => day && !day.is_closed)
      return daysWithHours.length > 0
    },
    {
      message: 'At least one day must have operating hours',
    }
  ),
}

// Bulk operations schemas
export const branchBulkUpdateSchema = z.object({
  branchIds: z.array(z.string().uuid()).min(1, 'At least one branch must be selected'),
  updates: branchUpdateSchema,
})

export const branchBulkStatusUpdateSchema = z.object({
  branchIds: z.array(z.string().uuid()).min(1, 'At least one branch must be selected'),
  status: branchStatusSchema,
})

export const branchBulkCapacityUpdateSchema = z.object({
  branchIds: z.array(z.string().uuid()).min(1, 'At least one branch must be selected'),
  capacity: z
    .number()
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(10000, 'Capacity cannot exceed 10,000'),
})

// Student management bulk operations
export const studentBulkAddSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID'),
  students: z.array(z.object({
    student_id: z.string().uuid('Invalid student ID'),
    student_name: z
      .string()
      .min(2, 'Student name must be at least 2 characters')
      .max(100, 'Student name must be less than 100 characters')
      .trim(),
    student_email: z.string().email('Please enter a valid email address'),
    student_phone: phoneSchema,
  })).min(1, 'At least one student must be provided'),
})

export const studentBulkRemoveSchema = z.object({
  branch_id: z.string().uuid('Invalid branch ID'),
  student_ids: z.array(z.string().uuid()).min(1, 'At least one student must be selected'),
})

// Export types derived from schemas
export type BranchCreateData = z.infer<typeof branchCreateSchema>
export type BranchUpdateData = z.infer<typeof branchUpdateSchema>
export type AddStudentToBranchData = z.infer<typeof addStudentToBranchSchema>
export type RemoveStudentFromBranchData = z.infer<typeof removeStudentFromBranchSchema>
export type QRCodeGenerateData = z.infer<typeof qrCodeGenerateSchema>
export type QRCodeJoinData = z.infer<typeof qrCodeJoinSchema>
export type BranchSearchData = z.infer<typeof branchSearchSchema>
export type BranchLocationSearchData = z.infer<typeof branchLocationSearchSchema>
export type BranchFilterData = z.infer<typeof branchFilterSchema>
export type BranchSortData = z.infer<typeof branchSortSchema>
export type OperatingHoursUpdateData = z.infer<typeof operatingHoursUpdateSchema>
export type BranchCapacityUpdateData = z.infer<typeof branchCapacityUpdateSchema>
export type BranchStatusUpdateData = z.infer<typeof branchStatusUpdateSchema>
export type BranchBulkUpdateData = z.infer<typeof branchBulkUpdateSchema>
export type StudentBulkAddData = z.infer<typeof studentBulkAddSchema>
export type StudentBulkRemoveData = z.infer<typeof studentBulkRemoveSchema>

// Validation helper functions
export const validateBranchField = {
  name: (name: string) => {
    try {
      z.string().min(2).max(100).parse(name.trim())
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid name' }
    }
  },

  address: (address: string) => {
    try {
      z.string().min(5).max(500).parse(address.trim())
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid address' }
    }
  },

  capacity: (capacity: number) => {
    try {
      z.number().int().min(1).max(10000).parse(capacity)
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid capacity' }
    }
  },

  coordinates: (lat: number, lng: number) => {
    try {
      coordinatesSchema.parse({ latitude: lat, longitude: lng })
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid coordinates' }
    }
  },

  time: (time: string) => {
    try {
      timeSchema.parse(time)
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid time format' }
    }
  },

  email: (email: string) => {
    try {
      emailSchema.parse(email)
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid email' }
    }
  },

  phone: (phone: string) => {
    try {
      phoneSchema.parse(phone)
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid phone' }
    }
  },
}

// Form validation helper
export const getBranchFieldError = (errors: any, fieldName: string): string | undefined => {
  return errors?.[fieldName]?.message
}

// Validation helper for form data
export const validateBranchFormData = <T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: z.ZodError } => {
  const result = schema.safeParse(data)

  if (result.success) {
    return { success: true, data: result.data }
  } else {
    return { success: false, errors: result.error }
  }
}

// Helper function to validate QR code format
export const validateQRCodeFormat = (qrCode: string): boolean => {
  try {
    const parsed = JSON.parse(qrCode)
    return !!(
      parsed.branchId &&
      parsed.libraryId &&
      parsed.branchName &&
      parsed.timestamp
    )
  } catch {
    return false
  }
}

// Helper function to validate operating hours for a specific day
export const validateDayOperatingHours = (day: string, hours: any): boolean => {
  if (!hours || hours.is_closed) return true
  
  try {
    const openTime = new Date(`1970-01-01T${hours.open}:00`)
    const closeTime = new Date(`1970-01-01T${hours.close}:00`)
    return openTime < closeTime
  } catch {
    return false
  }
}