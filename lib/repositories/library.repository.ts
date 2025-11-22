/**
 * Library Repository
 * Handles all database operations for libraries with caching
 */

import { createClient } from '@/lib/supabase/client'
import type {
  Library,
  LibraryCreateInput,
  LibraryUpdateInput,
  LibraryWithOwner,
  LibraryWithBranches,
  LibraryWithStats,
  SubscriptionPlan,
} from '@/lib/types/library.types'

const supabase = createClient()

// Cache implementation
interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

class LibraryCache {
  private cache = new Map<string, CacheEntry<any>>()
  private readonly defaultTtl = 5 * 60 * 1000 // 5 minutes

  set<T>(key: string, data: T, ttl?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTtl,
    })
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    const isExpired = Date.now() - entry.timestamp > entry.ttl
    if (isExpired) {
      this.cache.delete(key)
      return null
    }

    return entry.data as T
  }

  invalidate(key: string): void {
    this.cache.delete(key)
  }

  invalidatePattern(pattern: string): void {
    const regex = new RegExp(pattern.replace('*', '.*'))
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key)
      }
    }
  }

  clear(): void {
    this.cache.clear()
  }
}

const libraryCache = new LibraryCache()

export class LibraryRepository {
  /**
   * Get library by ID with caching
   */
  async getById(id: string, useCache = true): Promise<Library | null> {
    const cacheKey = `library:${id}`

    if (useCache) {
      const cached = libraryCache.get<Library>(cacheKey)
      if (cached) {
        console.log('[LIBRARY-REPO] Cache hit for library:', id)
        return cached
      }
    }

    try {
      const { data, error } = await supabase
        .from('libraries')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      if (data && useCache) {
        libraryCache.set(cacheKey, data)
      }

      return data as Library
    } catch (error) {
      console.error('[LIBRARY-REPO] Error fetching library by ID:', error)
      throw error
    }
  }

