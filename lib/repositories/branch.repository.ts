/**
 * Branch Repository
 * Handles all database operations for branches, branch students, and QR codes with caching
 */

import { createClient } from '@/lib/supabase/client'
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
  QRCode,
  LocationCoordinates,
  BranchDistance,
} from '@/lib/types/branch.types'

const supabase = createClient()

// Cache implementation (same as library repo)
interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

class BranchCache {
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

const branchCache = new BranchCache()

export class BranchRepository {
  /**
   * Get branch by ID with caching
   */
  async getById(id: string, useCache = true): Promise<Branch | null> {
    const cacheKey = `branch:${id}`

    if (useCache) {
      const cached = branchCache.get<Branch>(cacheKey)
      if (cached) {
        console.log('[BRANCH-REPO] Cache hit for branch:', id)
        return cached
      }
    }

    try {
      const { data, error } = await supabase
        .from('branches')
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
        branchCache.set(cacheKey, data)
      }

      return data as Branch
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch by ID:', error)
      throw error
    }
  }

  /**
   * Get branch with manager info
   */
  async getWithManager(id: string): Promise<BranchWithManager | null> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .select(`
          *,
          manager:profiles!manager_id(
            id,
            full_name,
            email,
            phone,
            avatar_url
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

      return data as BranchWithManager
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch with manager:', error)
      throw error
    }
  }

  /**
   * Get branch with library info
   */
  async getWithLibrary(id: string): Promise<BranchWithLibrary | null> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .select(`
          *,
          library:libraries!library_id(
            id,
            name,
            subscription_plan,
            owner_id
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

      return data as BranchWithLibrary
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch with library:', error)
      throw error
    }
  }

  /**
   * Get branch with statistics
   */
  async getWithStats(id: string): Promise<BranchWithStats | null> {
    try {
      // First get the branch
      const branch = await this.getById(id)
      if (!branch) return null

      // Get statistics from related tables
      const { data: students, error: studentsError } = await supabase
        .from('branch_students')
        .select('id, status')
        .eq('branch_id', id)

      if (studentsError) throw studentsError

      const { data: activeSessions, error: activeSessionsError } = await supabase
        .from('punch_sessions')
        .select('id')
        .eq('branch_id', id)
        .is('end_time', null)

      if (activeSessionsError) throw activeSessionsError

      const { data: todaySessions, error: todaySessionsError } = await supabase
        .from('punch_sessions')
        .select('id, duration_minutes')
        .eq('branch_id', id)
        .gte('session_date', new Date().toISOString().split('T')[0])

      if (todaySessionsError) throw todaySessionsError

      const stats = {
        total_students: students?.length || 0,
        active_students: students?.filter((s: any) => s.status === 'active').length || 0,
        pending_students: students?.filter((s: any) => s.status === 'pending').length || 0,
        active_sessions: activeSessions?.length || 0,
        sessions_today: todaySessions?.length || 0,
        total_duration_today: todaySessions?.reduce((sum: number, s: any) => sum + (s.duration_minutes || 0), 0) || 0,
      }

      const result: BranchWithStats = {
        ...branch,
        stats,
      }

      return result
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch with stats:', error)
      throw error
    }
  }

  /**
   * Get branches by library ID
   */
  async getByLibraryId(libraryId: string): Promise<Branch[]> {
    const cacheKey = `branches:library:${libraryId}`

    const cached = branchCache.get<Branch[]>(cacheKey)
    if (cached) {
      console.log('[BRANCH-REPO] Cache hit for library branches:', libraryId)
      return cached
    }

    try {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .eq('library_id', libraryId)
        .eq('is_active', true)
        .order('name')

      if (error) throw error

      branchCache.set(cacheKey, data)

      return data as Branch[]
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branches by library:', error)
      throw error
    }
  }

