"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BarChart3, HardDrive, Clock, TrendingUp, Download, Upload, Globe, Shield, Zap } from "lucide-react"

interface AccountDashboardProps {
  user: any
  media: any[]
}

export function AccountDashboard({ user, media }: AccountDashboardProps) {
  const totalFiles = media.length
  const totalSize = media.reduce((sum, item) => {
    // Convert size string back to bytes for calculation
    const sizeStr = item.size
    const [value, unit] = sizeStr.split(" ")
    const multipliers = { Bytes: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 }
    return sum + Number.parseFloat(value) * (multipliers[unit as keyof typeof multipliers] || 1)
  }, 0)

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const storageLimit = user?.id === "demo-user-123" ? 100 * 1024 ** 3 : 1024 ** 4 // 100GB demo, 1TB real
  const usagePercentage = (totalSize / storageLimit) * 100

  const filesByType = {
    images: media.filter((item) => item.type === "image").length,
    videos: media.filter((item) => item.type === "video").length,
    documents: media.filter((item) => item.type === "document").length,
  }

  const filesByRegion = media.reduce(
    (acc, item) => {
      const region = item.folder || "us" // Default to US if no region info
      acc[region] = (acc[region] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const recentActivity = media.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Account Dashboard</h2>
          <p className="text-muted-foreground">
            Welcome back, {user?.user_metadata?.full_name || user?.email || "Demo User"}
          </p>
        </div>
        {user?.id === "demo-user-123" && (
          <Badge variant="outline" className="text-blue-600 border-blue-600">
            Demo Account
          </Badge>
        )}
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Files</p>
                <p className="text-2xl font-bold">{totalFiles}</p>
              </div>
              <HardDrive className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Storage Used</p>
                <p className="text-2xl font-bold">{formatBytes(totalSize)}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Regions</p>
                <p className="text-2xl font-bold">{Object.keys(filesByRegion).length}</p>
              </div>
              <Globe className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Account Type</p>
                <p className="text-2xl font-bold">{user?.id === "demo-user-123" ? "Demo" : "Pro"}</p>
              </div>
              <Shield className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Storage Usage */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Storage Usage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">
              {formatBytes(totalSize)} of {formatBytes(storageLimit)} used
            </span>
            <span className="text-sm text-muted-foreground">{usagePercentage.toFixed(1)}%</span>
          </div>
          <Progress value={usagePercentage} className="h-2" />

          {usagePercentage > 80 && (
            <div className="flex items-center gap-2 p-3 bg-orange-50 rounded-lg">
              <Zap className="h-4 w-4 text-orange-600" />
              <span className="text-sm text-orange-800">
                Storage is {usagePercentage > 90 ? "almost full" : "getting full"}. Consider upgrading your plan.
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* File Types Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>File Types</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-sm">Images</span>
                </div>
                <span className="text-sm font-medium">{filesByType.images}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="text-sm">Videos</span>
                </div>
                <span className="text-sm font-medium">{filesByType.videos}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <span className="text-sm">Documents</span>
                </div>
                <span className="text-sm font-medium">{filesByType.documents}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Regional Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Regional Distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {Object.entries(filesByRegion).map(([region, count]) => (
                <div key={region} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm capitalize">{region}</span>
                  </div>
                  <span className="text-sm font-medium">{count} files</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentActivity.map((item) => (
              <div key={item.id} className="flex items-center gap-3 p-3 border rounded-lg">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Upload className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Uploaded {item.date} • {item.size}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs">
                  {item.type}
                </Badge>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="text-center text-muted-foreground py-8">No recent activity</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center gap-2 bg-transparent">
              <Upload className="h-6 w-6" />
              <span>Upload Files</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center gap-2 bg-transparent">
              <Download className="h-6 w-6" />
              <span>Bulk Download</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col items-center gap-2 bg-transparent">
              <TrendingUp className="h-6 w-6" />
              <span>Usage Analytics</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
