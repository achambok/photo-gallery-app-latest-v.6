"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Download, Upload, RefreshCw, Calendar, HardDrive, Smartphone } from "lucide-react"

interface BackupItem {
  id: string
  name: string
  date: string
  size: number
  deviceName: string
  itemCount: number
  provider: string
}

const sampleBackups: BackupItem[] = [
  {
    id: "1",
    name: "Full Backup - iPhone 15",
    date: "2024-07-30",
    size: 2.4 * 1024 * 1024 * 1024, // 2.4GB
    deviceName: "iPhone 15",
    itemCount: 1247,
    provider: "iCloud",
  },
  {
    id: "2",
    name: "Photos Backup - Android",
    date: "2024-07-28",
    size: 1.8 * 1024 * 1024 * 1024, // 1.8GB
    deviceName: "Samsung Galaxy",
    itemCount: 892,
    provider: "Google Drive",
  },
  {
    id: "3",
    name: "Documents Backup",
    date: "2024-07-25",
    size: 156 * 1024 * 1024, // 156MB
    deviceName: "MacBook Pro",
    itemCount: 234,
    provider: "Dropbox",
  },
]

export function BackupRestore() {
  const [backups] = useState<BackupItem[]>(sampleBackups)
  const [selectedBackups, setSelectedBackups] = useState<string[]>([])
  const [isRestoring, setIsRestoring] = useState(false)
  const [restoreProgress, setRestoreProgress] = useState(0)

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const handleBackupSelect = (backupId: string, checked: boolean) => {
    if (checked) {
      setSelectedBackups((prev) => [...prev, backupId])
    } else {
      setSelectedBackups((prev) => prev.filter((id) => id !== backupId))
    }
  }

  const startRestore = async () => {
    setIsRestoring(true)
    setRestoreProgress(0)

    // Simulate restore process
    for (let i = 0; i <= 100; i += 10) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      setRestoreProgress(i)
    }

    setIsRestoring(false)
    setSelectedBackups([])
  }

  const createBackup = async () => {
    // Simulate backup creation
    console.log("Creating new backup...")
  }

  return (
    <div className="space-y-6">
      {/* Backup Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Backup & Restore
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={createBackup} className="flex-1">
              <Upload className="h-4 w-4 mr-2" />
              Create New Backup
            </Button>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="flex-1 bg-transparent">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Schedule Auto Backup
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Schedule Automatic Backups</DialogTitle>
                  <DialogDescription>Set up automatic backups to run at regular intervals</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Button variant="outline">Daily</Button>
                    <Button variant="outline">Weekly</Button>
                    <Button variant="outline">Monthly</Button>
                    <Button>Custom</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {isRestoring && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Restoring selected backups...</span>
                <span>{restoreProgress}%</span>
              </div>
              <Progress value={restoreProgress} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Available Backups */}
      <Card>
        <CardHeader>
          <CardTitle>Available Backups</CardTitle>
          {selectedBackups.length > 0 && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{selectedBackups.length} selected</Badge>
              <Button size="sm" onClick={startRestore} disabled={isRestoring}>
                <Download className="h-4 w-4 mr-2" />
                Restore Selected
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {backups.map((backup) => (
            <div key={backup.id} className="flex items-center space-x-4 p-4 border rounded-lg">
              <Checkbox
                checked={selectedBackups.includes(backup.id)}
                onCheckedChange={(checked) => handleBackupSelect(backup.id, checked as boolean)}
              />

              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium">{backup.name}</h4>
                  <Badge variant="outline">{backup.provider}</Badge>
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {backup.date}
                  </div>
                  <div className="flex items-center gap-1">
                    <Smartphone className="h-3 w-3" />
                    {backup.deviceName}
                  </div>
                  <span>{formatBytes(backup.size)}</span>
                  <span>{backup.itemCount} items</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Restore
                </Button>
              </div>
            </div>
          ))}

          {backups.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <HardDrive className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No backups found</h3>
              <p>Create your first backup to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
