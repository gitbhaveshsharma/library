"use client"

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { SessionAnalytics } from "@/lib/types"
import { formatDate } from "@/lib/utils/format"

interface AnalyticsChartProps {
  data: SessionAnalytics[]
}

export function AnalyticsChart({ data }: AnalyticsChartProps) {
  const chartData = data.map((item) => ({
    date: formatDate(item.date),
    sessions: item.totalSessions,
    students: item.totalStudents,
    duration: item.totalDurationMinutes,
    avgDuration: item.avgSessionDuration,
  }))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Line Chart - Sessions & Students Trend */}
      <Card className="animate-in fade-in duration-500">
        <CardHeader>
          <CardTitle className="text-lg">Session & Student Trends</CardTitle>
          <CardDescription>Weekly session count and student engagement</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" stroke="var(--color-text-secondary)" />
              <YAxis stroke="var(--color-text-secondary)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-surface)",
                  border: `1px solid var(--color-border)`,
                  borderRadius: "var(--radius-card)",
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="sessions"
                stroke="var(--color-primary)"
                strokeWidth={2}
                name="Sessions"
                dot={{ fill: "var(--color-primary)" }}
              />
              <Line
                type="monotone"
                dataKey="students"
                stroke="var(--color-success)"
                strokeWidth={2}
                name="Students"
                dot={{ fill: "var(--color-success)" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Bar Chart - Duration Analysis */}
      <Card className="animate-in fade-in duration-500">
        <CardHeader>
          <CardTitle className="text-lg">Session Duration Analysis</CardTitle>
          <CardDescription>Total and average session duration per week</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" stroke="var(--color-text-secondary)" />
              <YAxis stroke="var(--color-text-secondary)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--color-surface)",
                  border: `1px solid var(--color-border)`,
                  borderRadius: "var(--radius-card)",
                }}
              />
              <Legend />
              <Bar dataKey="duration" fill="var(--color-warning)" name="Total Duration (min)" radius={[8, 8, 0, 0]} />
              <Bar
                dataKey="avgDuration"
                fill="var(--color-secondary)"
                name="Avg Duration (min)"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
