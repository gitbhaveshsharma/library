"use client"

import { useState } from "react"
import { Plus } from 'lucide-react'
import { Button } from "@/components/ui/button"
import { BranchCard } from "@/components/branches/branch-card"
import { BranchStudentsTable } from "@/components/branches/branch-students-table"
import { CreateBranchModal } from "@/components/branches/create-branch-modal"
import { BranchEditModal } from "@/components/branches/branch-edit-modal"
import { CreateManagerModal } from "@/components/branches/create-manager-modal"
import { dummyBranches, dummyManagers, dummyBranchStudents } from "@/lib/dummy-data"
import type { Branch, BranchManager } from "@/lib/types"
import type { BranchInput, ManagerInput } from "@/lib/schemas"

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>(dummyBranches)
  const [managers, setManagers] = useState<BranchManager[]>(dummyManagers)
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [createBranchOpen, setCreateBranchOpen] = useState(false)
  const [editBranchOpen, setEditBranchOpen] = useState(false)
  const [createManagerOpen, setCreateManagerOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleCreateBranch = async (data: BranchInput) => {
    setIsLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 800))

    const newBranch: Branch = {
      id: `branch-${Date.now()}`,
      libraryId: "lib-1",
      managerId: data.managerId,
      name: data.name,
      description: data.description,
      address: data.address,
      wifiSsid: data.wifiSsid,
      wifiPassword: data.wifiPassword,
      qrCodeData: data.qrCodeData,
      capacity: data.capacity,
      amenities: data.amenities,
      isActive: data.isActive ?? true,
      operatingHours: data.operatingHours,
      createdAt: new Date(),
    }

    setBranches([...branches, newBranch])
    setCreateBranchOpen(false)
    setIsLoading(false)
  }

  // <CHANGE> Added edit branch handler
  const handleEditBranch = async (data: BranchInput) => {
    if (!editingBranch) return
    setIsLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 800))

    const updatedBranches = branches.map((b) =>
      b.id === editingBranch.id
        ? {
            ...b,
            name: data.name,
            description: data.description,
            address: data.address,
            wifiSsid: data.wifiSsid,
            wifiPassword: data.wifiPassword,
            qrCodeData: data.qrCodeData,
            capacity: data.capacity,
            managerId: data.managerId,
            amenities: data.amenities,
            isActive: data.isActive ?? true,
            operatingHours: data.operatingHours,
          }
        : b
    )

    setBranches(updatedBranches)
    setEditBranchOpen(false)
    setEditingBranch(null)
    setIsLoading(false)
  }

  const handleCreateManager = async (data: ManagerInput) => {
    setIsLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 800))

    const newManager: BranchManager = {
      id: `mgr-${Date.now()}`,
      name: data.name,
      email: data.email,
      phone: data.phone,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${data.name}`,
    }

    setManagers([...managers, newManager])
    setCreateManagerOpen(false)
    setIsLoading(false)
  }

  const getManagerForBranch = (managerId?: string): BranchManager | undefined => {
    return managers.find((m) => m.id === managerId)
  }

  const getStudentsForBranch = (branchId: string) => {
    return dummyBranchStudents[branchId] || []
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Branches</h1>
          <p className="text-muted-foreground">Manage your library branches and staff</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setCreateManagerOpen(true)} variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Add Manager
          </Button>
          <Button onClick={() => setCreateBranchOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Branch
          </Button>
        </div>
      </div>

      {/* Branches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {branches.map((branch) => (
          <BranchCard
            key={branch.id}
            branch={branch}
            manager={getManagerForBranch(branch.managerId)}
            studentCount={getStudentsForBranch(branch.id).length}
            onEdit={(b) => {
              setEditingBranch(b)
              setEditBranchOpen(true)
            }}
            onViewStudents={setSelectedBranch}
          />
        ))}
      </div>

      {/* Selected Branch Students Table */}
      {selectedBranch && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">{selectedBranch.name} - Students</h2>
            <Button variant="ghost" onClick={() => setSelectedBranch(null)}>
              Close
            </Button>
          </div>
          <BranchStudentsTable students={getStudentsForBranch(selectedBranch.id)} branchName={selectedBranch.name} />
        </div>
      )}

      {/* Modals */}
      <CreateBranchModal
        open={createBranchOpen}
        onOpenChange={setCreateBranchOpen}
        managers={managers}
        onSubmit={handleCreateBranch}
        isLoading={isLoading}
      />

      <BranchEditModal
        open={editBranchOpen}
        onOpenChange={setEditBranchOpen}
        branch={editingBranch}
        managers={managers}
        onSubmit={handleEditBranch}
        isLoading={isLoading}
      />

      <CreateManagerModal
        open={createManagerOpen}
        onOpenChange={setCreateManagerOpen}
        onSubmit={handleCreateManager}
        isLoading={isLoading}
      />
    </div>
  )
}
