"use client"

import type { Branch, BranchManager } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MapPin, Users, Edit2, Eye } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface BranchCardProps {
  branch: Branch
  manager?: BranchManager
  studentCount: number
  onEdit: (branch: Branch) => void
  onViewStudents: (branch: Branch) => void
}

export function BranchCard({ branch, manager, studentCount, onEdit, onViewStudents }: BranchCardProps) {
  return (
    <Card className="animate-in fade-in duration-500 hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle>{branch.name}</CardTitle>
            <CardDescription className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {branch.address}
            </CardDescription>
          </div>
          <Badge variant={branch.isActive ? "default" : "secondary"}>{branch.isActive ? "Active" : "Inactive"}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{branch.description}</p>

        {/* Manager Info */}
        {manager && (
          <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={manager.avatar || "/placeholder.svg"} alt={manager.name} />
              <AvatarFallback>{manager.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{manager.name}</p>
              <p className="text-xs text-muted-foreground truncate">{manager.email}</p>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-muted p-2">
            <p className="text-xs text-muted-foreground">Students</p>
            <p className="text-lg font-bold flex items-center gap-1">
              <Users className="h-4 w-4" />
              {studentCount}
            </p>
          </div>
          <div className="rounded-lg bg-muted p-2">
            <p className="text-xs text-muted-foreground">Capacity</p>
            <p className="text-lg font-bold">{branch.capacity || "N/A"}</p>
          </div>
        </div>

        {/* Amenities */}
        {branch.amenities && branch.amenities.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium">Amenities</p>
            <div className="flex flex-wrap gap-1">
              {branch.amenities.map((amenity) => (
                <Badge key={amenity} variant="outline" className="text-xs">
                  {amenity}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            className="flex-1 gap-2 bg-transparent"
            onClick={() => onViewStudents(branch)}
          >
            <Eye className="h-4 w-4" />
            View
          </Button>
          <Button variant="outline" className="flex-1 gap-2 bg-transparent" onClick={() => onEdit(branch)}>
            <Edit2 className="h-4 w-4" />
            Edit
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
