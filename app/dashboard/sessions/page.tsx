"use client"

import { useState, useMemo } from "react"
import { dummySessions, dummyBranches } from "@/lib/dummy-data"
import { SessionListItem } from "@/components/sessions/session-list-item"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertCircle, CheckCircle, Clock, Search } from "lucide-react"

export default function SessionsPage() {
  const [selectedBranch, setSelectedBranch] = useState<string>("branch-1")
  const [searchQuery, setSearchQuery] = useState("")
  const [sessions, setSessions] = useState(dummySessions)

  const branchSessions = useMemo(() => {
    return sessions[selectedBranch] || []
  }, [selectedBranch, sessions])

  const filteredSessions = useMemo(() => {
    return branchSessions.filter(
      (s) =>
        s.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.studentEmail.toLowerCase().includes(searchQuery.toLowerCase()),
    )
  }, [branchSessions, searchQuery])

  const activeSessions = filteredSessions.filter((s) => s.status === "active")
  const completedSessions = filteredSessions.filter((s) => s.status === "completed")

  const handleStopSession = (sessionId: string) => {
    setSessions((prev) => ({
      ...prev,
      [selectedBranch]: prev[selectedBranch].map((s) =>
        s.id === sessionId ? { ...s, status: "completed" as const, endTime: new Date() } : s,
      ),
    }))
  }

  const handleSendWarning = (sessionId: string) => {
    setSessions((prev) => ({
      ...prev,
      [selectedBranch]: prev[selectedBranch].map((s) =>
        s.id === sessionId ? { ...s, warningCount: s.warningCount + 1 } : s,
      ),
    }))
  }

  const stats = [
    {
      label: "Active Sessions",
      value: activeSessions.length,
      icon: AlertCircle,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      label: "Completed",
      value: completedSessions.length,
      icon: CheckCircle,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      label: "Total Sessions",
      value: filteredSessions.length,
      icon: Clock,
      color: "text-primary",
      bgColor: "bg-blue-50",
    },
  ]

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Sessions Management</h1>
        <p className="text-muted-foreground mt-2 text-sm sm:text-base">
          Monitor and manage active sessions across branches
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className="animate-in fade-in duration-300">
              <CardContent className="p-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{stat.label}</p>
                    <p className="text-xl sm:text-3xl font-bold mt-1 sm:mt-2">{stat.value}</p>
                  </div>
                  <div className={`${stat.bgColor} p-2 sm:p-3 rounded-lg flex-shrink-0 ml-3`}>
                    <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-end">
        <div className="flex-1 min-w-0">
          <label className="text-sm font-medium text-foreground mb-2 block">Select Branch</label>
          <Select value={selectedBranch} onValueChange={setSelectedBranch}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dummyBranches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 min-w-0">
          <label className="text-sm font-medium text-foreground mb-2 block">Search Sessions</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full"
            />
          </div>
        </div>
      </div>

      {/* Sessions Tabs */}
      <Tabs defaultValue="active" className="space-y-4">
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="active" className="truncate">
            Active ({activeSessions.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="truncate">
            Completed ({completedSessions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-3">
          {activeSessions.length > 0 ? (
            <div className="space-y-3">
              {activeSessions.map((session) => (
                <SessionListItem
                  key={session.id}
                  session={session}
                  onStopSession={handleStopSession}
                  onSendWarning={handleSendWarning}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-muted-foreground">No active sessions</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-3">
          {completedSessions.length > 0 ? (
            <div className="space-y-3">
              {completedSessions.map((session) => (
                <SessionListItem
                  key={session.id}
                  session={session}
                  onStopSession={handleStopSession}
                  onSendWarning={handleSendWarning}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-muted-foreground">No completed sessions</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}