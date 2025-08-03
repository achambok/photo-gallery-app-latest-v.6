"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Folder, Plus } from "lucide-react"
import { apiClient } from "@/lib/api-client"

interface FolderDialogProps {
  isOpen: boolean
  onClose: () => void
  onFolderCreated: (folderName: string) => void
}

export function FolderDialog({ isOpen, onClose, onFolderCreated }: FolderDialogProps) {
  const [folderName, setFolderName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState("")

  const handleCreate = async () => {
    if (!folderName.trim()) {
      setError("Folder name is required")
      return
    }

    if (folderName.length > 50) {
      setError("Folder name must be less than 50 characters")
      return
    }

    // Check for invalid characters
    const invalidChars = /[<>:"/\\|?*]/
    if (invalidChars.test(folderName)) {
      setError("Folder name contains invalid characters")
      return
    }

    setIsCreating(true)
    setError("")

    try {
      const response = await apiClient.createFolder(folderName.trim())
      if (response.success) {
        onFolderCreated(folderName.trim())
        setFolderName("")
        onClose()
      } else {
        setError(response.error || "Failed to create folder")
      }
    } catch (error) {
      setError("Failed to create folder")
    } finally {
      setIsCreating(false)
    }
  }

  const handleClose = () => {
    setFolderName("")
    setError("")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Folder className="h-5 w-5" />
            Create New Folder
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="folder-name">Folder Name</Label>
            <Input
              id="folder-name"
              value={folderName}
              onChange={(e) => {
                setFolderName(e.target.value)
                setError("")
              }}
              placeholder="Enter folder name"
              maxLength={50}
              disabled={isCreating}
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Folder className="h-4 w-4" />
            <span>Files uploaded to this folder will be automatically tagged</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleClose} disabled={isCreating}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={isCreating || !folderName.trim()}>
              {isCreating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Folder
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
