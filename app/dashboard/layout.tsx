"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getAuthUser, hasLibrary } from "@/lib/utils/auth"
import { Sidebar } from "@/components/dashboard/sidebar"
import { Header } from "@/components/dashboard/header"
import LoadingSpinner from "@/components/ui/loading-spinner"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [isMobile, setIsMobile] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    const user = getAuthUser()
    if (!user) {
      router.push("/login")
      return
    } else if (!hasLibrary()) {
      router.push("/library-setup")
      return
    }

    // Only set authenticated to true if user has library
    setIsAuthenticated(true)

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768)
    }

    handleResize()
    window.addEventListener("resize", handleResize)

    // Set loading to false after a small delay to ensure checks are complete
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 100)

    return () => {
      window.removeEventListener("resize", handleResize)
      clearTimeout(timer)
    }
  }, [router])

  // Show full page loading spinner until authentication is verified
  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner title="Loading dashboard" size="lg" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className={`flex-1 ${isMobile ? "ml-0" : "ml-64"} flex flex-col transition-all duration-300`}>
        <Header />
        <main className="flex-1 overflow-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}