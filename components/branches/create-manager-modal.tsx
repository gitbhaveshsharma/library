"use client"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { managerSchema, type ManagerInput } from "@/lib/schemas"

interface CreateManagerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: ManagerInput) => void
  isLoading?: boolean
}

export function CreateManagerModal({ open, onOpenChange, onSubmit, isLoading = false }: CreateManagerModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ManagerInput>({
    resolver: zodResolver(managerSchema),
  })

  const handleFormSubmit = (data: ManagerInput) => {
    onSubmit(data)
    reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md animate-in fade-in duration-300">
        <DialogHeader>
          <DialogTitle>Add New Manager</DialogTitle>
          <DialogDescription>Create a new branch manager account</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Full Name *
            </label>
            <Input id="name" placeholder="John Doe" {...register("name")} disabled={isLoading} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email *
            </label>
            <Input id="email" type="email" placeholder="john@library.com" {...register("email")} disabled={isLoading} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="phone" className="text-sm font-medium">
              Phone Number
            </label>
            <Input id="phone" placeholder="+1234567890" {...register("phone")} disabled={isLoading} />
            {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
          </div>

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
              {isLoading ? "Creating..." : "Add Manager"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
