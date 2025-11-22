"use client"

import { useEffect, useState } from "react"
import type { User } from "@/lib/types"
import { getAuthUser } from "@/lib/utils/auth"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
export function Header() {
  const [user, setUser] = useState<User | null>(null)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  useEffect(() => {
    setUser(getAuthUser())
  }, [])

  if (!user) return null

  return (
    <header className="sticky top-0 z-20 border-b bg-card/50 backdrop-blur-[18px] border-border/50 animate-in fade-in duration-300">
      <div className="flex items-center justify-between pl-14 pr-6 py-4 md:pl-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Dashboard</h2>
          {/* <p className="text-sm text-muted-foreground">Welcome back, {user.fullName}</p> */}
        </div>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5 text-muted-foreground hover:text-accent transition-colors" />
            <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full animate-pulse"></span>
          </Button>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium">{user.fullName}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <Avatar>
              <AvatarImage src={user.avatar || "/placeholder.svg"} alt={user.fullName} />
              <AvatarFallback>{user.fullName.charAt(0)}</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </div>
    </header>
  )
}
