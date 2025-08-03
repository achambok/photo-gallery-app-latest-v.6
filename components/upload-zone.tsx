"use client"

import type React from "react"
import { useState, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Upload,
  FileIcon,
  ImageIcon,
  Video,
  FileText,
  X,
  CheckCircle,
  AlertCircle,
  Download,
  HardDrive,
  RefreshCw,
  Folder,
} from "lucide-react"
import { apiClient } from "@/lib/api-client"

interface UploadFile {
  id: string
  file: File
  progress: number
  status: "pending" | "uploading" | "success" | "error" | "too-large"
  error?: string
  storageClass?: string
  retryCount?: number
}

interface UploadZoneProps {
  selectedRegion: string
  currentFolder?: string | null
  onUploadComplete?: () => void
  className?: string
}

export function UploadZone({ selectedRegion, currentFolder, onUploadComplete, className }: UploadZoneProps) {
  const [uploadFiles, setUploadFiles] = useState<UploadFile[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const [defaultStorageClass, setDefaultStorageClass] = useState("STANDARD")

  const MAX_WEB_SIZE = 5 * 1024 * 1024 * 1024 // 5GB
  const LARGE_FILE_THRESHOLD = 1 * 1024 * 1024 * 1024 // 1GB
  const MAX_RETRY_ATTEMPTS = 3

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)

    const files = Array.from(e.dataTransfer.files)
    addFiles(files)
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    addFiles(files)
  }, [])

  const addFiles = (files: File[]) => {
    const newUploadFiles: UploadFile[] = files.map((file) => {
      const status = file.size > MAX_WEB_SIZE ? "too-large" : "pending"
      return {
        id: `${Date.now()}-${file.name}`,
        file,
        progress: 0,
        status,
        storageClass: file.size > LARGE_FILE_THRESHOLD ? "COLD" : defaultStorageClass,
        retryCount: 0,
        ...(status === "too-large" && {
          error: `File too large (${formatFileSize(file.size)}). Use desktop app for files over 5GB.`,
        }),
      }
    })

    setUploadFiles((prev) => [...prev, ...newUploadFiles])
  }

  const removeFile = (id: string) => {
    setUploadFiles((prev) => prev.filter((f) => f.id !== id))
  }

  const updateFileStorageClass = (id: string, storageClass: string) => {
    setUploadFiles((prev) => prev.map((f) => (f.id === id ? { ...f, storageClass } : f)))
  }

  const getDetailedErrorMessage = (error: any): string => {
    if (typeof error === "string") return error

    if (error?.message) {
      if (error.message.includes("401")) return "Authentication failed. Please sign in again."
      if (error.message.includes("403")) return "Access denied. Check your permissions."
      if (error.message.includes("413")) return "File too large for upload."
      if (error.message.includes("429")) return "Too many requests. Please wait and try again."
      if (error.message.includes("500")) return "Server error. Please try again later."
      if (error.message.includes("network")) return "Network error. Check your connection."
      return error.message
    }

    return "Upload failed. Please check your connection and try again."
  }

  const uploadFile = async (uploadFile: UploadFile) => {
    if (uploadFile.status === "too-large") return

    setUploadFiles((prev) => prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "uploading", progress: 0 } : f)))

    let progressInterval: NodeJS.Timeout | null = null

    try {
      // Simulate upload progress for large files
      progressInterval = setInterval(
        () => {
          setUploadFiles((prev) =>
            prev.map((f) => {
              if (f.id === uploadFile.id && f.progress < 90) {
                const increment = f.file.size > LARGE_FILE_THRESHOLD ? 5 : 10
                return { ...f, progress: Math.min(f.progress + increment, 90) }
              }
              return f
            }),
          )
        },
        uploadFile.file.size > LARGE_FILE_THRESHOLD ? 500 : 200,
      )

      // Determine folder and tags based on current context
      const targetFolder = currentFolder || "Standard"
      const tags = currentFolder
        ? [currentFolder, uploadFile.storageClass || defaultStorageClass]
        : [uploadFile.storageClass || defaultStorageClass]

      const response = await apiClient.uploadFile(uploadFile.file, selectedRegion, {
        tags,
        storageClass: uploadFile.storageClass || defaultStorageClass,
        folder: targetFolder,
      })

      clearInterval(progressInterval)

      if (response.success) {
        setUploadFiles((prev) =>
          prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "success", progress: 100 } : f)),
        )

        onUploadComplete?.()
      } else {
        throw new Error(response.error || "Upload failed")
      }
    } catch (error) {
      clearInterval(progressInterval)
      const detailedError = getDetailedErrorMessage(error)
      setUploadFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id
            ? {
                ...f,
                status: "error",
                progress: 0,
                error: detailedError,
                retryCount: (f.retryCount || 0) + 1,
              }
            : f,
        ),
      )

      // Auto-retry for network errors (up to MAX_RETRY_ATTEMPTS)
      const currentFile = uploadFiles.find((f) => f.id === uploadFile.id)
      const retryCount = (currentFile?.retryCount || 0) + 1

      if (retryCount < MAX_RETRY_ATTEMPTS && detailedError.includes("network")) {
        setTimeout(() => {
          uploadFile({ ...uploadFile, retryCount })
        }, 2000 * retryCount) // Exponential backoff
      }
    }
  }

  const retryUpload = (uploadFile: UploadFile) => {
    setUploadFiles((prev) =>
      prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "pending", error: undefined } : f)),
    )
    uploadFile(uploadFile)
  }

  const uploadAll = () => {
    uploadFiles.filter((f) => f.status === "pending").forEach(uploadFile)
  }

  const getFileIcon = (file: File) => {
    if (file.type.startsWith("image/")) return <ImageIcon className="h-4 w-4" />
    if (file.type.startsWith("video/")) return <Video className="h-4 w-4" />
    if (file.type.includes("pdf") || file.type.includes("document")) return <FileText className="h-4 w-4" />
    return <FileIcon className="h-4 w-4" />
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getStorageClassColor = (storageClass: string) => {
    switch (storageClass) {
      case "STANDARD":
        return "bg-green-100 text-green-800"
      case "COLD":
        return "bg-blue-100 text-blue-800"
      case "ARCHIVE":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const pendingFiles = uploadFiles.filter((f) => f.status === "pending")
  const largeFiles = uploadFiles.filter((f) => f.status === "too-large")
  const errorFiles = uploadFiles.filter((f) => f.status === "error")

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Current Upload Context */}
      {currentFolder && (
        <Alert>
          <Folder className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <span>
                Uploading to folder: <strong>{currentFolder}</strong>
              </span>
              <Badge variant="outline">{selectedRegion.toUpperCase()} Region</Badge>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Storage Class Selector - Radio Buttons */}
      <Card>
        <CardContent className="p-4">
          <div className="mb-4">
            <h4 className="font-medium mb-2">Default Storage Class</h4>
            <p className="text-sm text-muted-foreground mb-4">Choose storage tier for uploaded files</p>

            <RadioGroup value={defaultStorageClass} onValueChange={setDefaultStorageClass}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center space-x-2 p-3 border rounded-lg">
                  <RadioGroupItem value="STANDARD" id="standard" />
                  <Label htmlFor="standard" className="flex-1 cursor-pointer">
                    <div className="font-medium text-green-600">Standard</div>
                    <div className="text-sm text-muted-foreground">Instant access, higher cost</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg">
                  <RadioGroupItem value="COLD" id="cold" />
                  <Label htmlFor="cold" className="flex-1 cursor-pointer">
                    <div className="font-medium text-blue-600">Cold Storage</div>
                    <div className="text-sm text-muted-foreground">Minutes retrieval, lower cost</div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg">
                  <RadioGroupItem value="ARCHIVE" id="archive" />
                  <Label htmlFor="archive" className="flex-1 cursor-pointer">
                    <div className="font-medium text-purple-600">Archive</div>
                    <div className="text-sm text-muted-foreground">Hours retrieval, lowest cost</div>
                  </Label>
                </div>
              </div>
            </RadioGroup>
          </div>
        </CardContent>
      </Card>

      {/* Error Summary */}
      {errorFiles.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <span>{errorFiles.length} upload(s) failed. Check individual errors below.</span>
              <Button variant="outline" size="sm" onClick={() => errorFiles.forEach(retryUpload)}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry All
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Large File Warning */}
      {largeFiles.length > 0 && (
        <Alert>
          <Download className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <span>{largeFiles.length} file(s) exceed 5GB limit for web upload.</span>
              <Button variant="outline" size="sm">
                <HardDrive className="h-4 w-4 mr-2" />
                Download Desktop App
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Upload Drop Zone */}
      <Card
        className={`border-2 border-dashed transition-colors ${
          isDragOver ? "border-blue-500 bg-blue-50" : "border-gray-300"
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <CardContent className="p-8 text-center">
          <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <h3 className="text-lg font-medium mb-2">
            Upload to {selectedRegion.toUpperCase()} Region
            {currentFolder && <span className="block text-sm text-muted-foreground mt-1">Folder: {currentFolder}</span>}
          </h3>
          <p className="text-muted-foreground mb-4">Drag and drop files here, or click to select files</p>
          <input type="file" multiple onChange={handleFileSelect} className="hidden" id="file-upload" accept="*/*" />
          <label htmlFor="file-upload">
            <Button asChild>
              <span>Select Files</span>
            </Button>
          </label>
          <p className="text-xs text-muted-foreground mt-2">
            Supports all file types. Web upload limit: 5GB per file. Use desktop app for larger files.
          </p>
        </CardContent>
      </Card>

      {/* Upload Queue */}
      {uploadFiles.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium">Upload Queue ({uploadFiles.length})</h4>
              {pendingFiles.length > 0 && (
                <Button onClick={uploadAll} size="sm">
                  Upload All ({pendingFiles.length})
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {uploadFiles.map((uploadFile) => (
                <div key={uploadFile.id} className="flex items-center gap-3 p-3 border rounded-lg">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {getFileIcon(uploadFile.file)}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{uploadFile.file.name}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{formatFileSize(uploadFile.file.size)}</span>
                        <span>•</span>
                        <span>{selectedRegion.toUpperCase()}</span>
                        {currentFolder && (
                          <>
                            <span>•</span>
                            <span>📁 {currentFolder}</span>
                          </>
                        )}
                        {uploadFile.storageClass && (
                          <>
                            <span>•</span>
                            <Badge variant="outline" className={getStorageClassColor(uploadFile.storageClass)}>
                              {uploadFile.storageClass}
                            </Badge>
                          </>
                        )}
                      </div>
                      {uploadFile.error && (
                        <div className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {uploadFile.error}
                          {uploadFile.retryCount && uploadFile.retryCount > 0 && (
                            <span className="ml-1">(Attempt {uploadFile.retryCount + 1})</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {uploadFile.status === "pending" && <Badge variant="outline">Pending</Badge>}
                    {uploadFile.status === "uploading" && (
                      <div className="flex items-center gap-2">
                        <Progress value={uploadFile.progress} className="w-20" />
                        <Badge variant="secondary">Uploading</Badge>
                      </div>
                    )}
                    {uploadFile.status === "success" && (
                      <Badge variant="secondary" className="text-green-600">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Complete
                      </Badge>
                    )}
                    {uploadFile.status === "error" && (
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Failed
                        </Badge>
                        <Button variant="outline" size="sm" onClick={() => retryUpload(uploadFile)}>
                          <RefreshCw className="h-4 w-4 mr-1" />
                          Retry
                        </Button>
                      </div>
                    )}
                    {uploadFile.status === "too-large" && (
                      <Badge variant="destructive">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Too Large
                      </Badge>
                    )}

                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeFile(uploadFile.id)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
