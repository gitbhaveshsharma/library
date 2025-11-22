"use client"

import type { BranchStudent } from "@/lib/types"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDate } from "@/lib/utils/format"

interface BranchStudentsTableProps {
  students: BranchStudent[]
  branchName: string
}

const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  pending: "secondary",
  blocked: "destructive",
  inactive: "outline",
}

export function BranchStudentsTable({ students, branchName }: BranchStudentsTableProps) {
  return (
    <Card className="animate-in fade-in duration-500">
      <CardHeader>
        <CardTitle>Students in {branchName}</CardTitle>
        <CardDescription>{students.length} students enrolled</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Joined Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.map((student) => (
                <TableRow key={student.id} className="hover:bg-muted/50 transition-colors">
                  <TableCell className="font-medium">{student.studentName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{student.studentEmail}</TableCell>
                  <TableCell className="text-sm">{formatDate(student.joinedAt)}</TableCell>
                  <TableCell>
                    <Badge variant={statusColors[student.status]}>
                      {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
