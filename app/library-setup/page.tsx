"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { getAuthUser, hasLibrary } from "@/lib/utils/auth"
import { LibrarySetupForm } from "@/components/auth/library-setup-form"

export default function LibrarySetupPage() {
  const router = useRouter()

  useEffect(() => {
    const user = getAuthUser()
    if (!user) {
      router.push("/login")
    } else if (hasLibrary()) {
      router.push("/dashboard")
    }
  }, [router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <div className="w-full max-w-md">
        <LibrarySetupForm />
      </div>
    </div>
  )
}
