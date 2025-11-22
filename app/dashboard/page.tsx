"use client"

import { Users, BookOpen, TrendingUp, Clock } from "lucide-react"
import { StatsCard } from "@/components/dashboard/stats-card"
import { AnalyticsChart } from "@/components/dashboard/analytics-chart"
import { dummyAnalytics } from "@/lib/dummy-data"

export default function AnalyticsPage() {
  const latestData = dummyAnalytics[dummyAnalytics.length - 1]
  const previousData = dummyAnalytics[dummyAnalytics.length - 2]

  const sessionsTrend = {
    value: ((latestData.totalSessions - previousData.totalSessions) / previousData.totalSessions) * 100,
    isPositive: latestData.totalSessions > previousData.totalSessions,
  }

  const studentsTrend = {
    value: ((latestData.totalStudents - previousData.totalStudents) / previousData.totalStudents) * 100,
    isPositive: latestData.totalStudents > previousData.totalStudents,
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Analytics</h1>
        <p className="text-muted-foreground">Track your library's performance and engagement</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Sessions"
          value={latestData.totalSessions}
          description="Today's sessions"
          icon={BookOpen}
          trend={sessionsTrend}
        />
        <StatsCard
          title="Active Students"
          value={latestData.totalStudents}
          description="Currently active"
          icon={Users}
          trend={studentsTrend}
        />
        <StatsCard
          title="Avg Duration"
          value={`${latestData.avgSessionDuration}m`}
          description="Per session"
          icon={Clock}
        />
        <StatsCard
          title="Total Duration"
          value={`${(latestData.totalDurationMinutes / 60).toFixed(1)}h`}
          description="Today's total"
          icon={TrendingUp}
        />
      </div>

      {/* Charts */}
      <AnalyticsChart data={dummyAnalytics} />
    </div>
  )
}
