"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, Controller } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { branchSchema, type BranchInput } from "@/lib/schemas"
import type { Branch, BranchManager } from "@/lib/types"
import { Textarea } from "@/components/ui/textarea"

interface BranchEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  branch: Branch | null
  managers: BranchManager[]
  onSubmit: (data: BranchInput) => void
  isLoading?: boolean
}

export function BranchEditModal({
  open,
  onOpenChange,
  branch,
  managers,
  onSubmit,
  isLoading = false,
}: BranchEditModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    control,
    reset,
  } = useForm<BranchInput>({
    resolver: zodResolver(branchSchema),
    values: branch
      ? {
          name: branch.name,
          description: branch.description,
          address: branch.address,
          wifiSsid: branch.wifiSsid,
          wifiPassword: branch.wifiPassword,
          qrCodeData: branch.qrCodeData,
          capacity: branch.capacity,
          managerId: branch.managerId,
          amenities: branch.amenities,
          isActive: branch.isActive,
          operatingHours: branch.operatingHours,
        }
      : undefined,
  })

  const handleFormSubmit = (data: BranchInput) => {
    onSubmit(data)
    reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto animate-in fade-in duration-300">
        <DialogHeader>
          <DialogTitle>Edit Branch Details</DialogTitle>
          <DialogDescription>Update branch information and settings</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Basic Information</h3>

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
              <Textarea
                id="description"
                placeholder="Branch description"
                {...register("description")}
                disabled={isLoading}
                rows={3}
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
          </div>

          {/* Capacity & Manager */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Capacity & Management</h3>

            <div className="grid grid-cols-2 gap-4">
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
                <Select
                  defaultValue={branch?.managerId || "none"} // Updated default value to be a non-empty string
                  onValueChange={(value) => setValue("managerId", value)}
                >
                  <SelectTrigger id="manager">
                    <SelectValue placeholder="Select a manager" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem> // Updated value prop to be a non-empty string
                    {managers.map((manager) => (
                      <SelectItem key={manager.id} value={manager.id}>
                        {manager.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.managerId && <p className="text-xs text-destructive">{errors.managerId.message}</p>}
              </div>
            </div>
          </div>

          {/* WiFi Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">WiFi Information</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="wifiSsid" className="text-sm font-medium">
                  WiFi SSID
                </label>
                <Input
                  id="wifiSsid"
                  placeholder="Network name"
                  {...register("wifiSsid")}
                  disabled={isLoading}
                />
                {errors.wifiSsid && <p className="text-xs text-destructive">{errors.wifiSsid.message}</p>}
              </div>

              <div className="space-y-2">
                <label htmlFor="wifiPassword" className="text-sm font-medium">
                  WiFi Password
                </label>
                <Input
                  id="wifiPassword"
                  type="password"
                  placeholder="••••••••"
                  {...register("wifiPassword")}
                  disabled={isLoading}
                />
                {errors.wifiPassword && <p className="text-xs text-destructive">{errors.wifiPassword.message}</p>}
              </div>
            </div>
          </div>

          {/* QR Code */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">QR Code</h3>

            <div className="space-y-2">
              <label htmlFor="qrCodeData" className="text-sm font-medium">
                QR Code Data
              </label>
              <Textarea
                id="qrCodeData"
                placeholder="QR code data or URL"
                {...register("qrCodeData")}
                disabled={isLoading}
                rows={2}
              />
              {errors.qrCodeData && <p className="text-xs text-destructive">{errors.qrCodeData.message}</p>}
            </div>
          </div>

          {/* Amenities */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Amenities</h3>

            <div className="space-y-2">
              <label className="text-sm font-medium">Select Amenities</label>
              <div className="grid grid-cols-2 gap-3">
                {["WiFi", "Parking", "Cafeteria", "Study Rooms", "Computer Lab", "Library"].map((amenity) => (
                  <div key={amenity} className="flex items-center space-x-2">
                    <Checkbox
                      id={amenity}
                      checked={(branch?.amenities || []).includes(amenity)}
                      onCheckedChange={(checked) => {
                        const current = branch?.amenities || []
                        if (checked) {
                          setValue("amenities", [...current, amenity])
                        } else {
                          setValue(
                            "amenities",
                            current.filter((a) => a !== amenity)
                          )
                        }
                      }}
                      disabled={isLoading}
                    />
                    <label htmlFor={amenity} className="text-sm cursor-pointer">
                      {amenity}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Status */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm">Status</h3>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="isActive"
                checked={branch?.isActive ?? true}
                onCheckedChange={(checked) => setValue("isActive", checked as boolean)}
                disabled={isLoading}
              />
              <label htmlFor="isActive" className="text-sm cursor-pointer">
                Branch is Active
              </label>
            </div>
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
              {isLoading ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
