"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { getAuthUser } from "@/lib/utils/auth"
import { LoginForm } from "@/components/auth/login-form"

export default function LoginPage() {
  const router = useRouter()

  useEffect(() => {
    const user = getAuthUser()
    if (user) {
      router.push("/dashboard")
    }
  }, [router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <div className="w-full max-w-md">
        <LoginForm />
      </div>
    </div>
  )
}
