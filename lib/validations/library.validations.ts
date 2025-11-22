/**
 * Library Validation Schemas
 * Zod schemas for library creation, updates, and validation
 */

import { z } from 'zod'

// Subscription plan enum
export const subscriptionPlanSchema = z.enum(['free', 'basic', 'premium', 'enterprise'], {
  required_error: 'Please select a subscription plan',
})

// Timezone validation (basic list of common timezones)
export const timezoneSchema = z.string().refine(
  (timezone) => {
    // Basic timezone validation - you can expand this list
    const validTimezones = [
      'UTC',
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'Europe/London',
      'Europe/Paris',
      'Europe/Berlin',
      'Asia/Tokyo',
      'Asia/Shanghai',
      'Asia/Kolkata',
      'Asia/Dubai',
      'Australia/Sydney',
      'Pacific/Auckland',
    ]
    return validTimezones.includes(timezone)
  },
  {
    message: 'Please select a valid timezone',
  }
)

// URL validation
export const urlSchema = z.string().url('Please enter a valid URL').optional().or(z.literal(''))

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

// Library creation schema
export const libraryCreateSchema = z.object({
  name: z
    .string()
    .min(2, 'Library name must be at least 2 characters')
    .max(100, 'Library name must be less than 100 characters')
    .trim(),
  
  description: z
    .string()
    .max(1000, 'Description must be less than 1000 characters')
    .optional()
    .or(z.literal('')),
  
  logo_url: urlSchema,
  
  contact_number: phoneSchema,
  
  email: emailSchema,
  
  website: urlSchema,
  
  address: z
    .string()
    .max(500, 'Address must be less than 500 characters')
    .optional()
    .or(z.literal('')),
  
  timezone: timezoneSchema.default('UTC'),
  
  subscription_plan: subscriptionPlanSchema.default('free'),
  
  is_active: z.boolean().default(true),
})

// Library update schema (all fields optional except validation rules)
export const libraryUpdateSchema = z.object({
  name: z
    .string()
    .min(2, 'Library name must be at least 2 characters')
    .max(100, 'Library name must be less than 100 characters')
    .trim()
    .optional(),
  
  description: z
    .string()
    .max(1000, 'Description must be less than 1000 characters')
    .optional()
    .or(z.literal(''))
    .optional(),
  
  logo_url: urlSchema,
  
  contact_number: phoneSchema,
  
  email: emailSchema,
  
  website: urlSchema,
  
  address: z
    .string()
    .max(500, 'Address must be less than 500 characters')
    .optional()
    .or(z.literal(''))
    .optional(),
  
  timezone: timezoneSchema.optional(),
  
  subscription_plan: subscriptionPlanSchema.optional(),
  
  is_active: z.boolean().optional(),
})

// Library search schema
export const librarySearchSchema = z.object({
  query: z
    .string()
    .min(2, 'Search query must be at least 2 characters')
    .max(100, 'Search query must be less than 100 characters')
    .trim(),
  
  limit: z
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot exceed 100')
    .default(10),
})

// Subscription plan update schema
export const subscriptionPlanUpdateSchema = z.object({
  subscription_plan: subscriptionPlanSchema,
})

// Library status update schema
export const libraryStatusUpdateSchema = z.object({
  is_active: z.boolean(),
})

// Library filter schema
export const libraryFilterSchema = z.object({
  subscription_plan: z.array(subscriptionPlanSchema).optional(),
  is_active: z.boolean().optional(),
  has_branches: z.boolean().optional(),
  search_query: z.string().optional(),
})

// Library sort schema
export const librarySortSchema = z.object({
  criteria: z.enum(['name', 'created_at', 'subscription_plan', 'total_branches', 'total_students']),
  ascending: z.boolean().default(true),
})

