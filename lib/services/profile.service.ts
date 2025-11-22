/**
 * Profile Service
 * Business logic layer for profile operations
 */

import { profileRepository } from '@/lib/repositories/profile.repository'
import type {
  Profile,
  ProfileCreateInput,
  ProfileUpdateInput,
  ProfileWithLibrary,
  ProfileWithBranch,
  UserRole,
} from '@/lib/types/profile.types'

export interface ServiceResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export class ProfileService {
  /**
   * Get current user's profile
   */
  async getCurrentProfile(userId: string): Promise<ServiceResponse<Profile>> {
    try {
      const profile = await profileRepository.getById(userId)

      if (!profile) {
        return {
          success: false,
          error: 'Profile not found',
        }
      }

      if (!profile.is_active) {
        return {
          success: false,
          error: 'Profile is inactive',
        }
      }

      return {
        success: true,
        data: profile,
      }
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error getting current profile:', error)
      return {
        success: false,
        error: 'Failed to fetch profile',
      }
    }
  }

  /**
   * Get profile with role-specific data
   */
  async getProfileWithRoleData(
    userId: string,
    role: UserRole
  ): Promise<ServiceResponse<Profile | ProfileWithLibrary | ProfileWithBranch>> {
    try {
      let profile: Profile | ProfileWithLibrary | ProfileWithBranch | null = null

      switch (role) {
        case 'A':
          profile = await profileRepository.getWithLibrary(userId)
          break
        case 'M':
          profile = await profileRepository.getWithBranch(userId)
          break
        default:
          profile = await profileRepository.getById(userId)
      }

      if (!profile) {
        return {
          success: false,
          error: 'Profile not found',
        }
      }

      return {
        success: true,
        data: profile,
      }
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error getting profile with role data:', error)
      return {
        success: false,
        error: 'Failed to fetch profile data',
      }
    }
  }

  /**
   * Update profile
   */
  async updateProfile(
    userId: string,
    updates: ProfileUpdateInput
  ): Promise<ServiceResponse<Profile>> {
    try {
      // Validate profile exists
      const existingProfile = await profileRepository.getById(userId)
      if (!existingProfile) {
        return {
          success: false,
          error: 'Profile not found',
        }
      }

      // Validate email uniqueness if email is being updated
      if (updates.email && updates.email !== existingProfile.email) {
        const profileWithEmail = await profileRepository.getByEmail(updates.email)
        if (profileWithEmail && profileWithEmail.id !== userId) {
          return {
            success: false,
            error: 'Email already in use',
          }
        }
      }

      const updatedProfile = await profileRepository.update(userId, updates)

      return {
        success: true,
        data: updatedProfile,
        message: 'Profile updated successfully',
      }
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error updating profile:', error)
      return {
        success: false,
        error: 'Failed to update profile',
      }
    }
  }

  /**
   * Complete onboarding
   */
  async completeOnboarding(userId: string): Promise<ServiceResponse<Profile>> {
    try {
      const profile = await profileRepository.completeOnboarding(userId)

      return {
        success: true,
        data: profile,
        message: 'Onboarding completed successfully',
      }
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error completing onboarding:', error)
      return {
        success: false,
        error: 'Failed to complete onboarding',
      }
    }
  }

  /**
   * Update avatar
   */
  async updateAvatar(userId: string, avatarUrl: string): Promise<ServiceResponse<Profile>> {
    try {
      const profile = await profileRepository.updateAvatar(userId, avatarUrl)

      return {
        success: true,
        data: profile,
        message: 'Avatar updated successfully',
      }
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error updating avatar:', error)
      return {
        success: false,
        error: 'Failed to update avatar',
      }
    }
  }

  /**
   * Deactivate profile
   */
  async deactivateProfile(userId: string): Promise<ServiceResponse<Profile>> {
    try {
      const profile = await profileRepository.setActiveStatus(userId, false)

      return {
        success: true,
        data: profile,
        message: 'Profile deactivated successfully',
      }
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error deactivating profile:', error)
      return {
        success: false,
        error: 'Failed to deactivate profile',
      }
    }
  }

  /**
   * Activate profile
   */
  async activateProfile(userId: string): Promise<ServiceResponse<Profile>> {
    try {
      const profile = await profileRepository.setActiveStatus(userId, true)

      return {
        success: true,
        data: profile,
        message: 'Profile activated successfully',
      }
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error activating profile:', error)
      return {
        success: false,
        error: 'Failed to activate profile',
      }
    }
  }

  /**
   * Get all profiles by role (admin only)
   */
  async getProfilesByRole(role: UserRole): Promise<ServiceResponse<Profile[]>> {
    try {
      const profiles = await profileRepository.getByRole(role)

      return {
        success: true,
        data: profiles,
      }
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error getting profiles by role:', error)
      return {
        success: false,
        error: 'Failed to fetch profiles',
      }
    }
  }

  /**
   * Check if profile needs onboarding
   */
  async needsOnboarding(userId: string): Promise<boolean> {
    try {
      const profile = await profileRepository.getById(userId)
      return profile ? !profile.onboarding_completed : true
    } catch (error) {
      console.error('[PROFILE-SERVICE] Error checking onboarding status:', error)
      return true
    }
  }

  /**
   * Validate profile completeness
   */
  validateProfileCompleteness(profile: Profile): {
    isComplete: boolean
    missingFields: string[]
  } {
    const missingFields: string[] = []

    if (!profile.full_name || profile.full_name.trim() === '') {
      missingFields.push('full_name')
    }

    if (!profile.email) {
      missingFields.push('email')
    }

    return {
      isComplete: missingFields.length === 0,
      missingFields,
    }
  }

  /**
   * Invalidate profile cache
   */
  invalidateCache(userId: string): void {
    profileRepository.invalidateCache(userId)
  }

  /**
   * Clear all profile cache
   */
  clearAllCache(): void {
    profileRepository.clearCache()
  }
}

// Export singleton instance
export const profileService = new ProfileService()
