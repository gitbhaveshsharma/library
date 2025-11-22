/**
 * Branch Service
 * Business logic layer for branch operations, student management, and QR code operations
 */

import { branchRepository } from '@/lib/repositories/branch.repository'
import { libraryRepository } from '@/lib/repositories/library.repository'
import { SUBSCRIPTION_LIMITS } from '@/lib/types/library.types'
import type { SubscriptionPlan } from '@/lib/types/library.types'
import type {
  Branch,
  BranchCreateInput,
  BranchUpdateInput,
  BranchWithManager,
  BranchWithLibrary,
  BranchWithStats,
  BranchStudent,
  BranchStudentCreateInput,
  BranchStudentUpdateInput,
  BranchStudentWithProfile,
  BranchStudentStatus,
  JoinMethod,
  LocationCoordinates,
  BranchDistance,
  QRCode,
  OperatingHours,
} from '@/lib/types/branch.types'

export interface ServiceResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export class BranchService {
  /**
   * Get branch by ID
   */
  async getBranchById(id: string): Promise<ServiceResponse<Branch>> {
    try {
      const branch = await branchRepository.getById(id)

      if (!branch) {
        return {
          success: false,
          error: 'Branch not found',
        }
      }

      if (!branch.is_active) {
        return {
          success: false,
          error: 'Branch is inactive',
        }
      }

      return {
        success: true,
        data: branch,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting branch by ID:', error)
      return {
        success: false,
        error: 'Failed to fetch branch',
      }
    }
  }

  /**
   * Get branch with manager information
   */
  async getBranchWithManager(id: string): Promise<ServiceResponse<BranchWithManager>> {
    try {
      const branch = await branchRepository.getWithManager(id)

      if (!branch) {
        return {
          success: false,
          error: 'Branch not found',
        }
      }

      return {
        success: true,
        data: branch,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting branch with manager:', error)
      return {
        success: false,
        error: 'Failed to fetch branch data',
      }
    }
  }

  /**
   * Get branch with library information
   */
  async getBranchWithLibrary(id: string): Promise<ServiceResponse<BranchWithLibrary>> {
    try {
      const branch = await branchRepository.getWithLibrary(id)

      if (!branch) {
        return {
          success: false,
          error: 'Branch not found',
        }
      }

      return {
        success: true,
        data: branch,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting branch with library:', error)
      return {
        success: false,
        error: 'Failed to fetch branch data',
      }
    }
  }

  /**
   * Get branch with statistics
   */
  async getBranchWithStats(id: string): Promise<ServiceResponse<BranchWithStats>> {
    try {
      const branch = await branchRepository.getWithStats(id)

      if (!branch) {
        return {
          success: false,
          error: 'Branch not found',
        }
      }

      return {
        success: true,
        data: branch,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting branch with stats:', error)
      return {
        success: false,
        error: 'Failed to fetch branch statistics',
      }
    }
  }

  /**
   * Get branches by library ID
   */
  async getBranchesByLibraryId(libraryId: string): Promise<ServiceResponse<Branch[]>> {
    try {
      const branches = await branchRepository.getByLibraryId(libraryId)

      return {
        success: true,
        data: branches,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting branches by library:', error)
      return {
        success: false,
        error: 'Failed to fetch branches',
      }
    }
  }

  /**
   * Get branch by manager ID
   */
  async getBranchByManagerId(managerId: string): Promise<ServiceResponse<Branch>> {
    try {
      const branch = await branchRepository.getByManagerId(managerId)

      if (!branch) {
        return {
          success: false,
          error: 'No branch found for this manager',
        }
      }

      return {
        success: true,
        data: branch,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting branch by manager:', error)
      return {
        success: false,
        error: 'Failed to fetch branch',
      }
    }
  }

  /**
   * Create new branch
   */
  async createBranch(input: BranchCreateInput): Promise<ServiceResponse<Branch>> {
    try {
      // Validate required fields
      if (!input.name || input.name.trim() === '') {
        return {
          success: false,
          error: 'Branch name is required',
        }
      }

      if (!input.library_id) {
        return {
          success: false,
          error: 'Library ID is required',
        }
      }

      // Check if library exists and is active
      const library = await libraryRepository.getById(input.library_id)
      if (!library) {
        return {
          success: false,
          error: 'Library not found',
        }
      }

      if (!library.is_active) {
        return {
          success: false,
          error: 'Cannot create branch for inactive library',
        }
      }

      // Check subscription limits
      const subscriptionCheck = await this.checkBranchCreationLimits(input.library_id)
      if (!subscriptionCheck.success) {
        return {
          success: false,
          error: subscriptionCheck.error,
        }
      }

      // Validate manager if provided
      if (input.manager_id) {
        const managerValidation = await this.validateManager(input.manager_id)
        if (!managerValidation.success) {
          return {
            success: false,
            error: managerValidation.error,
          }
        }
      }

      // Validate operating hours format
      if (input.operating_hours && !this.isValidOperatingHours(input.operating_hours)) {
        return {
          success: false,
          error: 'Invalid operating hours format',
        }
      }

      // Validate capacity
      if (input.capacity !== undefined && input.capacity !== null && input.capacity <= 0) {
        return {
          success: false,
          error: 'Capacity must be a positive number',
        }
      }

      // Create the branch (QR code will be auto-generated by trigger)
      const branch = await branchRepository.create({
        ...input,
        name: input.name.trim(),
        is_active: input.is_active !== false,
      })

      return {
        success: true,
        data: branch,
        message: 'Branch created successfully',
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error creating branch:', error)
      return {
        success: false,
        error: 'Failed to create branch',
      }
    }
  }

  /**
   * Update branch
   */
  async updateBranch(id: string, input: BranchUpdateInput): Promise<ServiceResponse<Branch>> {
    try {
      // Validate branch exists
      const existingBranch = await branchRepository.getById(id)
      if (!existingBranch) {
        return {
          success: false,
          error: 'Branch not found',
        }
      }

        // Validate manager if being updated
        if (input.manager_id !== undefined) {
          if (input.manager_id) {
            const managerValidation = await this.validateManager(input.manager_id)
            if (!managerValidation.success) {
              return {
                success: false,
                error: managerValidation.error,
              }
            }
          }
        }      // Validate operating hours format
      if (input.operating_hours && !this.isValidOperatingHours(input.operating_hours)) {
        return {
          success: false,
          error: 'Invalid operating hours format',
        }
      }

      // Validate capacity
      if (input.capacity !== undefined && input.capacity !== null && input.capacity <= 0) {
        return {
          success: false,
          error: 'Capacity must be a positive number',
        }
      }

      // Prepare updates
      const updates: BranchUpdateInput = { ...input }
      if (updates.name) {
        updates.name = updates.name.trim()
      }

      const updatedBranch = await branchRepository.update(id, updates)

      return {
        success: true,
        data: updatedBranch,
        message: 'Branch updated successfully',
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error updating branch:', error)
      return {
        success: false,
        error: 'Failed to update branch',
      }
    }
  }

  /**
   * Delete branch (soft delete)
   */
  async deleteBranch(id: string): Promise<ServiceResponse<void>> {
    try {
      const branch = await branchRepository.getById(id)
      if (!branch) {
        return {
          success: false,
          error: 'Branch not found',
        }
      }

      // Check if branch has active students or sessions
      const branchStats = await branchRepository.getWithStats(id)
      if (branchStats?.stats?.active_students && branchStats.stats.active_students > 0) {
        return {
          success: false,
          error: 'Cannot delete branch with active students',
        }
      }

      if (branchStats?.stats?.active_sessions && branchStats.stats.active_sessions > 0) {
        return {
          success: false,
          error: 'Cannot delete branch with active sessions',
        }
      }

      await branchRepository.delete(id)

      return {
        success: true,
        message: 'Branch deleted successfully',
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error deleting branch:', error)
      return {
        success: false,
        error: 'Failed to delete branch',
      }
    }
  }

  /**
   * Search branches by name
   */
  async searchBranches(query: string, libraryId?: string, limit = 10): Promise<ServiceResponse<Branch[]>> {
    try {
      if (!query || query.trim().length < 2) {
        return {
          success: false,
          error: 'Search query must be at least 2 characters',
        }
      }

      const branches = await branchRepository.searchByName(query.trim(), libraryId, limit)

      return {
        success: true,
        data: branches,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error searching branches:', error)
      return {
        success: false,
        error: 'Failed to search branches',
      }
    }
  }

  /**
   * Get branches near location
   */
  async getBranchesNearLocation(
    coordinates: LocationCoordinates,
    radiusKm: number,
    limit = 10
  ): Promise<ServiceResponse<BranchDistance[]>> {
    try {
      if (!coordinates.latitude || !coordinates.longitude) {
        return {
          success: false,
          error: 'Valid latitude and longitude are required',
        }
      }

      if (radiusKm <= 0 || radiusKm > 100) {
        return {
          success: false,
          error: 'Radius must be between 1 and 100 kilometers',
        }
      }

      const branches = await branchRepository.getBranchesNearLocation(coordinates, radiusKm, limit)

      return {
        success: true,
        data: branches,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting nearby branches:', error)
      return {
        success: false,
        error: 'Failed to fetch nearby branches',
      }
    }
  }

  /**
   * Get branch by QR code
   */
  async getBranchByQRCode(qrCodeData: string): Promise<ServiceResponse<Branch>> {
    try {
      if (!qrCodeData || qrCodeData.trim() === '') {
        return {
          success: false,
          error: 'QR code data is required',
        }
      }

      const branch = await branchRepository.getByQRCode(qrCodeData.trim())

      if (!branch) {
        return {
          success: false,
          error: 'Invalid QR code or branch not found',
        }
      }

      // Update QR code scan count
      await branchRepository.updateQRCodeScanCount(qrCodeData.trim())

      return {
        success: true,
        data: branch,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting branch by QR code:', error)
      return {
        success: false,
        error: 'Failed to validate QR code',
      }
    }
  }

  // =============================================================================
  // BRANCH STUDENT OPERATIONS
  // =============================================================================

  /**
   * Get students by branch ID
   */
  async getStudentsByBranchId(
    branchId: string,
    status?: BranchStudentStatus
  ): Promise<ServiceResponse<BranchStudentWithProfile[]>> {
    try {
      const students = await branchRepository.getStudentsByBranchId(branchId, status)

      return {
        success: true,
        data: students,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error getting branch students:', error)
      return {
        success: false,
        error: 'Failed to fetch students',
      }
    }
  }

  /**
   * Add student to branch
   */
  async addStudentToBranch(input: BranchStudentCreateInput): Promise<ServiceResponse<BranchStudent>> {
    try {
      // Validate required fields
      if (!input.branch_id || !input.student_id) {
        return {
          success: false,
          error: 'Branch ID and Student ID are required',
        }
      }

      // Check if branch exists and is active
      const branch = await branchRepository.getById(input.branch_id)
      if (!branch) {
        return {
          success: false,
          error: 'Branch not found',
        }
      }

      if (!branch.is_active) {
        return {
          success: false,
          error: 'Cannot add student to inactive branch',
        }
      }

      // Check if student is already in this branch
      const existingRelation = await branchRepository.getStudentBranchRelation(
        input.student_id,
        input.branch_id
      )

      if (existingRelation) {
        return {
          success: false,
          error: 'Student is already in this branch',
        }
      }

      // Check branch capacity and subscription limits
      const capacityCheck = await this.checkBranchCapacity(input.branch_id)
      if (!capacityCheck.success) {
        return {
          success: false,
          error: capacityCheck.error,
        }
      }

      // Create the relationship
      const branchStudent = await branchRepository.addStudentToBranch({
        ...input,
        status: input.status || 'active',
      })

      return {
        success: true,
        data: branchStudent,
        message: 'Student added to branch successfully',
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error adding student to branch:', error)
      return {
        success: false,
        error: 'Failed to add student to branch',
      }
    }
  }

  /**
   * Update student status in branch
   */
  async updateStudentStatus(
    studentId: string,
    branchId: string,
    status: BranchStudentStatus,
    approvedBy?: string,
    notes?: string
  ): Promise<ServiceResponse<BranchStudent>> {
    try {
      // Check if relationship exists
      const relation = await branchRepository.getStudentBranchRelation(studentId, branchId)
      if (!relation) {
        return {
          success: false,
          error: 'Student not found in branch',
        }
      }

      // Update the relationship
      const updatedRelation = await branchRepository.updateBranchStudent(relation.id, {
        status,
        approved_by: approvedBy || null,
        notes: notes || relation.notes,
      })

      return {
        success: true,
        data: updatedRelation,
        message: `Student status updated to ${status}`,
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error updating student status:', error)
      return {
        success: false,
        error: 'Failed to update student status',
      }
    }
  }

  /**
   * Remove student from branch
   */
  async removeStudentFromBranch(studentId: string, branchId: string): Promise<ServiceResponse<void>> {
    try {
      // Check if relationship exists
      const relation = await branchRepository.getStudentBranchRelation(studentId, branchId)
      if (!relation) {
        return {
          success: false,
          error: 'Student not found in branch',
        }
      }

      // Check if student has active sessions
      // This would need to be implemented with session repository

      await branchRepository.removeStudentFromBranch(studentId, branchId)

      return {
        success: true,
        message: 'Student removed from branch successfully',
      }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error removing student from branch:', error)
      return {
        success: false,
        error: 'Failed to remove student from branch',
      }
    }
  }

  /**
   * Join branch via QR code
   */
  async joinBranchViaQRCode(studentId: string, qrCodeData: string): Promise<ServiceResponse<BranchStudent>> {
    try {
      // Get branch by QR code
      const branchResponse = await this.getBranchByQRCode(qrCodeData)
      if (!branchResponse.success || !branchResponse.data) {
        return {
          success: false,
          error: branchResponse.error || 'Invalid QR code',
        }
      }

      const branch = branchResponse.data

      // Add student to branch with QR method
      return this.addStudentToBranch({
        branch_id: branch.id,
        student_id: studentId,
        joined_by: 'qr',
        status: 'active', // Auto-approve for QR code joins
      })
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error joining branch via QR code:', error)
      return {
        success: false,
        error: 'Failed to join branch',
      }
    }
  }

  // =============================================================================
  // PRIVATE VALIDATION METHODS
  // =============================================================================

  /**
   * Check if creating a new branch would exceed subscription limits
   */
  private async checkBranchCreationLimits(libraryId: string): Promise<ServiceResponse<void>> {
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

      if (limits.max_branches !== -1 && currentBranches >= limits.max_branches) {
        return {
          success: false,
          error: `Branch limit reached. Your ${library.subscription_plan} plan allows ${limits.max_branches} branches.`,
        }
      }

      return { success: true }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error checking branch creation limits:', error)
      return {
        success: false,
        error: 'Failed to check subscription limits',
      }
    }
  }

  /**
   * Check branch capacity before adding students
   */
  private async checkBranchCapacity(branchId: string): Promise<ServiceResponse<void>> {
    try {
      const branchWithStats = await branchRepository.getWithStats(branchId)
      if (!branchWithStats) {
        return {
          success: false,
          error: 'Branch not found',
        }
      }

      // Check physical capacity
      if (branchWithStats.capacity) {
        const currentStudents = branchWithStats.stats?.total_students || 0
        if (currentStudents >= branchWithStats.capacity) {
          return {
            success: false,
            error: 'Branch is at full capacity',
          }
        }
      }

      // Check subscription limits
      const branchWithLibrary = await branchRepository.getWithLibrary(branchId)
      if (branchWithLibrary?.library) {
        const subscriptionPlan = branchWithLibrary.library.subscription_plan as SubscriptionPlan
        const limits = SUBSCRIPTION_LIMITS[subscriptionPlan]
        const currentStudents = branchWithStats.stats?.total_students || 0

        if (limits.max_students_per_branch !== -1 && currentStudents >= limits.max_students_per_branch) {
          return {
            success: false,
            error: `Student limit reached. Your ${subscriptionPlan} plan allows ${limits.max_students_per_branch} students per branch.`,
          }
        }
      }

      return { success: true }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error checking branch capacity:', error)
      return {
        success: false,
        error: 'Failed to check branch capacity',
      }
    }
  }

  /**
   * Validate manager assignment
   */
  private async validateManager(managerId: string): Promise<ServiceResponse<void>> {
    try {
      // Check if manager already manages another branch
      const existingBranch = await branchRepository.getByManagerId(managerId)
      if (existingBranch) {
        return {
          success: false,
          error: 'Manager is already assigned to another branch',
        }
      }

      return { success: true }
    } catch (error) {
      console.error('[BRANCH-SERVICE] Error validating manager:', error)
      return {
        success: false,
        error: 'Failed to validate manager',
      }
    }
  }

  /**
   * Validate operating hours format
   */
  private isValidOperatingHours(hours: Record<string, any>): boolean {
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/

    for (const [day, schedule] of Object.entries(hours)) {
      if (!validDays.includes(day.toLowerCase())) {
        return false
      }

      if (typeof schedule !== 'object' || !schedule) {
        continue
      }

      if (schedule.closed === true) {
        continue
      }

      if (!schedule.open || !schedule.close) {
        return false
      }

      if (!timeRegex.test(schedule.open) || !timeRegex.test(schedule.close)) {
        return false
      }
    }

    return true
  }

  /**
   * Invalidate branch cache
   */
  invalidateCache(id: string): void {
    branchRepository.invalidateCache(id)
  }

  /**
   * Clear all branch cache
   */
  clearAllCache(): void {
    branchRepository.clearCache()
  }
}

// Export singleton instance
export const branchService = new BranchService()