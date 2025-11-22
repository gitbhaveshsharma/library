/**
 * Library Service
 * Business logic layer for library operations
 */

import { libraryRepository } from '@/lib/repositories/library.repository'
import {
  SUBSCRIPTION_LIMITS,
} from '@/lib/types/library.types'
import type {
  Library,
  LibraryCreateInput,
  LibraryUpdateInput,
  LibraryWithOwner,
  LibraryWithBranches,
  LibraryWithStats,
  SubscriptionPlan,
} from '@/lib/types/library.types'

export interface ServiceResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export class LibraryService {
  /**
   * Get library by ID
   */
  async getLibraryById(id: string): Promise<ServiceResponse<Library>> {
    try {
      const library = await libraryRepository.getById(id)

      if (!library) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      if (!library.is_active) {
        return {
          success: false,
          error: 'Library is inactive',
        }
      }

      return {
        success: true,
        data: library,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error getting library by ID:', error)
      return {
        success: false,
        error: 'Failed to fetch library',
      }
    }
  }

  /**
   * Get library by owner ID
   */
  async getLibraryByOwnerId(ownerId: string): Promise<ServiceResponse<Library>> {
    try {
      const library = await libraryRepository.getByOwnerId(ownerId)

      if (!library) {
        return {
          success: false,
          error: 'Library not found for this owner',
        }
      }

      if (!library.is_active) {
        return {
          success: false,
          error: 'Library is inactive',
        }
      }

      return {
        success: true,
        data: library,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error getting library by owner:', error)
      return {
        success: false,
        error: 'Failed to fetch library',
      }
    }
  }

  /**
   * Get library with owner information
   */
  async getLibraryWithOwner(id: string): Promise<ServiceResponse<LibraryWithOwner>> {
    try {
      const library = await libraryRepository.getWithOwner(id)

      if (!library) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      return {
        success: true,
        data: library,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error getting library with owner:', error)
      return {
        success: false,
        error: 'Failed to fetch library data',
      }
    }
  }

  /**
   * Get library with branches
   */
  async getLibraryWithBranches(id: string): Promise<ServiceResponse<LibraryWithBranches>> {
    try {
      const library = await libraryRepository.getWithBranches(id)

      if (!library) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      return {
        success: true,
        data: library,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error getting library with branches:', error)
      return {
        success: false,
        error: 'Failed to fetch library data',
      }
    }
  }

  /**
   * Get library with statistics
   */
  async getLibraryWithStats(id: string): Promise<ServiceResponse<LibraryWithStats>> {
    try {
      const library = await libraryRepository.getWithStats(id)

      if (!library) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      return {
        success: true,
        data: library,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error getting library with stats:', error)
      return {
        success: false,
        error: 'Failed to fetch library statistics',
      }
    }
  }

  /**
   * Create new library
   */
  async createLibrary(input: LibraryCreateInput): Promise<ServiceResponse<Library>> {
    try {
      // Validate required fields
      if (!input.name || input.name.trim() === '') {
        return {
          success: false,
          error: 'Library name is required',
        }
      }

      if (!input.owner_id) {
        return {
          success: false,
          error: 'Owner ID is required',
        }
      }

      // Check if owner already has a library
      const existingLibrary = await libraryRepository.getByOwnerId(input.owner_id)
      if (existingLibrary) {
        return {
          success: false,
          error: 'Owner already has a library',
        }
      }

      // Check if library name already exists
      const nameExists = await libraryRepository.nameExists(input.name)
      if (nameExists) {
        return {
          success: false,
          error: 'A library with this name already exists',
        }
      }

      // Validate email format if provided
      if (input.email && !this.isValidEmail(input.email)) {
        return {
          success: false,
          error: 'Invalid email format',
        }
      }

      // Validate website URL if provided
      if (input.website && !this.isValidUrl(input.website)) {
        return {
          success: false,
          error: 'Invalid website URL format',
        }
      }

      // Create the library
      const library = await libraryRepository.create({
        ...input,
        name: input.name.trim(),
        timezone: input.timezone || 'UTC',
        subscription_plan: input.subscription_plan || 'free',
        is_active: input.is_active !== false,
      })

      return {
        success: true,
        data: library,
        message: 'Library created successfully',
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error creating library:', error)
      return {
        success: false,
        error: 'Failed to create library',
      }
    }
  }

  /**
   * Update library
   */
  async updateLibrary(id: string, input: LibraryUpdateInput): Promise<ServiceResponse<Library>> {
    try {
      // Validate library exists
      const existingLibrary = await libraryRepository.getById(id)
      if (!existingLibrary) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      // Validate name uniqueness if name is being updated
      if (input.name && input.name !== existingLibrary.name) {
        const nameExists = await libraryRepository.nameExists(input.name, id)
        if (nameExists) {
          return {
            success: false,
            error: 'A library with this name already exists',
          }
        }
      }

      // Validate email format if provided
      if (input.email && !this.isValidEmail(input.email)) {
        return {
          success: false,
          error: 'Invalid email format',
        }
      }

      // Validate website URL if provided
      if (input.website && !this.isValidUrl(input.website)) {
        return {
          success: false,
          error: 'Invalid website URL format',
        }
      }

      // Prepare updates
      const updates: LibraryUpdateInput = { ...input }
      if (updates.name) {
        updates.name = updates.name.trim()
      }

      const updatedLibrary = await libraryRepository.update(id, updates)

      return {
        success: true,
        data: updatedLibrary,
        message: 'Library updated successfully',
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error updating library:', error)
      return {
        success: false,
        error: 'Failed to update library',
      }
    }
  }

  /**
   * Delete library (soft delete)
   */
  async deleteLibrary(id: string): Promise<ServiceResponse<void>> {
    try {
      const library = await libraryRepository.getById(id)
      if (!library) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      await libraryRepository.delete(id)

      return {
        success: true,
        message: 'Library deleted successfully',
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error deleting library:', error)
      return {
        success: false,
        error: 'Failed to delete library',
      }
    }
  }

  /**
   * Update subscription plan
   */
  async updateSubscriptionPlan(id: string, plan: SubscriptionPlan): Promise<ServiceResponse<Library>> {
    try {
      const library = await libraryRepository.getById(id)
      if (!library) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      // Check if downgrading and validate current usage
      if (this.isDowngrade(library.subscription_plan, plan)) {
        const validation = await this.validateSubscriptionDowngrade(id, plan)
        if (!validation.success) {
          return {
            success: false,
            error: validation.error,
          }
        }
      }

      const updatedLibrary = await libraryRepository.updateSubscriptionPlan(id, plan)

      return {
        success: true,
        data: updatedLibrary,
        message: 'Subscription plan updated successfully',
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error updating subscription plan:', error)
      return {
        success: false,
        error: 'Failed to update subscription plan',
      }
    }
  }

  /**
   * Set library active status
   */
  async setActiveStatus(id: string, isActive: boolean): Promise<ServiceResponse<Library>> {
    try {
      const library = await libraryRepository.setActiveStatus(id, isActive)

      return {
        success: true,
        data: library,
        message: `Library ${isActive ? 'activated' : 'deactivated'} successfully`,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error updating library status:', error)
      return {
        success: false,
        error: 'Failed to update library status',
      }
    }
  }

  /**
   * Search libraries by name
   */
  async searchLibraries(query: string, limit = 10): Promise<ServiceResponse<Library[]>> {
    try {
      if (!query || query.trim().length < 2) {
        return {
          success: false,
          error: 'Search query must be at least 2 characters',
        }
      }

      const libraries = await libraryRepository.searchByName(query.trim(), limit)

      return {
        success: true,
        data: libraries,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error searching libraries:', error)
      return {
        success: false,
        error: 'Failed to search libraries',
      }
    }
  }

  /**
   * Get all active libraries
   */
  async getAllActiveLibraries(): Promise<ServiceResponse<Library[]>> {
    try {
      const libraries = await libraryRepository.getAllActive()

      return {
        success: true,
        data: libraries,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error getting active libraries:', error)
      return {
        success: false,
        error: 'Failed to fetch libraries',
      }
    }
  }

  /**
   * Get libraries by subscription plan
   */
  async getLibrariesByPlan(plan: SubscriptionPlan): Promise<ServiceResponse<Library[]>> {
    try {
      const libraries = await libraryRepository.getBySubscriptionPlan(plan)

      return {
        success: true,
        data: libraries,
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error getting libraries by plan:', error)
      return {
        success: false,
        error: 'Failed to fetch libraries',
      }
    }
  }

  /**
   * Check subscription limits
   */
  async checkSubscriptionLimits(libraryId: string): Promise<ServiceResponse<{
    withinLimits: boolean
    limits: typeof SUBSCRIPTION_LIMITS[SubscriptionPlan]
    current: {
      branches: number
      studentsPerBranch: number
    }
  }>> {
    try {
      const library = await libraryRepository.getWithBranches(libraryId)
      if (!library) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      const limits = SUBSCRIPTION_LIMITS[library.subscription_plan]
      const currentBranches = library.branches?.length || 0

      // For simplicity, we'll check max students per branch as the highest among all branches
      // In a real implementation, you'd query each branch's student count
      const maxStudentsPerBranch = 0 // This would need actual calculation

      const withinLimits = 
        (limits.max_branches === -1 || currentBranches <= limits.max_branches) &&
        (limits.max_students_per_branch === -1 || maxStudentsPerBranch <= limits.max_students_per_branch)

      return {
        success: true,
        data: {
          withinLimits,
          limits,
          current: {
            branches: currentBranches,
            studentsPerBranch: maxStudentsPerBranch,
          },
        },
      }
    } catch (error) {
      console.error('[LIBRARY-SERVICE] Error checking subscription limits:', error)
      return {
        success: false,
        error: 'Failed to check subscription limits',
      }
    }
  }

  /**
   * Validate subscription downgrade
   */
  private async validateSubscriptionDowngrade(
    libraryId: string,
    newPlan: SubscriptionPlan
  ): Promise<ServiceResponse<void>> {
    const limitsCheck = await this.checkSubscriptionLimits(libraryId)
    if (!limitsCheck.success || !limitsCheck.data) {
      return {
        success: false,
        error: limitsCheck.error || 'Failed to check limits',
      }
    }

    const newLimits = SUBSCRIPTION_LIMITS[newPlan]
    const current = limitsCheck.data.current

    if (newLimits.max_branches !== -1 && current.branches > newLimits.max_branches) {
      return {
        success: false,
        error: `Cannot downgrade: You have ${current.branches} branches but the ${newPlan} plan allows only ${newLimits.max_branches}`,
      }
    }

    if (newLimits.max_students_per_branch !== -1 && current.studentsPerBranch > newLimits.max_students_per_branch) {
      return {
        success: false,
        error: `Cannot downgrade: Some branches exceed the ${newPlan} plan limit of ${newLimits.max_students_per_branch} students per branch`,
      }
    }

    return { success: true }
  }

  /**
   * Check if subscription plan change is a downgrade
   */
  private isDowngrade(currentPlan: SubscriptionPlan, newPlan: SubscriptionPlan): boolean {
    const planHierarchy: Record<SubscriptionPlan, number> = {
      free: 1,
      basic: 2,
      premium: 3,
      enterprise: 4,
    }

    return planHierarchy[newPlan] < planHierarchy[currentPlan]
  }

  /**
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  /**
   * Validate URL format
   */
  private isValidUrl(url: string): boolean {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }

  /**
   * Invalidate library cache
   */
  invalidateCache(id: string): void {
    libraryRepository.invalidateCache(id)
  }

  /**
   * Clear all library cache
   */
  clearAllCache(): void {
    libraryRepository.clearCache()
  }
}

// Export singleton instance
export const libraryService = new LibraryService()