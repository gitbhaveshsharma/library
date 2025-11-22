"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { getAuthUser } from "@/lib/utils/auth"

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    const user = getAuthUser()
    if (user) {
      router.push("/dashboard")
    } else {
      router.push("/login")
    }
  }, [router])

  return null
}