  /**
   * Get branch by manager ID
   */
  async getByManagerId(managerId: string): Promise<Branch | null> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .eq('manager_id', managerId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      return data as Branch
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch by manager:', error)
      throw error
    }
  }

  /**
   * Create new branch
   */
  async create(input: BranchCreateInput): Promise<Branch> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .insert(input)
        .select()
        .single()

      if (error) throw error

      // Cache the new branch and invalidate library cache
      branchCache.set(`branch:${data.id}`, data)
      branchCache.invalidate(`branches:library:${data.library_id}`)

      return data as Branch
    } catch (error) {
      console.error('[BRANCH-REPO] Error creating branch:', error)
      throw error
    }
  }

  /**
   * Update branch
   */
  async update(id: string, input: BranchUpdateInput): Promise<Branch> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error

      // Update cache
      branchCache.set(`branch:${id}`, data)
      branchCache.invalidate(`branches:library:${data.library_id}`)

      return data as Branch
    } catch (error) {
      console.error('[BRANCH-REPO] Error updating branch:', error)
      throw error
    }
  }

  /**
   * Delete branch (soft delete)
   */
  async delete(id: string): Promise<void> {
    try {
      const branch = await this.getById(id)
      if (!branch) return

      const { error } = await supabase
        .from('branches')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', id)

      if (error) throw error

      // Invalidate cache
      this.invalidateCache(id)
      branchCache.invalidate(`branches:library:${branch.library_id}`)
    } catch (error) {
      console.error('[BRANCH-REPO] Error deleting branch:', error)
      throw error
    }
  }

  /**
   * Get branch by QR code
   */
  async getByQRCode(qrCodeData: string): Promise<Branch | null> {
    try {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .eq('qr_code_data', qrCodeData)
        .eq('is_active', true)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      return data as Branch
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch by QR code:', error)
      throw error
    }
  }

  /**
   * Search branches by name
   */
  async searchByName(query: string, libraryId?: string, limit = 10): Promise<Branch[]> {
    try {
      let dbQuery = supabase
        .from('branches')
        .select('*')
        .ilike('name', `%${query}%`)
        .eq('is_active', true)

      if (libraryId) {
        dbQuery = dbQuery.eq('library_id', libraryId)
      }

      const { data, error } = await dbQuery
        .order('name')
        .limit(limit)

      if (error) throw error

      return data as Branch[]
    } catch (error) {
      console.error('[BRANCH-REPO] Error searching branches:', error)
      throw error
    }
  }

  /**
   * Get branches within distance
   */
  async getBranchesNearLocation(
    coordinates: LocationCoordinates,
    radiusKm: number,
    limit = 10
  ): Promise<BranchDistance[]> {
    try {
      // Use PostGIS ST_DWithin function for distance-based queries
      const { data, error } = await supabase.rpc('get_branches_near_location', {
        lat: coordinates.latitude,
        lng: coordinates.longitude,
        radius_km: radiusKm,
        result_limit: limit,
      })

      if (error) throw error

      return data as BranchDistance[]
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching nearby branches:', error)
      throw error
    }
  }

  // =============================================================================
  // BRANCH STUDENTS OPERATIONS
  // =============================================================================

  /**
   * Get branch student by ID
   */
  async getBranchStudentById(id: string): Promise<BranchStudent | null> {
    try {
      const { data, error } = await supabase
        .from('branch_students')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      return data as BranchStudent
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch student:', error)
      throw error
    }
  }

  /**
   * Get branch student with profile
   */
  async getBranchStudentWithProfile(id: string): Promise<BranchStudentWithProfile | null> {
    try {
      const { data, error } = await supabase
        .from('branch_students')
        .select(`
          *,
          student:profiles!student_id(
            id,
            full_name,
            email,
            phone,
            avatar_url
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

      return data as BranchStudentWithProfile
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch student with profile:', error)
      throw error
    }
  }

  /**
   * Get students by branch ID
   */
  async getStudentsByBranchId(branchId: string, status?: BranchStudentStatus): Promise<BranchStudentWithProfile[]> {
    try {
      let query = supabase
        .from('branch_students')
        .select(`
          *,
          student:profiles!student_id(
            id,
            full_name,
            email,
            phone,
            avatar_url
          )
        `)
        .eq('branch_id', branchId)

      if (status) {
        query = query.eq('status', status)
      }

      const { data, error } = await query.order('joined_at', { ascending: false })

      if (error) throw error

      return data as BranchStudentWithProfile[]
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching branch students:', error)
      throw error
    }
  }

  /**
   * Get student's branch relationship
   */
  async getStudentBranchRelation(studentId: string, branchId: string): Promise<BranchStudent | null> {
    try {
      const { data, error } = await supabase
        .from('branch_students')
        .select('*')
        .eq('student_id', studentId)
        .eq('branch_id', branchId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      return data as BranchStudent
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching student branch relation:', error)
      throw error
    }
  }

  /**
   * Add student to branch
   */
  async addStudentToBranch(input: BranchStudentCreateInput): Promise<BranchStudent> {
    try {
      const { data, error } = await supabase
        .from('branch_students')
        .insert(input)
        .select()
        .single()

      if (error) throw error

      return data as BranchStudent
    } catch (error) {
      console.error('[BRANCH-REPO] Error adding student to branch:', error)
      throw error
    }
  }

  /**
   * Update branch student
   */
  async updateBranchStudent(id: string, input: BranchStudentUpdateInput): Promise<BranchStudent> {
    try {
      const { data, error } = await supabase
        .from('branch_students')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error

      return data as BranchStudent
    } catch (error) {
      console.error('[BRANCH-REPO] Error updating branch student:', error)
      throw error
    }
  }

  /**
   * Remove student from branch
   */
  async removeStudentFromBranch(studentId: string, branchId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('branch_students')
        .delete()
        .eq('student_id', studentId)
        .eq('branch_id', branchId)

      if (error) throw error
    } catch (error) {
      console.error('[BRANCH-REPO] Error removing student from branch:', error)
      throw error
    }
  }

  /**
   * Update student status in branch
   */
  async updateStudentStatus(
    studentId: string,
    branchId: string,
    status: BranchStudentStatus,
    approvedBy?: string
  ): Promise<BranchStudent> {
    const relation = await this.getStudentBranchRelation(studentId, branchId)
    if (!relation) {
      throw new Error('Student not found in branch')
    }

    return this.updateBranchStudent(relation.id, {
      status,
      approved_by: approvedBy || null,
    })
  }

  // =============================================================================
  // QR CODE OPERATIONS
  // =============================================================================

  /**
   * Get QR code by branch ID
   */
  async getQRCodeByBranchId(branchId: string): Promise<QRCode | null> {
    try {
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .eq('branch_id', branchId)
        .eq('is_active', true)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return null
        }
        throw error
      }

      return data as QRCode
    } catch (error) {
      console.error('[BRANCH-REPO] Error fetching QR code:', error)
      throw error
    }
  }

  /**
   * Update QR code scan count
   */
  async updateQRCodeScanCount(codeData: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('qr_codes')
        .update({
          scans_count: supabase.rpc('increment_scan_count'),
          last_scanned_at: new Date().toISOString(),
        })
        .eq('code_data', codeData)

      if (error) throw error
    } catch (error) {
      console.error('[BRANCH-REPO] Error updating QR scan count:', error)
      throw error
    }
  }

  /**
   * Invalidate cache for branch
   */
  invalidateCache(id: string): void {
    branchCache.invalidate(`branch:${id}`)
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    branchCache.clear()
  }
}

// Export singleton instance
export const branchRepository = new BranchRepository()