  /**
   * Get library by owner ID
   */
  async getByOwnerId(ownerId: string): Promise<Library | null> {
    const cacheKey = `library:owner:${ownerId}`

    const cached = libraryCache.get<Library>(cacheKey)
    if (cached) {
      console.log('[LIBRARY-REPO] Cache hit for library by owner:', ownerId)
      return cached
    }

    try {
      const { data, error } = await supabase
        .from('libraries')
        .select('*')
        .eq('owner_id', ownerId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      if (data) {
        libraryCache.set(cacheKey, data)
        libraryCache.set(`library:${data.id}`, data)
      }

      return data as Library
    } catch (error) {
      console.error('[LIBRARY-REPO] Error fetching library by owner:', error)
      throw error
    }
  }

  /**
   * Get library with owner info
   */
  async getWithOwner(id: string): Promise<LibraryWithOwner | null> {
    try {
      const { data, error } = await supabase
        .from('libraries')
        .select(`
          *,
          owner:profiles!owner_id(
            id,
            full_name,
            email,
            phone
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

      return data as LibraryWithOwner
    } catch (error) {
      console.error('[LIBRARY-REPO] Error fetching library with owner:', error)
      throw error
    }
  }

  /**
   * Get library with branches
   */
  async getWithBranches(id: string): Promise<LibraryWithBranches | null> {
    try {
      const { data, error } = await supabase
        .from('libraries')
        .select(`
          *,
          branches(
            id,
            name,
            address,
            is_active,
            manager_id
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

      return data as LibraryWithBranches
    } catch (error) {
      console.error('[LIBRARY-REPO] Error fetching library with branches:', error)
      throw error
    }
  }

  /**
   * Get library with statistics
   */
  async getWithStats(id: string): Promise<LibraryWithStats | null> {
    try {
      // First get the library
      const library = await this.getById(id)
      if (!library) return null

      // Get statistics from related tables
      const { data: branches, error: branchesError } = await supabase
        .from('branches')
        .select('id, is_active')
        .eq('library_id', id)

      if (branchesError) throw branchesError

      const { data: students, error: studentsError } = await supabase
        .from('branch_students')
        .select('id, status, branch_id')
        .in('branch_id', branches?.map((b: any) => b.id) || [])

      if (studentsError) throw studentsError

      const { data: todaySessions, error: sessionsError } = await supabase
        .from('punch_sessions')
        .select('id')
        .in('branch_id', branches?.map((b: any) => b.id) || [])
        .gte('session_date', new Date().toISOString().split('T')[0])

      if (sessionsError) throw sessionsError

      const stats = {
        total_branches: branches?.length || 0,
        active_branches: branches?.filter((b: any) => b.is_active).length || 0,
        total_students: students?.filter((s: any) => s.status === 'active').length || 0,
        total_sessions_today: todaySessions?.length || 0,
      }

      const result: LibraryWithStats = {
        ...library,
        stats,
      }

      return result
    } catch (error) {
      console.error('[LIBRARY-REPO] Error fetching library with stats:', error)
      throw error
    }
  }

  /**
   * Create new library
   */
  async create(input: LibraryCreateInput): Promise<Library> {
    try {
      const { data, error } = await supabase
        .from('libraries')
        .insert(input)
        .select()
        .single()

      if (error) throw error

      // Cache the new library
      libraryCache.set(`library:${data.id}`, data)
      libraryCache.set(`library:owner:${data.owner_id}`, data)

      return data as Library
    } catch (error) {
      console.error('[LIBRARY-REPO] Error creating library:', error)
      throw error
    }
  }

  /**
   * Update library
   */
  async update(id: string, input: LibraryUpdateInput): Promise<Library> {
    try {
      const { data, error } = await supabase
        .from('libraries')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error

      // Update cache
      libraryCache.set(`library:${id}`, data)
      libraryCache.set(`library:owner:${data.owner_id}`, data)

      return data as Library
    } catch (error) {
      console.error('[LIBRARY-REPO] Error updating library:', error)
      throw error
    }
  }

  /**
   * Delete library (soft delete by setting is_active to false)
   */
  async delete(id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('libraries')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', id)

      if (error) throw error

      // Invalidate cache
      this.invalidateCache(id)
    } catch (error) {
      console.error('[LIBRARY-REPO] Error deleting library:', error)
      throw error
    }
  }

  /**
   * Update subscription plan
   */
  async updateSubscriptionPlan(id: string, plan: SubscriptionPlan): Promise<Library> {
    return this.update(id, { subscription_plan: plan })
  }

  /**
   * Set active status
   */
  async setActiveStatus(id: string, isActive: boolean): Promise<Library> {
    return this.update(id, { is_active: isActive })
  }

  /**
   * Get libraries by subscription plan
   */
  async getBySubscriptionPlan(plan: SubscriptionPlan): Promise<Library[]> {
    try {
      const { data, error } = await supabase
        .from('libraries')
        .select('*')
        .eq('subscription_plan', plan)
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (error) throw error

      return data as Library[]
    } catch (error) {
      console.error('[LIBRARY-REPO] Error fetching libraries by plan:', error)
      throw error
    }
  }

  /**
   * Search libraries by name
   */
  async searchByName(query: string, limit = 10): Promise<Library[]> {
    try {
      const { data, error } = await supabase
        .from('libraries')
        .select('*')
        .ilike('name', `%${query}%`)
        .eq('is_active', true)
        .order('name')
        .limit(limit)

      if (error) throw error

      return data as Library[]
    } catch (error) {
      console.error('[LIBRARY-REPO] Error searching libraries:', error)
      throw error
    }
  }

  /**
   * Get all active libraries
   */
  async getAllActive(): Promise<Library[]> {
    try {
      const { data, error } = await supabase
        .from('libraries')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (error) throw error

      return data as Library[]
    } catch (error) {
      console.error('[LIBRARY-REPO] Error fetching active libraries:', error)
      throw error
    }
  }

  /**
   * Check if library name exists
   */
  async nameExists(name: string, excludeId?: string): Promise<boolean> {
    try {
      let query = supabase
        .from('libraries')
        .select('id')
        .ilike('name', name)

      if (excludeId) {
        query = query.neq('id', excludeId)
      }

      const { data, error } = await query

      if (error) throw error

      return data.length > 0
    } catch (error) {
      console.error('[LIBRARY-REPO] Error checking library name:', error)
      throw error
    }
  }

  /**
   * Invalidate cache for library
   */
  invalidateCache(id: string): void {
    libraryCache.invalidate(`library:${id}`)
    libraryCache.invalidatePattern(`library:owner:*`)
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    libraryCache.clear()
  }
}

// Export singleton instance
export const libraryRepository = new LibraryRepository()