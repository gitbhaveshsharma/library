"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { librarySetupSchema, type LibrarySetupInput } from "@/lib/schemas"
import { setLibraryData } from "@/lib/utils/auth"

export function LibrarySetupForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<LibrarySetupInput>({
    resolver: zodResolver(librarySetupSchema),
    defaultValues: {
      subscriptionPlan: "free",
    },
  })

  const onSubmit = async (data: LibrarySetupInput) => {
    setIsLoading(true)
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Save library data
    setLibraryData("lib-1")

    // Redirect to dashboard
    router.push("/dashboard")
    setIsLoading(false)
  }

  return (
    <Card className="w-full max-w-md animate-in fade-in duration-500">
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl">Create Your Library</CardTitle>
        <CardDescription>Set up your library to get started</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Library Name *
            </label>
            <Input id="name" placeholder="Central Library" {...register("name")} disabled={isLoading} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="description" className="text-sm font-medium">
              Description
            </label>
            <Input
              id="description"
              placeholder="Brief description of your library"
              {...register("description")}
              disabled={isLoading}
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="library@example.com"
              {...register("email")}
              disabled={isLoading}
            />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="contactNumber" className="text-sm font-medium">
              Contact Number
            </label>
            <Input id="contactNumber" placeholder="+1234567890" {...register("contactNumber")} disabled={isLoading} />
            {errors.contactNumber && <p className="text-xs text-destructive">{errors.contactNumber.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="address" className="text-sm font-medium">
              Address
            </label>
            <Input
              id="address"
              placeholder="123 Main Street, City, State"
              {...register("address")}
              disabled={isLoading}
            />
            {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="plan" className="text-sm font-medium">
              Subscription Plan
            </label>
            <Select
              defaultValue="free"
              onValueChange={(value) => setValue("subscriptionPlan", value as LibrarySetupInput["subscriptionPlan"])}
            >
              <SelectTrigger id="plan">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="basic">Basic</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Creating Library..." : "Create Library"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
