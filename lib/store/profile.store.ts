/**
 * Profile Store using Zustand
 * Centralized state management for profile data with caching
 */

import { create } from 'zustand'
import { profileService } from '@/lib/services/profile.service'
import type { Profile, ProfileUpdateInput, UserRole } from '@/lib/types/profile.types'

interface ProfileState {
  currentProfile: Profile | null
  isLoading: boolean
  error: string | null
  lastFetched: number | null
  cacheValid: boolean
}

interface ProfileActions {
  loadCurrentProfile: () => Promise<void>
  updateCurrentProfile: (updates: ProfileUpdateInput) => Promise<boolean>
  completeOnboarding: () => Promise<boolean>
  updateAvatar: (avatarUrl: string) => Promise<boolean>
  setCurrentProfile: (profile: Profile | null) => void
  clearCurrentProfile: () => void
  invalidateCache: () => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

type ProfileStore = ProfileState & ProfileActions

// Cache TTL: 5 minutes
const CACHE_TTL = 5 * 60 * 1000

export const useProfileStore = create<ProfileStore>((set, get) => ({
  // State
  currentProfile: null,
  isLoading: false,
  error: null,
  lastFetched: null,
  cacheValid: false,

  // Actions
  loadCurrentProfile: async () => {
    const state = get()

    // Check if cache is still valid
    if (
      state.currentProfile &&
      state.lastFetched &&
      state.cacheValid &&
      Date.now() - state.lastFetched < CACHE_TTL
    ) {
      console.log('[PROFILE-STORE] Using cached profile')
      return
    }

    set({ isLoading: true, error: null })

    try {
      // Get user ID from auth store
      const authStore = await import('@/lib/auth-store')
      const userId = authStore.useAuthStore.getState().user?.id

      if (!userId) {
        set({
          isLoading: false,
          error: 'User not authenticated',
          currentProfile: null,
          cacheValid: false,
        })
        return
      }

      console.log('[PROFILE-STORE] Loading profile from service')
      const response = await profileService.getCurrentProfile(userId)

      if (response.success && response.data) {
        set({
          currentProfile: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load profile',
          cacheValid: false,
        })
      }
    } catch (error) {
      console.error('[PROFILE-STORE] Error loading profile:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
        cacheValid: false,
      })
    }
  },

  updateCurrentProfile: async (updates: ProfileUpdateInput) => {
    const state = get()
    const userId = state.currentProfile?.id

    if (!userId) {
      set({ error: 'No profile to update' })
      return false
    }

    set({ isLoading: true, error: null })

    try {
      const response = await profileService.updateProfile(userId, updates)

      if (response.success && response.data) {
        set({
          currentProfile: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to update profile',
        })
        return false
      }
    } catch (error) {
      console.error('[PROFILE-STORE] Error updating profile:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  completeOnboarding: async () => {
    const state = get()
    const userId = state.currentProfile?.id

    if (!userId) {
      set({ error: 'No profile to update' })
      return false
    }

    set({ isLoading: true, error: null })

    try {
      const response = await profileService.completeOnboarding(userId)

      if (response.success && response.data) {
        set({
          currentProfile: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to complete onboarding',
        })
        return false
      }
    } catch (error) {
      console.error('[PROFILE-STORE] Error completing onboarding:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  updateAvatar: async (avatarUrl: string) => {
    const state = get()
    const userId = state.currentProfile?.id

    if (!userId) {
      set({ error: 'No profile to update' })
      return false
    }

    set({ isLoading: true, error: null })

    try {
      const response = await profileService.updateAvatar(userId, avatarUrl)

      if (response.success && response.data) {
        set({
          currentProfile: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to update avatar',
        })
        return false
      }
    } catch (error) {
      console.error('[PROFILE-STORE] Error updating avatar:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  setCurrentProfile: (profile: Profile | null) => {
    set({
      currentProfile: profile,
      lastFetched: profile ? Date.now() : null,
      cacheValid: !!profile,
      error: null,
    })
  },

  clearCurrentProfile: () => {
    set({
      currentProfile: null,
      isLoading: false,
      error: null,
      lastFetched: null,
      cacheValid: false,
    })
  },

  invalidateCache: () => {
    set({
      cacheValid: false,
      lastFetched: null,
    })
  },

  setLoading: (loading: boolean) => {
    set({ isLoading: loading })
  },

  setError: (error: string | null) => {
    set({ error })
  },
}))

// Utility functions for easier access
export const getCurrentProfile = () => useProfileStore.getState().currentProfile
export const getProfileRole = (): UserRole => useProfileStore.getState().currentProfile?.role || 'S'
export const isOnboardingComplete = () =>
  useProfileStore.getState().currentProfile?.onboarding_completed || false
