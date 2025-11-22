"use client"

import { useState } from "react"
import type { Session } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, Clock, User, AlertTriangle, CheckCircle } from "lucide-react"
import { toast } from "react-toastify"
import { formatDistanceToNow } from "date-fns"

interface SessionListItemProps {
  session: Session
  onStopSession: (sessionId: string) => void
  onSendWarning: (sessionId: string) => void
}

export function SessionListItem({ session, onStopSession, onSendWarning }: SessionListItemProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleStopSession = async () => {
    setIsLoading(true)
    try {
      onStopSession(session.id)
      toast.success(`Session stopped for ${session.studentName}`)
    } catch (error) {
      toast.error("Failed to stop session")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendWarning = async () => {
    setIsLoading(true)
    try {
      onSendWarning(session.id)
      toast.warning(`Warning sent to ${session.studentName}`)
    } catch (error) {
      toast.error("Failed to send warning")
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 border-green-200"
      case "completed":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "warning":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <AlertCircle className="h-4 w-4" />
      case "completed":
        return <CheckCircle className="h-4 w-4" />
      case "warning":
        return <AlertTriangle className="h-4 w-4" />
      default:
        return null
    }
  }

  const duration = session.duration || Math.floor((Date.now() - session.startTime.getTime()) / 60000)

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors animate-in fade-in duration-300 gap-3">
      <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
        <div className="flex-shrink-0 mt-1 sm:mt-0">
          <User className="h-5 w-5 text-primary" />
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <p className="font-medium text-foreground truncate">{session.studentName}</p>
          <p className="text-sm text-muted-foreground truncate">{session.studentEmail}</p>

          <div className="flex flex-wrap items-center gap-3 sm:hidden">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{duration} min</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {formatDistanceToNow(session.startTime, { addSuffix: true })}
            </div>
            {session.warningCount > 0 && (
              <Badge variant="outline" className="bg-yellow-50 text-yellow-800 border-yellow-200 text-xs">
                <AlertTriangle className="h-3 w-3 mr-1" />
                {session.warningCount}
              </Badge>
            )}
          </div>
        </div>

        <div className="hidden sm:flex sm:items-center gap-4 flex-shrink-0 ml-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground flex-shrink-0">
            <Clock className="h-4 w-4" />
            <span>{duration} min</span>
          </div>
          <div className="text-sm text-muted-foreground flex-shrink-0 min-w-[120px]">
            {formatDistanceToNow(session.startTime, { addSuffix: true })}
          </div>
          {session.warningCount > 0 && (
            <Badge variant="outline" className="flex-shrink-0 bg-yellow-50 text-yellow-800 border-yellow-200">
              <AlertTriangle className="h-3 w-3 mr-1" />
              {session.warningCount} warning{session.warningCount > 1 ? "s" : ""}
            </Badge>
          )}
          <Badge className={`flex-shrink-0 border ${getStatusColor(session.status)}`}>
            {getStatusIcon(session.status)}
            <span className="ml-1 hidden xs:inline">
              {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
            </span>
            <span className="ml-1 xs:hidden">
              {session.status.charAt(0).toUpperCase()}
            </span>
          </Badge>
        </div>
      </div>

      {session.status === "active" && (
        <div className="flex gap-2 sm:ml-4 flex-shrink-0 w-full sm:w-auto">
          <Button
            size="sm"
            variant="outline"
            onClick={handleSendWarning}
            disabled={isLoading}
            className="flex-1 sm:flex-none bg-transparent min-w-0"
          >
            <AlertTriangle className="h-4 w-4 mr-1 flex-shrink-0" />
            <span className="truncate sm:whitespace-nowrap">Warning</span>
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={handleStopSession}
            disabled={isLoading}
            className="flex-1 sm:flex-none min-w-0"
          >
            <span className="truncate sm:whitespace-nowrap">Stop</span>
          </Button>
        </div>
      )}
    </div>
  )
} 