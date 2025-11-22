"use client"

import { useState } from "react"
import { Plus, Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NotificationCard } from "@/components/notifications/notification-card"
import { SendNotificationModal } from "@/components/notifications/send-notification-modal"
import { dummyNotifications, dummyBranches } from "@/lib/dummy-data"
import type { Notification } from "@/lib/types"

interface NotificationInput {
  title: string
  message: string
  type: "info" | "warning" | "success" | "error"
  targetAudience: "all" | "students" | "managers" | "specific"
  targetBranches?: string[]
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>(dummyNotifications)
  const [sendModalOpen, setSendModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSendNotification = async (data: NotificationInput) => {
    setIsLoading(true)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    const newNotification: Notification = {
      id: `notif-${Date.now()}`,
      libraryId: "lib-1",
      title: data.title,
      message: data.message,
      type: data.type,
      targetAudience: data.targetAudience,
      targetBranches: data.targetBranches || [],
      sentAt: new Date(),
      readCount: 0,
      totalRecipients: calculateTotalRecipients(data.targetAudience),
      isActive: true,
    }

    setNotifications(prev => [newNotification, ...prev])
    setSendModalOpen(false)
    setIsLoading(false)
  }

  const calculateTotalRecipients = (audience: string): number => {
    switch (audience) {
      case "all": return 150
      case "students": return 120
      case "managers": return 30
      case "specific": return 75
      default: return 0
    }
  }

  const handleDeleteNotification = async (id: string) => {
    if (!confirm("Are you sure you want to delete this notification?")) {
      return
    }

    setIsLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    setNotifications(prev => prev.filter((n) => n.id !== id))
    setIsLoading(false)
  }

  const handleEditNotification = (notification: Notification) => {
    // For now, just log to console
    // In a real app, you would open an edit modal with the notification data
    console.log("Edit notification:", notification)
    alert(`Edit functionality for: ${notification.title}`)
  }

  // Calculate statistics
  const totalRecipients = notifications.reduce((sum, n) => sum + n.totalRecipients, 0)
  const totalRead = notifications.reduce((sum, n) => sum + n.readCount, 0)
  const avgReadRate = totalRecipients > 0 ? Math.round((totalRead / totalRecipients) * 100) : 0

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Bell className="h-8 w-8" />
            Notifications
          </h1>
          <p className="text-muted-foreground">Send and manage notifications to your users</p>
        </div>
        <Button
          onClick={() => setSendModalOpen(true)}
          className="sm:w-auto w-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          Send Notification
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Notifications</p>
          <p className="text-3xl font-bold mt-2">{notifications.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Recipients</p>
          <p className="text-3xl font-bold mt-2">{totalRecipients.toLocaleString()}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">Average Read Rate</p>
          <p className="text-3xl font-bold mt-2">{avgReadRate}%</p>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Recent Notifications</h2>

        {notifications.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {notifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                onEdit={handleEditNotification}
                onDelete={handleDeleteNotification}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-muted/50 p-8 text-center">
            <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
            <p className="text-muted-foreground">No notifications yet. Send your first notification!</p>
            <Button
              onClick={() => setSendModalOpen(true)}
              className="mt-4"
            >
              <Plus className="h-4 w-4 mr-2" />
              Send Notification
            </Button>
          </div>
        )}
      </div>

      {/* Send Notification Modal */}
      <SendNotificationModal
        open={sendModalOpen}
        onOpenChange={setSendModalOpen}
        branches={dummyBranches.map((b) => ({ id: b.id, name: b.name }))}
        onSubmit={handleSendNotification}
        isLoading={isLoading}
      />
    </div>
  )
}