"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { BarChart3, GitBranch, LogOut, Settings, Menu, X } from "lucide-react"
import { Clock, Users, CheckCircle, Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { clearAuthUser } from "@/lib/utils/auth"

const navItems = [
  {
    label: "Analytics",
    href: "/dashboard",
    icon: BarChart3,
  },
  {
    label: "Branches",
    href: "/dashboard/branches",
    icon: GitBranch,
  },
  {
    label: "Sessions",
    href: "/dashboard/sessions",
    icon: Clock,
  },
  {
    label: "Students",
    href: "/dashboard/students",
    icon: Users,
  },
  {
    label: "Approvals",
    href: "/dashboard/approvals",
    icon: CheckCircle,
  },
  {
    label: "Notifications",
    href: "/dashboard/notifications",
    icon: Bell,
  },
  {
    label: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
  },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  // Local state to manage mobile sidebar open/close
  const [isMobile, setIsMobile] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      // if we switch to desktop, ensure sidebar is open
      if (!mobile) {
        setIsOpen(true)
      }
    }

    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  useEffect(() => {
    // close sidebar on navigation when on mobile
    if (isMobile) {
      setIsOpen(false)
    }
  }, [pathname, isMobile])

  const handleLogout = () => {
    clearAuthUser()
    router.push("/")
  }

  const sidebarClass = `fixed left-0 top-0 z-40 h-screen w-64 border-r border-border/50 bg-card/50 backdrop-blur-[18px] animate-in slide-in-from-left duration-300 transition-transform md:translate-x-0 ${isMobile && !isOpen ? "-translate-x-full" : "translate-x-0"
    }`

  return (
    <>
      {/* Mobile Menu Button */}
      {isMobile && !isOpen && (
        <Button
          variant="ghost"
          size="icon"
          className="fixed top-4 left-4 z-40 md:hidden bg-card/80 backdrop-blur-sm p-2 rounded-md shadow-sm hover:bg-card/90"
          onClick={() => setIsOpen(true)}
        >
          <Menu className="h-6 w-6" />
        </Button>
      )}

      {/* Overlay for mobile */}
      {isMobile && isOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setIsOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={sidebarClass}>
        <div className="relative flex h-full flex-col">
          {/* Close (inside sidebar) - positioned at top-right */}
          <div className="absolute top-3 right-3 md:hidden">
            <Button variant="ghost" size="icon" className="p-1" onClick={() => setIsOpen(false)}>
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Logo */}
          <div className="border-b border-border px-6 py-4">
            <h1 className="text-xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
              LibraryHub
            </h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-2 px-3 py-4 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link key={item.href} href={item.href}>
                  <Button variant={isActive ? "default" : "ghost"} className="w-full justify-start gap-2">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Button>
                </Link>
              )
            })}
          </nav>

          {/* Logout */}
          <div className="border-t border-border p-3">
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="truncate">Logout</span>
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}
