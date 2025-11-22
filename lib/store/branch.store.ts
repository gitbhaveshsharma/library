/**
 * Branch Store using Zustand
 * Centralized state management for branch data with caching
 */

import { create } from 'zustand'
import { branchService } from '@/lib/services/branch.service'
import type {
  Branch,
  BranchCreateInput,
  BranchUpdateInput,
  BranchWithManager,
  BranchWithLibrary,
  BranchWithStats,
  BranchStudent,
  BranchStudentCreateInput,
  BranchStudentWithProfile,
  BranchStudentStatus,
  LocationCoordinates,
  BranchDistance,
} from '@/lib/types/branch.types'

interface BranchState {
  currentBranch: Branch | null
  branchWithStats: BranchWithStats | null
  branches: Branch[]
  branchStudents: BranchStudentWithProfile[]
  nearbyBranches: BranchDistance[]
  isLoading: boolean
  error: string | null
  lastFetched: number | null
  cacheValid: boolean
}

interface BranchActions {
  loadBranch: (id: string) => Promise<void>
  loadBranchWithStats: (id: string) => Promise<void>
  loadBranchesByLibrary: (libraryId: string) => Promise<void>
  loadBranchByManager: (managerId: string) => Promise<void>
  loadBranchStudents: (branchId: string, status?: BranchStudentStatus) => Promise<void>
  loadNearbyBranches: (coordinates: LocationCoordinates, radiusKm: number) => Promise<void>
  createBranch: (input: BranchCreateInput) => Promise<boolean>
  updateBranch: (id: string, input: BranchUpdateInput) => Promise<boolean>
  deleteBranch: (id: string) => Promise<boolean>
  addStudentToBranch: (input: BranchStudentCreateInput) => Promise<boolean>
  updateStudentStatus: (
    studentId: string,
    branchId: string,
    status: BranchStudentStatus,
    approvedBy?: string,
    notes?: string
  ) => Promise<boolean>
  removeStudentFromBranch: (studentId: string, branchId: string) => Promise<boolean>
  joinBranchViaQRCode: (studentId: string, qrCodeData: string) => Promise<boolean>
  getBranchByQRCode: (qrCodeData: string) => Promise<Branch | null>
  searchBranches: (query: string, libraryId?: string) => Promise<Branch[]>
  setCurrentBranch: (branch: Branch | null) => void
  clearBranchData: () => void
  invalidateCache: () => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

type BranchStore = BranchState & BranchActions

// Cache TTL: 5 minutes
const CACHE_TTL = 5 * 60 * 1000

export const useBranchStore = create<BranchStore>((set, get) => ({
  // State
  currentBranch: null,
  branchWithStats: null,
  branches: [],
  branchStudents: [],
  nearbyBranches: [],
  isLoading: false,
  error: null,
  lastFetched: null,
  cacheValid: false,

  // Actions
  loadBranch: async (id: string) => {
    const state = get()

    // Check if cache is still valid for the same branch
    if (
      state.currentBranch?.id === id &&
      state.lastFetched &&
      state.cacheValid &&
      Date.now() - state.lastFetched < CACHE_TTL
    ) {
      console.log('[BRANCH-STORE] Using cached branch')
      return
    }

    set({ isLoading: true, error: null })

    try {
      console.log('[BRANCH-STORE] Loading branch from service')
      const response = await branchService.getBranchById(id)

      if (response.success && response.data) {
        set({
          currentBranch: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load branch',
          cacheValid: false,
        })
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error loading branch:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
        cacheValid: false,
      })
    }
  },

  loadBranchWithStats: async (id: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.getBranchWithStats(id)

      if (response.success && response.data) {
        set({
          branchWithStats: response.data,
          isLoading: false,
          error: null,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load branch statistics',
        })
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error loading branch stats:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
    }
  },

  loadBranchesByLibrary: async (libraryId: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.getBranchesByLibraryId(libraryId)

      if (response.success && response.data) {
        set({
          branches: response.data,
          isLoading: false,
          error: null,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load branches',
        })
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error loading branches by library:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
    }
  },

  loadBranchByManager: async (managerId: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.getBranchByManagerId(managerId)

      if (response.success && response.data) {
        set({
          currentBranch: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load branch',
          cacheValid: false,
        })
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error loading branch by manager:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
        cacheValid: false,
      })
    }
  },

  loadBranchStudents: async (branchId: string, status?: BranchStudentStatus) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.getStudentsByBranchId(branchId, status)

