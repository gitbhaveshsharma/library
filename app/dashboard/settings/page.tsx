"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { dummyLibrary, currentUser } from "@/lib/dummy-data"
import { formatDate } from "@/lib/utils/format"
import { Mail, Phone, MapPin, Globe } from "lucide-react"

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground">Manage your library and account settings</p>
      </div>

      {/* Library Information */}
      <Card className="animate-in fade-in duration-500">
        <CardHeader>
          <CardTitle>Library Information</CardTitle>
          <CardDescription>Your library's details and configuration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Library Name</p>
              <p className="text-lg font-semibold">{dummyLibrary.name}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Subscription Plan</p>
              <p className="text-lg font-semibold capitalize">{dummyLibrary.subscriptionPlan}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Created</p>
              <p className="text-lg font-semibold">{formatDate(dummyLibrary.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              <p className="text-lg font-semibold">{dummyLibrary.isActive ? "Active" : "Inactive"}</p>
            </div>
          </div>

          {dummyLibrary.description && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">Description</p>
              <p className="text-foreground">{dummyLibrary.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card className="animate-in fade-in duration-500">
        <CardHeader>
          <CardTitle>Contact Information</CardTitle>
          <CardDescription>Library contact details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {dummyLibrary.email && (
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{dummyLibrary.email}</p>
              </div>
            </div>
          )}
          {dummyLibrary.contactNumber && (
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-medium">{dummyLibrary.contactNumber}</p>
              </div>
            </div>
          )}
          {dummyLibrary.address && (
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Address</p>
                <p className="font-medium">{dummyLibrary.address}</p>
              </div>
            </div>
          )}
          {dummyLibrary.website && (
            <div className="flex items-center gap-3">
              <Globe className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Website</p>
                <p className="font-medium">{dummyLibrary.website}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Account Information */}
      <Card className="animate-in fade-in duration-500">
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
          <CardDescription>Your personal account details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Full Name</p>
              <p className="text-lg font-semibold">{currentUser.fullName}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-lg font-semibold">{currentUser.email}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Role</p>
              <p className="text-lg font-semibold capitalize">
                {currentUser.role === "SA" && "Super Admin"}
                {currentUser.role === "A" && "Admin"}
                {currentUser.role === "M" && "Manager"}
                {currentUser.role === "S" && "Student"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
