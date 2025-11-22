"use client"

import { useState, useMemo } from "react"
import { format } from 'date-fns'
import { dummyStudents, dummyBranches } from "@/lib/dummy-data"
import { StudentPopover } from "@/components/students/student-popover"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Users, UserCheck, UserX, Clock } from "lucide-react"

export default function StudentsPage() {
  const [selectedBranch, setSelectedBranch] = useState<string>("branch-1")
  const [students, setStudents] = useState(dummyStudents)

  const branchStudents = useMemo(() => {
    return students[selectedBranch] || []
  }, [selectedBranch, students])

  const activeStudents = branchStudents.filter((s) => s.status === "active")
  const pendingStudents = branchStudents.filter((s) => s.status === "pending")
  const blockedStudents = branchStudents.filter((s) => s.status === "blocked")

  const handleApprove = (studentId: string) => {
    setStudents((prev) => ({
      ...prev,
      [selectedBranch]: prev[selectedBranch].map((s) => (s.id === studentId ? { ...s, status: "active" as const } : s)),
    }))
  }

  const handleBlock = (studentId: string) => {
    setStudents((prev) => ({
      ...prev,
      [selectedBranch]: prev[selectedBranch].map((s) =>
        s.id === studentId ? { ...s, status: "blocked" as const } : s,
      ),
    }))
  }

  const handleRemove = (studentId: string) => {
    setStudents((prev) => ({
      ...prev,
      [selectedBranch]: prev[selectedBranch].filter((s) => s.id !== studentId),
    }))
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800">Active</Badge>
      case "pending":
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>
      case "blocked":
        return <Badge className="bg-red-100 text-red-800">Blocked</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  const stats = [
    {
      label: "Total Students",
      value: branchStudents.length,
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      label: "Active",
      value: activeStudents.length,
      icon: UserCheck,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      label: "Pending",
      value: pendingStudents.length,
      icon: Clock,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
    },
    {
      label: "Blocked",
      value: blockedStudents.length,
      icon: UserX,
      color: "text-red-600",
      bgColor: "bg-red-50",
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-text-primary">Students Management</h1>
        <p className="text-text-secondary mt-2">Manage and monitor student accounts</p>
      </div>

      {/* Branch Selection */}
      <div className="flex gap-4 items-end">
        <div className="flex-1 max-w-xs">
          <label className="text-sm font-medium text-text-primary mb-2 block">Select Branch</label>
          <Select value={selectedBranch} onValueChange={setSelectedBranch}>
            <SelectTrigger>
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
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold mt-2">{stat.value}</p>
                  </div>
                  <div className={`${stat.bgColor} p-3 rounded-lg`}>
                    <Icon className={`h-6 w-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Students Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Students</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-semibold text-text-primary">Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-text-primary">Email</th>
                  <th className="text-left py-3 px-4 font-semibold text-text-primary">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-text-primary">Sessions</th>
                  <th className="text-left py-3 px-4 font-semibold text-text-primary">Total Duration</th>
                  <th className="text-left py-3 px-4 font-semibold text-text-primary">Joined</th>
                  <th className="text-right py-3 px-4 font-semibold text-text-primary">Actions</th>
                </tr>
              </thead>
              <tbody>
                {branchStudents.length > 0 ? (
                  branchStudents.map((student) => (
                    <tr key={student.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                      <td className="py-3 px-4 font-medium text-text-primary">{student.studentName}</td>
                      <td className="py-3 px-4 text-text-secondary">{student.studentEmail}</td>
                      <td className="py-3 px-4">{getStatusBadge(student.status)}</td>
                      <td className="py-3 px-4 text-text-secondary">{student.totalSessions}</td>
                      <td className="py-3 px-4 text-text-secondary">{student.totalDuration} min</td>
                      <td className="py-3 px-4 text-text-secondary">{format(new Date(student.joinedAt), 'MMM d, yyyy')}</td>
                      <td className="py-3 px-4 text-right">
                        <StudentPopover
                          student={student}
                          onApprove={handleApprove}
                          onBlock={handleBlock}
                          onRemove={handleRemove}
                        />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No students found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
