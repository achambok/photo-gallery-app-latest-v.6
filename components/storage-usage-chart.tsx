"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { type CloudStorageProvider, formatBytes, calculateUsagePercentage } from "@/lib/cloud-storage"

interface StorageUsageChartProps {
  providers: CloudStorageProvider[]
}

export function StorageUsageChart({ providers }: StorageUsageChartProps) {
  const connectedProviders = providers.filter((p) => p.connected)

  if (connectedProviders.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Storage Usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">No storage providers connected</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Storage Usage by Provider</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {connectedProviders.map((provider) => {
          const usagePercentage = calculateUsagePercentage(provider.usedSpace, provider.totalSpace)
          const freeSpace = provider.totalSpace - provider.usedSpace

          return (
            <div key={provider.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{provider.icon}</span>
                  <span className="font-medium">{provider.name}</span>
                  <Badge
                    variant={usagePercentage > 90 ? "destructive" : usagePercentage > 70 ? "secondary" : "outline"}
                  >
                    {usagePercentage}% used
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground">{formatBytes(freeSpace)} free</div>
              </div>

              <Progress
                value={usagePercentage}
                className={`h-2 ${usagePercentage > 90 ? "bg-red-100" : usagePercentage > 70 ? "bg-yellow-100" : "bg-green-100"}`}
              />

              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{formatBytes(provider.usedSpace)} used</span>
                <span>{formatBytes(provider.totalSpace)} total</span>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
