"use client"

import type { Notification } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertCircle, Info, CheckCircle, XCircle, Trash2, Edit2 } from "lucide-react"
import { formatDate } from "@/lib/utils/format"

interface NotificationCardProps {
  notification: Notification
  onEdit: (notification: Notification) => void
  onDelete: (id: string) => void
}

export function NotificationCard({ notification, onEdit, onDelete }: NotificationCardProps) {
  const getIcon = () => {
    // icons rendered in white so the wrapper circle controls color
    switch (notification.type) {
      case "warning":
        return <AlertCircle className="h-5 w-5" />
      case "success":
        return <CheckCircle className="h-5 w-5" />
      case "error":
        return <XCircle className="h-5 w-5" />
      default:
        return <Info className="h-5 w-5" />
    }
  }

  const getAccent = () => {
    switch (notification.type) {
      case "warning":
        return { border: "border-l-yellow-400", bg: "bg-yellow-500" }
      case "success":
        return { border: "border-l-green-400", bg: "bg-green-500" }
      case "error":
        return { border: "border-l-red-400", bg: "bg-red-500" }
      default:
        return { border: "border-l-blue-400", bg: "bg-blue-500" }
    }
  }

  const readPercentage = Math.round((notification.readCount / notification.totalRecipients) * 100)

  const accent = getAccent()

  return (
    <Card className={`border ${accent.border} bg-card rounded-lg shadow-sm hover:shadow-md transition-shadow duration-150`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-4 w-full">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={`flex items-center justify-center h-9 w-9 rounded-full ${accent.bg} text-white shrink-0`}>{getIcon()}</div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-base font-semibold truncate">{notification.title}</CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-1 truncate">
                {formatDate(notification.sentAt)}
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="shrink-0 text-xs">
            {notification.targetAudience === "all"
              ? "All Users"
              : notification.targetAudience === "students"
                ? "Students"
                : notification.targetAudience === "managers"
                  ? "Managers"
                  : "Specific"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <p className="text-sm text-foreground leading-relaxed">{notification.message}</p>

        {/* Read Stats */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Read Rate</span>
            <span className="font-medium text-muted-foreground">{readPercentage}%</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="bg-linear-to-r from-primary to-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${readPercentage}%` }}
            />
          </div>
        </div>

        {/* Target Branches */}
        {notification.targetBranches && notification.targetBranches.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Target Branches</p>
            <div className="flex flex-wrap gap-2">
              {notification.targetBranches.map((branch) => (
                <Badge key={branch} variant="secondary" className="text-xs px-2 py-1">
                  {branch}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2">
          <div className="flex gap-3 flex-col sm:flex-row">
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 justify-center gap-2 border border-border"
              onClick={() => onEdit(notification)}
            >
              <Edit2 className="h-4 w-4" />
              Edit
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="flex-1 justify-center gap-2"
              onClick={() => onDelete(notification.id)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}