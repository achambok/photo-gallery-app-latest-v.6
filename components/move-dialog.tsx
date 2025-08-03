"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FolderOpen, Move } from "lucide-react"
import { apiClient } from "@/lib/api-client"

interface MoveDialogProps {
  isOpen: boolean
  onClose: () => void
  file: {
    id: string
    name: string
    folder?: string
  } | null
  folders: string[]
  onFileMoved: () => void
}

export function MoveDialog({ isOpen, onClose, file, folders, onFileMoved }: MoveDialogProps) {
  const [selectedFolder, setSelectedFolder] = useState("")
  const [isMoving, setIsMoving] = useState(false)

  if (!file) return null

  const availableFolders = folders.filter((folder) => folder !== file.folder)

  const handleMove = async () => {
    if (!selectedFolder) return

    setIsMoving(true)

    try {
      const response = await apiClient.moveFile(file.id, selectedFolder)
      if (response.success) {
        onFileMoved()
        onClose()
      }
    } catch (error) {
      console.error("Failed to move file:", error)
    } finally {
      setIsMoving(false)
    }
  }

  const handleClose = () => {
    setSelectedFolder("")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Move className="h-5 w-5" />
            Move File
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* File Info */}
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="font-medium truncate">{file.name}</div>
            <div className="text-sm text-muted-foreground">Current folder: {file.folder || "Standard"}</div>
          </div>

          {/* Folder Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              Move to folder
            </label>
            <Select value={selectedFolder} onValueChange={setSelectedFolder}>
              <SelectTrigger>
                <SelectValue placeholder="Select destination folder" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Standard">Standard</SelectItem>
                {availableFolders.map((folder) => (
                  <SelectItem key={folder} value={folder}>
                    {folder}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleClose} disabled={isMoving}>
              Cancel
            </Button>
            <Button onClick={handleMove} disabled={isMoving || !selectedFolder}>
              {isMoving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Moving...
                </>
              ) : (
                <>
                  <Move className="h-4 w-4 mr-2" />
                  Move File
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
