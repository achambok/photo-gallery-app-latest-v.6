export interface CloudStorageProvider {
  id: string
  name: string
  icon: string
  connected: boolean
  totalSpace: number
  usedSpace: number
  lastSync?: string
}

export interface SyncStatus {
  isActive: boolean
  progress: number
  currentFile?: string
  totalFiles: number
  completedFiles: number
  errors: string[]
}

export interface StorageSettings {
  autoBackup: boolean
  syncOnWifi: boolean
  compressImages: boolean
  backupVideos: boolean
  backupDocuments: boolean
  selectedProviders: string[]
  conflictResolution: "keep-both" | "keep-newest" | "keep-largest"
  selectedRegion: string
}

export interface StorageRegion {
  id: string
  name: string
  code: string
  flag: string
  description: string
  available: boolean
}

export const storageRegions: StorageRegion[] = [
  {
    id: "us",
    name: "United States",
    code: "US",
    flag: "🇺🇸",
    description: "North America - Low latency for US users",
    available: true,
  },
  {
    id: "eu",
    name: "European Union",
    code: "EU",
    flag: "🇪🇺",
    description: "GDPR compliant - European data sovereignty",
    available: true,
  },
  {
    id: "asia",
    name: "Asia Pacific",
    code: "ASIA",
    flag: "🌏",
    description: "Asia Pacific region - Optimized for Asian users",
    available: true,
  },
]

export const defaultStorageSettings: StorageSettings = {
  autoBackup: true,
  syncOnWifi: true,
  compressImages: false,
  backupVideos: true,
  backupDocuments: true,
  selectedProviders: ["so-data-r2"],
  conflictResolution: "keep-newest",
  selectedRegion: "us",
}

export const cloudProviders: CloudStorageProvider[] = [
  {
    id: "so-data-r2",
    name: "SO-DATA Sovereign Storage",
    icon: "🛡️",
    connected: true,
    totalSpace: 100 * 1024 * 1024 * 1024, // 100GB
    usedSpace: 0,
  },
  {
    id: "vercel-blob",
    name: "Vercel Blob",
    icon: "▲",
    connected: false,
    totalSpace: 50 * 1024 * 1024 * 1024, // 50GB
    usedSpace: 0,
  },
  {
    id: "supabase-storage",
    name: "Supabase Storage",
    icon: "🟢",
    connected: false,
    totalSpace: 25 * 1024 * 1024 * 1024, // 25GB
    usedSpace: 0,
  },
  {
    id: "google-drive",
    name: "Google Drive",
    icon: "📁",
    connected: false,
    totalSpace: 15 * 1024 * 1024 * 1024, // 15GB
    usedSpace: 0,
  },
  {
    id: "dropbox",
    name: "Dropbox",
    icon: "📦",
    connected: false,
    totalSpace: 2 * 1024 * 1024 * 1024, // 2GB
    usedSpace: 0,
  },
  {
    id: "onedrive",
    name: "OneDrive",
    icon: "☁️",
    connected: false,
    totalSpace: 5 * 1024 * 1024 * 1024, // 5GB
    usedSpace: 0,
  },
]

export const initialCloudProviders: CloudStorageProvider[] = cloudProviders.filter((p) => p.id === "so-data-r2")

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes"
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}

export function calculateUsagePercentage(used: number, total: number): number {
  return Math.round((used / total) * 100)
}
