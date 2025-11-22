/**
 * Library Store using Zustand
 * Centralized state management for library data with caching
 */

import { create } from 'zustand'
import { libraryService } from '@/lib/services/library.service'
import type {
  Library,
  LibraryCreateInput,
  LibraryUpdateInput,
  LibraryWithOwner,
  LibraryWithBranches,
  LibraryWithStats,
  SubscriptionPlan,
} from '@/lib/types/library.types'

interface LibraryState {
  currentLibrary: Library | null
  libraryWithStats: LibraryWithStats | null
  libraryWithBranches: LibraryWithBranches | null
  isLoading: boolean
  error: string | null
  lastFetched: number | null
  cacheValid: boolean
}

interface LibraryActions {
  loadCurrentLibrary: (ownerId: string) => Promise<void>
  loadLibraryWithStats: (libraryId: string) => Promise<void>
  loadLibraryWithBranches: (libraryId: string) => Promise<void>
  createLibrary: (input: LibraryCreateInput) => Promise<boolean>
  updateLibrary: (id: string, input: LibraryUpdateInput) => Promise<boolean>
  updateSubscriptionPlan: (id: string, plan: SubscriptionPlan) => Promise<boolean>
  setActiveStatus: (id: string, isActive: boolean) => Promise<boolean>
  setCurrentLibrary: (library: Library | null) => void
  clearCurrentLibrary: () => void
  invalidateCache: () => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

type LibraryStore = LibraryState & LibraryActions

// Cache TTL: 5 minutes
const CACHE_TTL = 5 * 60 * 1000

export const useLibraryStore = create<LibraryStore>((set, get) => ({
  // State
  currentLibrary: null,
  libraryWithStats: null,
  libraryWithBranches: null,
  isLoading: false,
  error: null,
  lastFetched: null,
  cacheValid: false,

  // Actions
  loadCurrentLibrary: async (ownerId: string) => {
    const state = get()

    // Check if cache is still valid
    if (
      state.currentLibrary &&
      state.lastFetched &&
      state.cacheValid &&
      Date.now() - state.lastFetched < CACHE_TTL
    ) {
      console.log('[LIBRARY-STORE] Using cached library')
      return
    }

    set({ isLoading: true, error: null })

    try {
      console.log('[LIBRARY-STORE] Loading library from service')
      const response = await libraryService.getLibraryByOwnerId(ownerId)

      if (response.success && response.data) {
        set({
          currentLibrary: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load library',
          cacheValid: false,
        })
      }
    } catch (error) {
      console.error('[LIBRARY-STORE] Error loading library:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
        cacheValid: false,
      })
    }
  },

  loadLibraryWithStats: async (libraryId: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await libraryService.getLibraryWithStats(libraryId)

      if (response.success && response.data) {
        set({
          libraryWithStats: response.data,
          isLoading: false,
          error: null,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load library statistics',
        })
      }
    } catch (error) {
      console.error('[LIBRARY-STORE] Error loading library stats:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
    }
  },

  loadLibraryWithBranches: async (libraryId: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await libraryService.getLibraryWithBranches(libraryId)

      if (response.success && response.data) {
        set({
          libraryWithBranches: response.data,
          isLoading: false,
          error: null,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load library with branches',
        })
      }
    } catch (error) {
      console.error('[LIBRARY-STORE] Error loading library with branches:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
    }
  },

  createLibrary: async (input: LibraryCreateInput) => {
    set({ isLoading: true, error: null })

    try {
      const response = await libraryService.createLibrary(input)

      if (response.success && response.data) {
        set({
          currentLibrary: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to create library',
        })
        return false
      }
    } catch (error) {
      console.error('[LIBRARY-STORE] Error creating library:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  updateLibrary: async (id: string, input: LibraryUpdateInput) => {
    const state = get()

    set({ isLoading: true, error: null })

    try {
      const response = await libraryService.updateLibrary(id, input)

      if (response.success && response.data) {
        set({
          currentLibrary: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
        
        // Update other library objects if they exist
        if (state.libraryWithStats && state.libraryWithStats.id === id) {
          set({
            libraryWithStats: { ...state.libraryWithStats, ...response.data },
          })
        }
        
        if (state.libraryWithBranches && state.libraryWithBranches.id === id) {
          set({
            libraryWithBranches: { ...state.libraryWithBranches, ...response.data },
          })
        }

        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to update library',
        })
        return false
      }
    } catch (error) {
      console.error('[LIBRARY-STORE] Error updating library:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  updateSubscriptionPlan: async (id: string, plan: SubscriptionPlan) => {
    const state = get()

    set({ isLoading: true, error: null })

    try {
      const response = await libraryService.updateSubscriptionPlan(id, plan)

      if (response.success && response.data) {
        set({
          currentLibrary: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })

        // Update other library objects if they exist
        if (state.libraryWithStats && state.libraryWithStats.id === id) {
          set({
            libraryWithStats: { ...state.libraryWithStats, ...response.data },
          })
        }
        
        if (state.libraryWithBranches && state.libraryWithBranches.id === id) {
          set({
            libraryWithBranches: { ...state.libraryWithBranches, ...response.data },
          })
        }

        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to update subscription plan',
        })
        return false
      }
    } catch (error) {
      console.error('[LIBRARY-STORE] Error updating subscription plan:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  setActiveStatus: async (id: string, isActive: boolean) => {
    const state = get()

    set({ isLoading: true, error: null })

    try {
      const response = await libraryService.setActiveStatus(id, isActive)

      if (response.success && response.data) {
        set({
          currentLibrary: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })

        // Update other library objects if they exist
        if (state.libraryWithStats && state.libraryWithStats.id === id) {
          set({
            libraryWithStats: { ...state.libraryWithStats, ...response.data },
          })
        }
        
        if (state.libraryWithBranches && state.libraryWithBranches.id === id) {
          set({
            libraryWithBranches: { ...state.libraryWithBranches, ...response.data },
          })
        }

        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to update library status',
        })
        return false
      }
    } catch (error) {
      console.error('[LIBRARY-STORE] Error updating library status:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  setCurrentLibrary: (library: Library | null) => {
    set({
      currentLibrary: library,
      lastFetched: library ? Date.now() : null,
      cacheValid: !!library,
      error: null,
    })
  },

  clearCurrentLibrary: () => {
    set({
      currentLibrary: null,
      libraryWithStats: null,
      libraryWithBranches: null,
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
export const getCurrentLibrary = () => useLibraryStore.getState().currentLibrary
export const getLibraryWithStats = () => useLibraryStore.getState().libraryWithStats
export const getLibraryWithBranches = () => useLibraryStore.getState().libraryWithBranches
export const isLibraryLoading = () => useLibraryStore.getState().isLoading
export const getLibraryError = () => useLibraryStore.getState().error