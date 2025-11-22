import { z } from "zod"

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

export const otpSchema = z.object({
  email: z.string().email("Invalid email address"),
})

export const otpVerificationSchema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits").regex(/^\d+$/, "OTP must contain only numbers"),
})

export const librarySetupSchema = z.object({
  name: z.string().min(2, "Library name must be at least 2 characters").max(100),
  description: z.string().max(500).optional(),
  contactNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number")
    .optional()
    .or(z.literal("")),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  address: z.string().max(200).optional(),
  subscriptionPlan: z.enum(["free", "basic", "premium", "enterprise"]).default("free"),
})

export const branchSchema = z.object({
  name: z.string().min(2, "Branch name must be at least 2 characters").max(100),
  description: z.string().max(500).optional(),
  address: z.string().max(200).optional(),
  wifiSsid: z.string().max(100).optional(),
  wifiPassword: z.string().max(100).optional(),
  qrCodeData: z.string().optional(),
  capacity: z.number().int().positive("Capacity must be a positive number").optional(),
  managerId: z.string().uuid("Invalid manager ID").optional(),
  amenities: z.array(z.string()).optional(),
  isActive: z.boolean().default(true),
  operatingHours: z.record(z.any()).optional(),
})

export const managerSchema = z.object({
  name: z.string().min(2, "Manager name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number")
    .optional()
    .or(z.literal("")),
})

export const sessionActionSchema = z.object({
  sessionId: z.string().uuid("Invalid session ID"),
  action: z.enum(["stop", "warning"]),
  reason: z.string().optional(),
})

export const studentActionSchema = z.object({
  studentId: z.string().uuid("Invalid student ID"),
  action: z.enum(["approve", "block", "remove"]),
  reason: z.string().optional(),
})

export type LoginInput = z.infer<typeof loginSchema>
export type LibrarySetupInput = z.infer<typeof librarySetupSchema>
export type BranchInput = z.infer<typeof branchSchema>
export type ManagerInput = z.infer<typeof managerSchema>
export type SessionActionInput = z.infer<typeof sessionActionSchema>
export type StudentActionInput = z.infer<typeof studentActionSchema>
