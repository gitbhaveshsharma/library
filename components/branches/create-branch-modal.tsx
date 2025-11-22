"use client"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { branchSchema, type BranchInput } from "@/lib/schemas"
import type { BranchManager } from "@/lib/types"

interface CreateBranchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  managers: BranchManager[]
  onSubmit: (data: BranchInput) => void
  isLoading?: boolean
}

export function CreateBranchModal({
  open,
  onOpenChange,
  managers,
  onSubmit,
  isLoading = false,
}: CreateBranchModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    reset,
  } = useForm<BranchInput>({
    resolver: zodResolver(branchSchema),
  })

  const handleFormSubmit = (data: BranchInput) => {
    onSubmit(data)
    reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md animate-in fade-in duration-300">
        <DialogHeader>
          <DialogTitle>Create New Branch</DialogTitle>
          <DialogDescription>Add a new branch to your library</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Branch Name *
            </label>
            <Input id="name" placeholder="Downtown Branch" {...register("name")} disabled={isLoading} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="description" className="text-sm font-medium">
              Description
            </label>
            <Input
              id="description"
              placeholder="Branch description"
              {...register("description")}
              disabled={isLoading}
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="address" className="text-sm font-medium">
              Address
            </label>
            <Input id="address" placeholder="123 Main Street" {...register("address")} disabled={isLoading} />
            {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="capacity" className="text-sm font-medium">
              Capacity
            </label>
            <Input
              id="capacity"
              type="number"
              placeholder="150"
              {...register("capacity", { valueAsNumber: true })}
              disabled={isLoading}
            />
            {errors.capacity && <p className="text-xs text-destructive">{errors.capacity.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="manager" className="text-sm font-medium">
              Assign Manager
            </label>
            <Select onValueChange={(value) => setValue("managerId", value)}>
              <SelectTrigger id="manager">
                <SelectValue placeholder="Select a manager" />
              </SelectTrigger>
              <SelectContent>
                {managers.map((manager) => (
                  <SelectItem key={manager.id} value={manager.id}>
                    {manager.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.managerId && <p className="text-xs text-destructive">{errors.managerId.message}</p>}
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
              {isLoading ? "Creating..." : "Create Branch"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
