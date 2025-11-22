// Authentication utility functions
import type { User } from "../types"

// Simulate auth state in localStorage
const AUTH_KEY = "library_auth_user"
const LIBRARY_KEY = "library_data"

export function setAuthUser(user: User) {
  if (typeof window !== "undefined") {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user))
  }
}

export function getAuthUser(): User | null {
  if (typeof window !== "undefined") {
    const user = localStorage.getItem(AUTH_KEY)
    return user ? JSON.parse(user) : null
  }
  return null
}

export function clearAuthUser() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(AUTH_KEY)
    localStorage.removeItem(LIBRARY_KEY)
  }
}

export function setLibraryData(libraryId: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LIBRARY_KEY, libraryId)
  }
}

export function getLibraryData(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem(LIBRARY_KEY)
  }
  return null
}

export function hasLibrary(): boolean {
  return getLibraryData() !== null
}