// Complex validation functions
export const validateLibraryData = {
  /**
   * Validate library name uniqueness (would be used with database check)
   */
  nameUniqueness: z.object({
    name: z.string(),
    excludeId: z.string().optional(),
  }),

  /**
   * Validate contact information completeness
   */
  contactCompleteness: z
    .object({
      email: emailSchema,
      contact_number: phoneSchema,
      website: urlSchema,
      address: z.string().optional(),
    })
    .refine(
      (data) => {
        // At least one contact method should be provided
        return !!(data.email || data.contact_number || data.website || data.address)
      },
      {
        message: 'Please provide at least one contact method (email, phone, website, or address)',
        path: ['contact'],
      }
    ),

  /**
   * Validate subscription downgrade
   */
  subscriptionDowngrade: z.object({
    currentPlan: subscriptionPlanSchema,
    newPlan: subscriptionPlanSchema,
    currentBranches: z.number().int().min(0),
    maxStudentsPerBranch: z.number().int().min(0),
  }),
}

// Advanced validation schema for library setup
export const librarySetupSchema = z
  .object({
    // Basic information (required)
    name: z
      .string()
      .min(2, 'Library name must be at least 2 characters')
      .max(100, 'Library name must be less than 100 characters')
      .trim(),
    
    description: z
      .string()
      .min(10, 'Description must be at least 10 characters')
      .max(1000, 'Description must be less than 1000 characters'),
    
    // Contact information (at least one required)
    email: emailSchema,
    contact_number: phoneSchema,
    website: urlSchema,
    
    // Address information
    address: z
      .string()
      .max(500, 'Address must be less than 500 characters')
      .optional(),
    
    // Settings
    timezone: timezoneSchema.default('UTC'),
    subscription_plan: subscriptionPlanSchema.default('free'),
    
    // Logo
    logo_url: urlSchema,
    
    // Status
    is_active: z.boolean().default(true),
  })
  .refine(
    (data) => {
      // At least one contact method must be provided
      return !!(data.email || data.contact_number || data.website)
    },
    {
      message: 'Please provide at least one contact method (email, phone, or website)',
      path: ['contact'],
    }
  )

// Bulk operations schemas
export const libraryBulkUpdateSchema = z.object({
  libraryIds: z.array(z.string().uuid()).min(1, 'At least one library must be selected'),
  updates: libraryUpdateSchema,
})

export const libraryBulkStatusUpdateSchema = z.object({
  libraryIds: z.array(z.string().uuid()).min(1, 'At least one library must be selected'),
  is_active: z.boolean(),
})

// Export types derived from schemas
export type LibraryCreateData = z.infer<typeof libraryCreateSchema>
export type LibraryUpdateData = z.infer<typeof libraryUpdateSchema>
export type LibrarySearchData = z.infer<typeof librarySearchSchema>
export type SubscriptionPlanUpdateData = z.infer<typeof subscriptionPlanUpdateSchema>
export type LibraryStatusUpdateData = z.infer<typeof libraryStatusUpdateSchema>
export type LibraryFilterData = z.infer<typeof libraryFilterSchema>
export type LibrarySortData = z.infer<typeof librarySortSchema>
export type LibrarySetupData = z.infer<typeof librarySetupSchema>
export type LibraryBulkUpdateData = z.infer<typeof libraryBulkUpdateSchema>
export type LibraryBulkStatusUpdateData = z.infer<typeof libraryBulkStatusUpdateSchema>

// Validation helper functions
export const validateLibraryField = {
  name: (name: string) => {
    try {
      z.string().min(2).max(100).parse(name.trim())
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid name' }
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

  website: (website: string) => {
    try {
      urlSchema.parse(website)
      return { valid: true }
    } catch (error) {
      return { valid: false, error: error instanceof z.ZodError ? error.errors[0].message : 'Invalid website URL' }
    }
  },
}

// Form validation helper
export const getLibraryFieldError = (errors: any, fieldName: string): string | undefined => {
  return errors?.[fieldName]?.message
}

// Validation helper for form data
export const validateLibraryFormData = <T>(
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