"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { z } from "zod"
import { Textarea } from "@/components/ui/textarea"

const notificationSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(100),
  message: z.string().min(10, "Message must be at least 10 characters").max(500),
  type: z.enum(["info", "warning", "success", "error"]),
  targetAudience: z.enum(["all", "students", "managers", "specific"]),
  targetBranches: z.array(z.string()).optional(),
})

type NotificationInput = z.infer<typeof notificationSchema>

interface SendNotificationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  branches: Array<{ id: string; name: string }>
  onSubmit: (data: NotificationInput) => void
  isLoading?: boolean
}

export function SendNotificationModal({
  open,
  onOpenChange,
  branches,
  onSubmit,
  isLoading = false,
}: SendNotificationModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<NotificationInput>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      type: "info",
      targetAudience: "all",
    },
  })

  const targetAudience = watch("targetAudience")
  const selectedBranches = watch("targetBranches") || []

  const handleFormSubmit = (data: NotificationInput) => {
    onSubmit(data)
    reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in duration-300">
        <DialogHeader>
          <DialogTitle>Send Notification</DialogTitle>
          <DialogDescription>Create and send a notification to your users</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <label htmlFor="title" className="text-sm font-medium">
              Title *
            </label>
            <Input id="title" placeholder="Notification title" {...register("title")} disabled={isLoading} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          {/* Message */}
          <div className="space-y-2">
            <label htmlFor="message" className="text-sm font-medium">
              Message *
            </label>
            <Textarea
              id="message"
              placeholder="Notification message"
              {...register("message")}
              disabled={isLoading}
              rows={4}
            />
            {errors.message && <p className="text-xs text-destructive">{errors.message.message}</p>}
          </div>

          {/* Type */}
          <div className="space-y-2">
            <label htmlFor="type" className="text-sm font-medium">
              Notification Type *
            </label>
            <Select defaultValue="info" onValueChange={(value) => setValue("type", value as any)}>
              <SelectTrigger id="type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
            {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
          </div>

          {/* Target Audience */}
          <div className="space-y-2">
            <label htmlFor="audience" className="text-sm font-medium">
              Target Audience *
            </label>
            <Select defaultValue="all" onValueChange={(value) => setValue("targetAudience", value as any)}>
              <SelectTrigger id="audience">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="students">Students Only</SelectItem>
                <SelectItem value="managers">Managers Only</SelectItem>
                <SelectItem value="specific">Specific Branches</SelectItem>
              </SelectContent>
            </Select>
            {errors.targetAudience && <p className="text-xs text-destructive">{errors.targetAudience.message}</p>}
          </div>

          {/* Target Branches */}
          {targetAudience === "specific" && (
            <div className="space-y-3">
              <label className="text-sm font-medium">Select Branches</label>
              <div className="grid grid-cols-2 gap-3">
                {branches.map((branch) => (
                  <div key={branch.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={branch.id}
                      checked={selectedBranches.includes(branch.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setValue("targetBranches", [...selectedBranches, branch.id])
                        } else {
                          setValue(
                            "targetBranches",
                            selectedBranches.filter((b) => b !== branch.id),
                          )
                        }
                      }}
                      disabled={isLoading}
                    />
                    <label htmlFor={branch.id} className="text-sm cursor-pointer">
                      {branch.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1 bg-transparent"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={isLoading}>
              {isLoading ? "Sending..." : "Send Notification"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
