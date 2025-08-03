"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Cloud,
  Settings,
  Wifi,
  Smartphone,
  ImageIcon,
  Video,
  FileText,
  RefreshCw,
  CheckCircle,
  XCircle,
  Link,
  Unlink,
} from "lucide-react"
import {
  type CloudStorageProvider,
  type StorageSettings,
  defaultStorageSettings,
  cloudProviders,
  formatBytes,
  calculateUsagePercentage,
} from "@/lib/cloud-storage"

interface CloudStorageSettingsProps {
  onSettingsChange?: (settings: StorageSettings) => void
}

export function CloudStorageSettings({ onSettingsChange }: CloudStorageSettingsProps) {
  const [providers, setProviders] = useState<CloudStorageProvider[]>(cloudProviders)
  const [settings, setSettings] = useState<StorageSettings>(defaultStorageSettings)
  const [isConnecting, setIsConnecting] = useState<string | null>(null)

  const connectedProviders = providers.filter((p) => p.connected)
  const totalConnectedSpace = connectedProviders.reduce((sum, p) => sum + p.totalSpace, 0)
  const totalUsedSpace = connectedProviders.reduce((sum, p) => sum + p.usedSpace, 0)

  const handleProviderConnect = async (providerId: string) => {
    setIsConnecting(providerId)

    // Simulate connection process
    await new Promise((resolve) => setTimeout(resolve, 2000))

    setProviders((prev) =>
      prev.map((p) =>
        p.id === providerId
          ? { ...p, connected: true, usedSpace: Math.random() * p.totalSpace * 0.3, lastSync: new Date().toISOString() }
          : p,
      ),
    )

    setIsConnecting(null)
  }

  const handleProviderDisconnect = (providerId: string) => {
    setProviders((prev) =>
      prev.map((p) => (p.id === providerId ? { ...p, connected: false, usedSpace: 0, lastSync: undefined } : p)),
    )
  }

  const updateSettings = (newSettings: Partial<StorageSettings>) => {
    const updated = { ...settings, ...newSettings }
    setSettings(updated)
    onSettingsChange?.(updated)
  }

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            Cloud Storage Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{connectedProviders.length}</div>
              <div className="text-sm text-muted-foreground">Connected Services</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{formatBytes(totalConnectedSpace)}</div>
              <div className="text-sm text-muted-foreground">Total Storage</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{formatBytes(totalUsedSpace)}</div>
              <div className="text-sm text-muted-foreground">Used Storage</div>
            </div>
          </div>

          {totalConnectedSpace > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Overall Usage</span>
                <span>{calculateUsagePercentage(totalUsedSpace, totalConnectedSpace)}%</span>
              </div>
              <Progress value={calculateUsagePercentage(totalUsedSpace, totalConnectedSpace)} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Storage Providers */}
      <Card>
        <CardHeader>
          <CardTitle>Storage Providers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {providers.map((provider) => (
            <div key={provider.id} className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="text-2xl">{provider.icon}</div>
                <div>
                  <div className="font-medium flex items-center gap-2">
                    {provider.name}
                    {provider.connected ? (
                      <Badge variant="secondary" className="text-green-600">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Connected
                      </Badge>
                    ) : (
                      <Badge variant="outline">
                        <XCircle className="h-3 w-3 mr-1" />
                        Not Connected
                      </Badge>
                    )}
                  </div>
                  {provider.connected && (
                    <div className="text-sm text-muted-foreground">
                      {formatBytes(provider.usedSpace)} of {formatBytes(provider.totalSpace)} used
                      {provider.lastSync && (
                        <span className="ml-2">• Last sync: {new Date(provider.lastSync).toLocaleDateString()}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {provider.connected && (
                  <div className="w-24">
                    <Progress value={calculateUsagePercentage(provider.usedSpace, provider.totalSpace)} />
                  </div>
                )}

                {provider.connected ? (
                  <Button variant="outline" size="sm" onClick={() => handleProviderDisconnect(provider.id)}>
                    <Unlink className="h-4 w-4 mr-2" />
                    Disconnect
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleProviderConnect(provider.id)}
                    disabled={isConnecting === provider.id}
                  >
                    {isConnecting === provider.id ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Link className="h-4 w-4 mr-2" />
                    )}
                    {isConnecting === provider.id ? "Connecting..." : "Connect"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Sync Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Sync Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Auto Backup
                </div>
                <div className="text-sm text-muted-foreground">Automatically backup new media to connected storage</div>
              </div>
              <Switch
                checked={settings.autoBackup}
                onCheckedChange={(checked) => updateSettings({ autoBackup: checked })}
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium flex items-center gap-2">
                  <Wifi className="h-4 w-4" />
                  Sync on Wi-Fi Only
                </div>
                <div className="text-sm text-muted-foreground">
                  Only sync when connected to Wi-Fi to save mobile data
                </div>
              </div>
              <Switch
                checked={settings.syncOnWifi}
                onCheckedChange={(checked) => updateSettings({ syncOnWifi: checked })}
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium flex items-center gap-2">
                  <Smartphone className="h-4 w-4" />
                  Compress Images
                </div>
                <div className="text-sm text-muted-foreground">Reduce image file sizes to save storage space</div>
              </div>
              <Switch
                checked={settings.compressImages}
                onCheckedChange={(checked) => updateSettings({ compressImages: checked })}
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h4 className="font-medium">Backup Content Types</h4>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  <span>Photos</span>
                </div>
                <Switch checked={true} disabled />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4" />
                  <span>Videos</span>
                </div>
                <Switch
                  checked={settings.backupVideos}
                  onCheckedChange={(checked) => updateSettings({ backupVideos: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span>Documents</span>
                </div>
                <Switch
                  checked={settings.backupDocuments}
                  onCheckedChange={(checked) => updateSettings({ backupDocuments: checked })}
                />
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h4 className="font-medium">Conflict Resolution</h4>
            <Select
              value={settings.conflictResolution}
              onValueChange={(value: any) => updateSettings({ conflictResolution: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="keep-both">Keep both files</SelectItem>
                <SelectItem value="keep-newest">Keep newest file</SelectItem>
                <SelectItem value="keep-largest">Keep largest file</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Choose how to handle conflicts when the same file exists in multiple locations
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