      if (response.success && response.data) {
        set({
          branchStudents: response.data,
          isLoading: false,
          error: null,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load branch students',
        })
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error loading branch students:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
    }
  },

  loadNearbyBranches: async (coordinates: LocationCoordinates, radiusKm: number) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.getBranchesNearLocation(coordinates, radiusKm)

      if (response.success && response.data) {
        set({
          nearbyBranches: response.data,
          isLoading: false,
          error: null,
        })
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to load nearby branches',
        })
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error loading nearby branches:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
    }
  },

  createBranch: async (input: BranchCreateInput) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.createBranch(input)

      if (response.success && response.data) {
        const state = get()
        
        // Add to branches list if it's for the same library
        if (state.branches.length > 0 && state.branches[0]?.library_id === input.library_id) {
          set({
            branches: [response.data, ...state.branches],
          })
        }

        set({
          currentBranch: response.data,
          isLoading: false,
          error: null,
          lastFetched: Date.now(),
          cacheValid: true,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to create branch',
        })
        return false
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error creating branch:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  updateBranch: async (id: string, input: BranchUpdateInput) => {
    const state = get()

    set({ isLoading: true, error: null })

    try {
      const response = await branchService.updateBranch(id, input)

      if (response.success && response.data) {
        // Update current branch if it's the same
        if (state.currentBranch?.id === id) {
          set({
            currentBranch: response.data,
            lastFetched: Date.now(),
            cacheValid: true,
          })
        }

        // Update in branches list
        const updatedBranches = state.branches.map(branch =>
          branch.id === id ? response.data! : branch
        )
        set({
          branches: updatedBranches,
          isLoading: false,
          error: null,
        })

        // Update stats if available
        if (state.branchWithStats?.id === id) {
          set({
            branchWithStats: { ...state.branchWithStats, ...response.data },
          })
        }

        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to update branch',
        })
        return false
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error updating branch:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  deleteBranch: async (id: string) => {
    const state = get()

    set({ isLoading: true, error: null })

    try {
      const response = await branchService.deleteBranch(id)

      if (response.success) {
        // Remove from branches list
        const filteredBranches = state.branches.filter(branch => branch.id !== id)
        set({ branches: filteredBranches })

        // Clear current branch if it's the deleted one
        if (state.currentBranch?.id === id) {
          set({
            currentBranch: null,
            cacheValid: false,
            lastFetched: null,
          })
        }

        // Clear stats if it's the deleted branch
        if (state.branchWithStats?.id === id) {
          set({ branchWithStats: null })
        }

        set({
          isLoading: false,
          error: null,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to delete branch',
        })
        return false
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error deleting branch:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  addStudentToBranch: async (input: BranchStudentCreateInput) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.addStudentToBranch(input)

      if (response.success) {
        // Reload branch students to get the updated list
        await get().loadBranchStudents(input.branch_id)
        
        set({
          isLoading: false,
          error: null,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to add student to branch',
        })
        return false
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error adding student to branch:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  updateStudentStatus: async (
    studentId: string,
    branchId: string,
    status: BranchStudentStatus,
    approvedBy?: string,
    notes?: string
  ) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.updateStudentStatus(
        studentId,
        branchId,
        status,
        approvedBy,
        notes
      )

      if (response.success) {
        // Reload branch students to get the updated list
        await get().loadBranchStudents(branchId)
        
        set({
          isLoading: false,
          error: null,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to update student status',
        })
        return false
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error updating student status:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  removeStudentFromBranch: async (studentId: string, branchId: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.removeStudentFromBranch(studentId, branchId)

      if (response.success) {
        // Remove from branch students list
        const state = get()
        const filteredStudents = state.branchStudents.filter(
          student => !(student.student_id === studentId && student.branch_id === branchId)
        )
        
        set({
          branchStudents: filteredStudents,
          isLoading: false,
          error: null,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to remove student from branch',
        })
        return false
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error removing student from branch:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  joinBranchViaQRCode: async (studentId: string, qrCodeData: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.joinBranchViaQRCode(studentId, qrCodeData)

      if (response.success) {
        set({
          isLoading: false,
          error: null,
        })
        return true
      } else {
        set({
          isLoading: false,
          error: response.error || 'Failed to join branch',
        })
        return false
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error joining branch via QR code:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return false
    }
  },

  getBranchByQRCode: async (qrCodeData: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.getBranchByQRCode(qrCodeData)

      set({ isLoading: false })

      if (response.success && response.data) {
        return response.data
      } else {
        set({ error: response.error || 'Invalid QR code' })
        return null
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error getting branch by QR code:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return null
    }
  },

  searchBranches: async (query: string, libraryId?: string) => {
    set({ isLoading: true, error: null })

    try {
      const response = await branchService.searchBranches(query, libraryId)

      set({ isLoading: false })

      if (response.success && response.data) {
        return response.data
      } else {
        set({ error: response.error || 'Failed to search branches' })
        return []
      }
    } catch (error) {
      console.error('[BRANCH-STORE] Error searching branches:', error)
      set({
        isLoading: false,
        error: 'An unexpected error occurred',
      })
      return []
    }
  },

  setCurrentBranch: (branch: Branch | null) => {
    set({
      currentBranch: branch,
      lastFetched: branch ? Date.now() : null,
      cacheValid: !!branch,
      error: null,
    })
  },

  clearBranchData: () => {
    set({
      currentBranch: null,
      branchWithStats: null,
      branches: [],
      branchStudents: [],
      nearbyBranches: [],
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
export const getCurrentBranch = () => useBranchStore.getState().currentBranch
export const getBranchWithStats = () => useBranchStore.getState().branchWithStats
export const getBranches = () => useBranchStore.getState().branches
export const getBranchStudents = () => useBranchStore.getState().branchStudents
export const getNearbyBranches = () => useBranchStore.getState().nearbyBranches
export const isBranchLoading = () => useBranchStore.getState().isLoading
export const getBranchError = () => useBranchStore.getState().error