"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Archive,
  Clock,
  Zap,
  HardDrive,
  AlertTriangle,
  CheckCircle,
  Settings,
  Calendar,
  FileArchiveIcon as Compress,
} from "lucide-react"

interface ArchiveSettingsProps {
  media: any[]
  onSettingsChange: (settings: any) => void
}

export function ArchiveSettings({ media, onSettingsChange }: ArchiveSettingsProps) {
  const [autoArchiveEnabled, setAutoArchiveEnabled] = useState(false)
  const [archiveAfterDays, setArchiveAfterDays] = useState("90")
  const [compressionEnabled, setCompressionEnabled] = useState(true)
  const [gracePeriodDays, setGracePeriodDays] = useState("7")
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [isArchiving, setIsArchiving] = useState(false)

  const archivableFiles = media.filter(
    (item) =>
      item.storageClass === "STANDARD" &&
      new Date().getTime() - new Date(item.date).getTime() > 30 * 24 * 60 * 60 * 1000, // 30 days old
  )

  const archivedFiles = media.filter((item) => item.storageClass === "ARCHIVE")
  const coldStorageFiles = media.filter((item) => item.storageClass === "COLD")

  const calculateSavings = (files: any[]) => {
    const totalSize = files.reduce((sum, file) => {
      const [value, unit] = file.size.split(" ")
      const multipliers = { Bytes: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 }
      return sum + Number.parseFloat(value) * (multipliers[unit as keyof typeof multipliers] || 1)
    }, 0)

    // Archive storage is ~80% cheaper than standard
    const monthlySavings = (totalSize / 1024 ** 3) * 0.02 * 0.8 // $0.02/GB standard, 80% savings
    return monthlySavings.toFixed(2)
  }

  const handleFileSelection = (fileId: string, checked: boolean) => {
    if (checked) {
      setSelectedFiles((prev) => [...prev, fileId])
    } else {
      setSelectedFiles((prev) => prev.filter((id) => id !== fileId))
    }
  }

  const handleBulkArchive = async () => {
    setIsArchiving(true)

    // Simulate archiving process
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Update settings
    onSettingsChange({
      autoArchive: autoArchiveEnabled,
      archiveAfterDays: Number.parseInt(archiveAfterDays),
      compression: compressionEnabled,
      gracePeriod: Number.parseInt(gracePeriodDays),
      archivedFiles: selectedFiles,
    })

    setSelectedFiles([])
    setIsArchiving(false)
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Archive className="h-6 w-6" />
          Archive & Long-term Storage
        </h2>
        <p className="text-muted-foreground mt-1">
          Optimize costs by moving infrequently accessed files to archive storage
        </p>
      </div>

      {/* Storage Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Standard Storage</p>
                <p className="text-2xl font-bold">{media.filter((f) => f.storageClass === "STANDARD").length}</p>
                <p className="text-xs text-muted-foreground">files</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Zap className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Cold Storage</p>
                <p className="text-2xl font-bold">{coldStorageFiles.length}</p>
                <p className="text-xs text-muted-foreground">files</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <HardDrive className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Archive Storage</p>
                <p className="text-2xl font-bold">{archivedFiles.length}</p>
                <p className="text-xs text-muted-foreground">files</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Archive className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Auto-Archive Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Auto-Archive Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="font-medium">Enable Auto-Archive</div>
              <div className="text-sm text-muted-foreground">Automatically move old files to archive storage</div>
            </div>
            <Switch checked={autoArchiveEnabled} onCheckedChange={setAutoArchiveEnabled} />
          </div>

          {autoArchiveEnabled && (
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Archive files older than</label>
                  <Select value={archiveAfterDays} onValueChange={setArchiveAfterDays}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="60">60 days</SelectItem>
                      <SelectItem value="90">90 days</SelectItem>
                      <SelectItem value="180">6 months</SelectItem>
                      <SelectItem value="365">1 year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Grace period for recall</label>
                  <Select value={gracePeriodDays} onValueChange={setGracePeriodDays}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 day</SelectItem>
                      <SelectItem value="3">3 days</SelectItem>
                      <SelectItem value="7">7 days</SelectItem>
                      <SelectItem value="14">14 days</SelectItem>
                      <SelectItem value="30">30 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="font-medium">Enable Compression</div>
                  <div className="text-sm text-muted-foreground">
                    Compress files before archiving (saves ~30% space)
                  </div>
                </div>
                <Switch checked={compressionEnabled} onCheckedChange={setCompressionEnabled} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cost Savings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Potential Savings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">${calculateSavings(archivableFiles)}</div>
              <div className="text-sm text-green-700">Monthly savings potential</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{archivableFiles.length}</div>
              <div className="text-sm text-blue-700">Files ready to archive</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{compressionEnabled ? "30%" : "0%"}</div>
              <div className="text-sm text-purple-700">Additional compression savings</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Manual Archive */}
      {archivableFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Archive className="h-5 w-5" />
              Manual Archive ({archivableFiles.length} files eligible)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Archived files take 3-5 hours to retrieve. Consider the {gracePeriodDays}-day grace period for
                frequently accessed files.
              </AlertDescription>
            </Alert>

            <div className="space-y-3 max-h-60 overflow-y-auto">
              {archivableFiles.map((file) => (
                <div key={file.id} className="flex items-center gap-3 p-3 border rounded-lg">
                  <Checkbox
                    checked={selectedFiles.includes(file.id)}
                    onCheckedChange={(checked) => handleFileSelection(file.id, checked as boolean)}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{file.name}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{file.size}</span>
                      <span>•</span>
                      <span>{file.date}</span>
                      <Badge className={getStorageClassColor(file.storageClass)}>{file.storageClass}</Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                {selectedFiles.length} files selected
                {selectedFiles.length > 0 && (
                  <span className="ml-2 text-green-600">
                    (Save ~${calculateSavings(archivableFiles.filter((f) => selectedFiles.includes(f.id)))}/month)
                  </span>
                )}
              </div>
              <Button onClick={handleBulkArchive} disabled={selectedFiles.length === 0 || isArchiving}>
                {isArchiving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Archiving...
                  </>
                ) : (
                  <>
                    <Archive className="h-4 w-4 mr-2" />
                    Archive Selected
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Archive Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Compress className="h-5 w-5" />
            Archive Storage Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-3">Storage Classes</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <div>
                    <div className="font-medium text-sm">Standard</div>
                    <div className="text-xs text-muted-foreground">Instant access • $0.023/GB/month</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <div>
                    <div className="font-medium text-sm">Cold Storage</div>
                    <div className="text-xs text-muted-foreground">Minutes retrieval • $0.012/GB/month</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <div>
                    <div className="font-medium text-sm">Archive</div>
                    <div className="text-xs text-muted-foreground">3-5 hours retrieval • $0.004/GB/month</div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Retrieval Process</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span>Request file restoration</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <span>Wait 3-5 hours for processing</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span>File available for {gracePeriodDays} days</span>
                </div>
                <div className="flex items-center gap-2">
                  <Archive className="h-4 w-4 text-purple-600" />
                  <span>Auto-archive after grace period</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
