"use client"

import { useState } from "react"
import type { Student } from "@/lib/types"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, CheckCircle, Ban, Trash2 } from "lucide-react"
import { toast } from "react-toastify"

interface StudentPopoverProps {
  student: Student
  onApprove: (studentId: string) => void
  onBlock: (studentId: string) => void
  onRemove: (studentId: string) => void
}

export function StudentPopover({ student, onApprove, onBlock, onRemove }: StudentPopoverProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleApprove = async () => {
    setIsLoading(true)
    try {
      onApprove(student.id)
      toast.success(`${student.studentName} approved`)
      setIsOpen(false)
    } catch (error) {
      toast.error("Failed to approve student")
    } finally {
      setIsLoading(false)
    }
  }

  const handleBlock = async () => {
    setIsLoading(true)
    try {
      onBlock(student.id)
      toast.warning(`${student.studentName} blocked`)
      setIsOpen(false)
    } catch (error) {
      toast.error("Failed to block student")
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemove = async () => {
    setIsLoading(true)
    try {
      onRemove(student.id)
      toast.success(`${student.studentName} removed`)
      setIsOpen(false)
    } catch (error) {
      toast.error("Failed to remove student")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48" align="end">
        <div className="space-y-2">
          {student.status === "pending" && (
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2 bg-transparent"
              onClick={handleApprove}
              disabled={isLoading}
            >
              <CheckCircle className="h-4 w-4" />
              Approve
            </Button>
          )}
          {student.status !== "blocked" && (
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2 text-yellow-600 hover:text-yellow-700 bg-transparent"
              onClick={handleBlock}
              disabled={isLoading}
            >
              <Ban className="h-4 w-4" />
              Block
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2 text-destructive hover:text-destructive bg-transparent"
            onClick={handleRemove}
            disabled={isLoading}
          >
            <Trash2 className="h-4 w-4" />
            Remove
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
