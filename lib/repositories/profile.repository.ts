/**
 * Profile Repository
 * Handles all database operations for profiles with caching
 */

import { createClient } from '@/lib/supabase/client'
import type {
  Profile,
  ProfileCreateInput,
  ProfileUpdateInput,
  ProfileWithLibrary,
  ProfileWithBranch,
} from '@/lib/types/profile.types'

const supabase = createClient()

// Cache implementation
interface CacheEntry<T> {
  data: T
  timestamp: number
  expiresAt: number
}

class ProfileCache {
  private cache = new Map<string, CacheEntry<Profile>>()
  private readonly TTL = 5 * 60 * 1000 // 5 minutes

  set(key: string, data: Profile, ttl?: number): void {
    const now = Date.now()
    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + (ttl || this.TTL),
    })
  }

  get(key: string): Profile | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    const now = Date.now()
    if (now > entry.expiresAt) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  invalidate(key: string): void {
    this.cache.delete(key)
  }

  invalidateAll(): void {
    this.cache.clear()
  }

  has(key: string): boolean {
    const entry = this.cache.get(key)
    if (!entry) return false

    const now = Date.now()
    if (now > entry.expiresAt) {
      this.cache.delete(key)
      return false
    }

    return true
  }
}

const profileCache = new ProfileCache()

export class ProfileRepository {
  /**
   * Get profile by ID with caching
   */
  async getById(id: string, useCache = true): Promise<Profile | null> {
    try {
      // Check cache first
      if (useCache) {
        const cached = profileCache.get(id)
        if (cached) {
          console.log('[PROFILE-REPO] Cache hit for profile:', id)
          return cached
        }
      }

      console.log('[PROFILE-REPO] Fetching profile from database:', id)
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          console.warn('[PROFILE-REPO] Profile not found:', id)
          return null
        }
        throw error
      }

      // Cache the result
      if (data) {
        profileCache.set(id, data)
      }

      return data
    } catch (error) {
      console.error('[PROFILE-REPO] Error fetching profile:', error)
      throw error
    }
  }

  /**
   * Get profile by email
   */
  async getByEmail(email: string): Promise<Profile | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', email)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      // Cache by ID
      if (data) {
        profileCache.set(data.id, data)
      }

      return data
    } catch (error) {
      console.error('[PROFILE-REPO] Error fetching profile by email:', error)
      throw error
    }
  }

  /**
   * Get profile with library info (for Admins)
   */
  async getWithLibrary(id: string): Promise<ProfileWithLibrary | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          library:libraries!owner_id(
            id,
            name,
            subscription_plan
          )
        `)
        .eq('id', id)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      return data as ProfileWithLibrary
    } catch (error) {
      console.error('[PROFILE-REPO] Error fetching profile with library:', error)
      throw error
    }
  }

  /**
   * Get profile with branch info (for Managers)
   */
  async getWithBranch(id: string): Promise<ProfileWithBranch | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          branch:branches!manager_id(
            id,
            name,
            library_id
          )
        `)
        .eq('id', id)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      return data as ProfileWithBranch
    } catch (error) {
      console.error('[PROFILE-REPO] Error fetching profile with branch:', error)
      throw error
    }
  }

  /**
   * Create new profile
   */
  async create(input: ProfileCreateInput): Promise<Profile> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .insert({
          ...input,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) {
        throw error
      }

      // Cache the new profile
      profileCache.set(data.id, data)

      return data
    } catch (error) {
      console.error('[PROFILE-REPO] Error creating profile:', error)
      throw error
    }
  }

  /**
   * Update profile
   */
  async update(id: string, input: ProfileUpdateInput): Promise<Profile> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...input,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        throw error
      }

      // Invalidate and update cache
      profileCache.set(id, data)

      return data
    } catch (error) {
      console.error('[PROFILE-REPO] Error updating profile:', error)
      throw error
    }
  }

  /**
   * Delete profile
   */
  async delete(id: string): Promise<void> {
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id)

      if (error) {
        throw error
      }

      // Invalidate cache
      profileCache.invalidate(id)
    } catch (error) {
      console.error('[PROFILE-REPO] Error deleting profile:', error)
      throw error
    }
  }

  /**
   * Complete onboarding
   */
  async completeOnboarding(id: string): Promise<Profile> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        throw error
      }

      // Update cache
      profileCache.set(id, data)

      return data
    } catch (error) {
      console.error('[PROFILE-REPO] Error completing onboarding:', error)
      throw error
    }
  }

  /**
   * Update avatar
   */
  async updateAvatar(id: string, avatarUrl: string): Promise<Profile> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        throw error
      }

      // Update cache
      profileCache.set(id, data)

      return data
    } catch (error) {
      console.error('[PROFILE-REPO] Error updating avatar:', error)
      throw error
    }
  }

  /**
   * Activate/Deactivate profile
   */
  async setActiveStatus(id: string, isActive: boolean): Promise<Profile> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          is_active: isActive,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        throw error
      }

      // Update cache
      profileCache.set(id, data)

      return data
    } catch (error) {
      console.error('[PROFILE-REPO] Error setting active status:', error)
      throw error
    }
  }

  /**
   * Get all profiles by role
   */
  async getByRole(role: string): Promise<Profile[]> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', role)
        .order('created_at', { ascending: false })

      if (error) {
        throw error
      }

      // Cache each profile
      data.forEach((profile: Profile) => {
        profileCache.set(profile.id, profile)
      })

      return data
    } catch (error) {
      console.error('[PROFILE-REPO] Error fetching profiles by role:', error)
      throw error
    }
  }

  /**
   * Invalidate cache for a profile
   */
  invalidateCache(id: string): void {
    profileCache.invalidate(id)
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    profileCache.invalidateAll()
  }
}

// Export singleton instance
export const profileRepository = new ProfileRepository()
