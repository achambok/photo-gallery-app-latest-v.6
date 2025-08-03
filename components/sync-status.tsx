"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { RefreshCw, CheckCircle, AlertTriangle, Cloud, Pause, Play, X } from "lucide-react"
import type { SyncStatus } from "@/lib/cloud-storage"

interface SyncStatusProps {
  className?: string
}

export function SyncStatusComponent({ className }: SyncStatusProps) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isActive: false,
    progress: 0,
    totalFiles: 0,
    completedFiles: 0,
    errors: [],
  })

  const [lastSyncTime, setLastSyncTime] = useState<string>("")

  useEffect(() => {
    // Simulate sync status updates
    const interval = setInterval(() => {
      if (syncStatus.isActive && syncStatus.progress < 100) {
        setSyncStatus((prev) => ({
          ...prev,
          progress: Math.min(prev.progress + Math.random() * 10, 100),
          completedFiles: Math.min(prev.completedFiles + 1, prev.totalFiles),
          currentFile: `file_${prev.completedFiles + 1}.jpg`,
        }))
      } else if (syncStatus.progress >= 100) {
        setSyncStatus((prev) => ({ ...prev, isActive: false }))
        setLastSyncTime(new Date().toLocaleTimeString())
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [syncStatus.isActive, syncStatus.progress])

  const startSync = () => {
    setSyncStatus({
      isActive: true,
      progress: 0,
      currentFile: "Preparing sync...",
      totalFiles: Math.floor(Math.random() * 50) + 10,
      completedFiles: 0,
      errors: [],
    })
  }

  const pauseSync = () => {
    setSyncStatus((prev) => ({ ...prev, isActive: false }))
  }

  const cancelSync = () => {
    setSyncStatus({
      isActive: false,
      progress: 0,
      totalFiles: 0,
      completedFiles: 0,
      errors: [],
    })
  }

  const getSyncStatusIcon = () => {
    if (syncStatus.isActive) {
      return <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
    } else if (syncStatus.progress === 100) {
      return <CheckCircle className="h-4 w-4 text-green-600" />
    } else if (syncStatus.errors.length > 0) {
      return <AlertTriangle className="h-4 w-4 text-yellow-600" />
    } else {
      return <Cloud className="h-4 w-4 text-gray-600" />
    }
  }

  const getSyncStatusText = () => {
    if (syncStatus.isActive) {
      return "Syncing..."
    } else if (syncStatus.progress === 100) {
      return "Sync complete"
    } else if (syncStatus.errors.length > 0) {
      return "Sync issues"
    } else if (lastSyncTime) {
      return `Last sync: ${lastSyncTime}`
    } else {
      return "Ready to sync"
    }
  }

  return (
    <Card className={className}>
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Status Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {getSyncStatusIcon()}
              <span className="font-medium">{getSyncStatusText()}</span>
              {syncStatus.errors.length > 0 && <Badge variant="destructive">{syncStatus.errors.length} errors</Badge>}
            </div>

            <div className="flex items-center gap-2">
              {!syncStatus.isActive ? (
                <Button size="sm" onClick={startSync}>
                  <Play className="h-4 w-4 mr-2" />
                  Sync Now
                </Button>
              ) : (
                <>
                  <Button size="sm" variant="outline" onClick={pauseSync}>
                    <Pause className="h-4 w-4 mr-2" />
                    Pause
                  </Button>
                  <Button size="sm" variant="outline" onClick={cancelSync}>
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          {(syncStatus.isActive || syncStatus.progress > 0) && (
            <div className="space-y-2">
              <Progress value={syncStatus.progress} />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>
                  {syncStatus.completedFiles} of {syncStatus.totalFiles} files
                </span>
                <span>{Math.round(syncStatus.progress)}%</span>
              </div>
              {syncStatus.currentFile && (
                <div className="text-sm text-muted-foreground truncate">Current: {syncStatus.currentFile}</div>
              )}
            </div>
          )}

          {/* Error Messages */}
          {syncStatus.errors.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-medium text-red-600">Sync Errors:</div>
              {syncStatus.errors.map((error, index) => (
                <div key={index} className="text-sm text-red-600 bg-red-50 p-2 rounded">
                  {error}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
