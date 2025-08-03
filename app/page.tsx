"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  Upload,
  Grid3X3,
  List,
  Filter,
  MoreVertical,
  Download,
  Trash2,
  Share2,
  Heart,
  Play,
  FileText,
  ImageIcon,
  Video,
  Folder,
  Plus,
  LogOut,
  AlertCircle,
  Home,
  BarChart3,
  Archive,
  Move,
  RotateCcw,
  FolderOpen,
} from "lucide-react"
import Image from "next/image"
import { MobileBottomNav } from "@/components/mobile-bottom-nav"
import { CloudStorageSettings } from "@/components/cloud-storage-settings"
import { SyncStatusComponent } from "@/components/sync-status"
import { StorageUsageChart } from "@/components/storage-usage-chart"
import { initialCloudProviders } from "@/lib/cloud-storage"
import { RegionSelector } from "@/components/region-selector"
import { UploadZone } from "@/components/upload-zone"
import { AuthForm } from "@/components/auth/login-form"
import { AuthProvider, useAuth } from "@/hooks/use-auth"
import { apiClient, type FileMetadata } from "@/lib/api-client"
import { AccountDashboard } from "@/components/account-dashboard"
import { ArchiveSettings } from "@/components/archive-settings"
import { ShareDialog } from "@/components/share-dialog"
import { FolderDialog } from "@/components/folder-dialog"
import { MoveDialog } from "@/components/move-dialog"

interface MediaItem {
  id: string
  name: string
  type: "image" | "video" | "document"
  url: string
  thumbnail: string
  size: string
  date: string
  favorite: boolean
  folder?: string
  storageClass?: string
  isDeleted?: boolean
  deletedAt?: string
}

function AppContent() {
  const { user, loading, signOut } = useAuth()
  const searchParams = useSearchParams()
  const [media, setMedia] = useState<MediaItem[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedType, setSelectedType] = useState<"all" | "image" | "video" | "document">("all")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null)
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("home")
  const [showCloudSettings, setShowCloudSettings] = useState(false)
  const [cloudProviders, setCloudProviders] = useState(initialCloudProviders)
  const [selectedRegion, setSelectedRegion] = useState("us")
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [showShareDialog, setShowShareDialog] = useState(false)
  const [shareFile, setShareFile] = useState<{ id: string; name: string; type: string; size: string } | null>(null)
  const [showFolderDialog, setShowFolderDialog] = useState(false)
  const [showMoveDialog, setShowMoveDialog] = useState(false)
  const [moveFile, setMoveFile] = useState<{ id: string; name: string; folder?: string } | null>(null)
  const [showRecycleBin, setShowRecycleBin] = useState(false)
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)

  // Check for auth errors in URL params
  useEffect(() => {
    const error = searchParams.get("error")
    if (error) {
      switch (error) {
        case "callback_error":
          setAuthError("Authentication failed. Please try again.")
          break
        case "no_session":
          setAuthError("No session found. Please sign in again.")
          break
        case "callback_failed":
          setAuthError("Authentication callback failed. Please try again.")
          break
        default:
          setAuthError(decodeURIComponent(error))
      }
    }
  }, [searchParams])

  // Load user files
  useEffect(() => {
    if (user) {
      loadFiles()
      setAuthError(null)
    }
  }, [user])

  const loadFiles = async () => {
    if (!user) return

    setIsLoadingFiles(true)
    try {
      const files = await apiClient.listFiles(undefined, showRecycleBin)

      if (!Array.isArray(files)) {
        console.error("API returned non-array response:", files)
        setMedia([])
        return
      }

      const mediaItems: MediaItem[] = files.map((file: FileMetadata) => ({
        id: file.id,
        name: file.filename,
        type: file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : "document",
        url:
          user.id === "demo-user-123"
            ? `/placeholder.svg?height=400&width=400&query=${encodeURIComponent(file.filename)}`
            : `/api/v1/storage/download?fileId=${file.id}&region=${file.region}`,
        thumbnail: file.thumbnail || `/placeholder.svg?height=200&width=200&query=${encodeURIComponent(file.filename)}`,
        size: formatBytes(file.size),
        date: new Date(file.uploadedAt).toLocaleDateString(),
        favorite: file.isFavorite || false,
        folder: file.folder || "Standard",
        storageClass: file.storageClass || "STANDARD",
        isDeleted: file.isDeleted || false,
        deletedAt: file.deletedAt,
      }))

      setMedia(mediaItems)
    } catch (error) {
      console.error("Failed to load files:", error)
      setMedia([])
    } finally {
      setIsLoadingFiles(false)
    }
  }

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const folders = Array.from(
    new Set(
      media
        .filter((item) => !item.isDeleted)
        .map((item) => item.folder)
        .filter(Boolean),
    ),
  ) as string[]

  const filteredMedia = media.filter((item) => {
    // Handle recycle bin view
    if (showRecycleBin) {
      return item.isDeleted
    }

    // Filter out deleted items for normal views
    if (item.isDeleted) return false

    // Handle favorites filter
    if (showFavoritesOnly && !item.favorite) return false

    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesType = selectedType === "all" || item.type === selectedType
    const matchesFolder = !selectedFolder || item.folder === selectedFolder
    return matchesSearch && matchesType && matchesFolder
  })

  const toggleFavorite = async (id: string) => {
    try {
      await apiClient.toggleFavorite(id)
      setMedia((prev) => prev.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item)))
    } catch (error) {
      console.error("Failed to toggle favorite:", error)
    }
  }

  const handleDeleteFile = async (id: string, permanent = false) => {
    try {
      await apiClient.deleteFile(id, selectedRegion, permanent)

      if (permanent) {
        setMedia((prev) => prev.filter((item) => item.id !== id))
      } else {
        setMedia((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, isDeleted: true, deletedAt: new Date().toISOString() } : item,
          ),
        )
      }
    } catch (error) {
      console.error("Error deleting file:", error)
    }
  }

  const handleRestoreFile = async (id: string) => {
    try {
      await apiClient.restoreFile(id)
      setMedia((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isDeleted: false, deletedAt: undefined } : item)),
      )
    } catch (error) {
      console.error("Error restoring file:", error)
    }
  }

  const handleArchiveFile = async (id: string) => {
    try {
      await apiClient.archiveFile(id)
      setMedia((prev) => prev.map((item) => (item.id === id ? { ...item, storageClass: "ARCHIVE" } : item)))
    } catch (error) {
      console.error("Error archiving file:", error)
    }
  }

  const handleUnarchiveFile = async (id: string) => {
    try {
      await apiClient.unarchiveFile(id)
      setMedia((prev) => prev.map((item) => (item.id === id ? { ...item, storageClass: "STANDARD" } : item)))
    } catch (error) {
      console.error("Error unarchiving file:", error)
    }
  }

  const handleDownloadFile = async (id: string) => {
    try {
      const downloadUrl = await apiClient.getDownloadUrl(id, selectedRegion)

      // Create a temporary link and trigger download
      const link = document.createElement("a")
      link.href = downloadUrl
      link.download = media.find((item) => item.id === id)?.name || "download"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error("Error downloading file:", error)
    }
  }

  const handleShareFile = (item: MediaItem) => {
    setShareFile({
      id: item.id,
      name: item.name,
      type: item.type,
      size: item.size,
    })
    setShowShareDialog(true)
  }

  const handleMoveFile = (item: MediaItem) => {
    setMoveFile({
      id: item.id,
      name: item.name,
      folder: item.folder,
    })
    setShowMoveDialog(true)
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "image":
        return <ImageIcon className="h-4 w-4" />
      case "video":
        return <Video className="h-4 w-4" />
      case "document":
        return <FileText className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "image":
        return "bg-green-100 text-green-800"
      case "video":
        return "bg-blue-100 text-blue-800"
      case "document":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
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

  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
    setShowCloudSettings(false)
    setShowRecycleBin(false)
    setShowFavoritesOnly(false)

    // Clear selections when changing tabs
    if (tab !== "home") {
      setSelectedFolder(null)
      setSearchQuery("")
    }
  }

  const handleQuickAccessClick = (type: "all" | "favorites" | "recycle") => {
    setActiveTab("home")
    setSelectedFolder(null)
    setSearchQuery("")

    if (type === "favorites") {
      setShowFavoritesOnly(true)
      setShowRecycleBin(false)
    } else if (type === "recycle") {
      setShowRecycleBin(true)
      setShowFavoritesOnly(false)
    } else {
      setShowFavoritesOnly(false)
      setShowRecycleBin(false)
    }
  }

  const handleFolderClick = (folder: string) => {
    setActiveTab("home")
    setSelectedFolder(folder)
    setShowFavoritesOnly(false)
    setShowRecycleBin(false)
  }

  const handleSignOut = async () => {
    try {
      await signOut()
      // Reset all state
      setMedia([])
      setActiveTab("home")
      setSelectedFolder(null)
      setSearchQuery("")
      setSelectedMedia(null)
    } catch (error) {
      console.error("Sign out error:", error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-lg font-medium">Loading SO-DATA Platform...</p>
          <p className="text-sm text-muted-foreground mt-2">Initializing secure storage</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div>
        {authError && (
          <div className="fixed top-4 left-4 right-4 z-50">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{authError}</AlertDescription>
            </Alert>
          </div>
        )}
        <AuthForm onAuthSuccess={() => setAuthError(null)} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-white sticky top-0 z-40">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => handleTabChange("home")} className="lg:hidden">
                <Home className="h-5 w-5" />
              </Button>
              <Image src="/logo.png" alt="SO-DATA Platform" width={40} height={40} className="rounded-lg" />
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-orange-500 via-green-500 via-cyan-500 via-blue-500 to-purple-500 bg-clip-text text-transparent">
                  SO-DATA
                </h1>
                <p className="text-xs text-muted-foreground">Platform</p>
              </div>
              <Badge variant="secondary" className="ml-2">
                {filteredMedia.length} items
              </Badge>
              {user?.id === "demo-user-123" && (
                <Badge variant="outline" className="ml-2 text-blue-600 border-blue-600">
                  Demo Mode
                </Badge>
              )}
              {showRecycleBin && (
                <Badge variant="outline" className="ml-2 text-red-600 border-red-600">
                  Recycle Bin
                </Badge>
              )}
              {showFavoritesOnly && (
                <Badge variant="outline" className="ml-2 text-pink-600 border-pink-600">
                  Favorites Only
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button onClick={() => handleTabChange("upload")}>
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {user.email?.[0]?.toUpperCase() || "D"}
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleTabChange("dashboard")}>
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Account Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleTabChange("archive")}>
                    <Archive className="h-4 w-4 mr-2" />
                    Archive Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleTabChange("settings")}>
                    <Grid3X3 className="h-4 w-4 mr-2" />
                    Cloud Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="h-4 w-4 mr-2" />
                    {user?.id === "demo-user-123" ? "Exit Demo" : "Sign Out"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Search and filters - only show on home tab */}
          {activeTab === "home" && (
            <div className="flex items-center gap-2 mt-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search media..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Filter className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setSelectedType("all")}>All Media</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSelectedType("image")}>
                    <ImageIcon className="h-4 w-4 mr-2" />
                    Photos
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSelectedType("video")}>
                    <Video className="h-4 w-4 mr-2" />
                    Videos
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSelectedType("document")}>
                    <FileText className="h-4 w-4 mr-2" />
                    Documents
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button variant="outline" size="icon" onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}>
                {viewMode === "grid" ? <List className="h-4 w-4" /> : <Grid3X3 className="h-4 w-4" />}
              </Button>
            </div>
          )}
        </div>
      </header>

      <div className="container mx-auto px-4 py-4">
        <div className="lg:flex lg:gap-6">
          {/* Sidebar - Hidden on mobile, shown on desktop */}
          <aside className="hidden lg:block w-64 space-y-4">
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3">Quick Access</h3>
                <div className="space-y-2">
                  <Button
                    variant={
                      activeTab === "home" && !showFavoritesOnly && !showRecycleBin && selectedFolder === null
                        ? "secondary"
                        : "ghost"
                    }
                    className="w-full justify-start"
                    onClick={() => handleQuickAccessClick("all")}
                  >
                    <Grid3X3 className="h-4 w-4 mr-2" />
                    All Media
                  </Button>
                  <Button
                    variant={showFavoritesOnly ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => handleQuickAccessClick("favorites")}
                  >
                    <Heart className="h-4 w-4 mr-2" />
                    Favorites ({media.filter((item) => item.favorite && !item.isDeleted).length})
                  </Button>
                  <Button
                    variant={showRecycleBin ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => handleQuickAccessClick("recycle")}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Recycle Bin ({media.filter((item) => item.isDeleted).length})
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Folders</h3>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowFolderDialog(true)}>
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <div className="space-y-1">
                  {folders.map((folder) => (
                    <Button
                      key={folder}
                      variant={selectedFolder === folder ? "secondary" : "ghost"}
                      className="w-full justify-start"
                      onClick={() => handleFolderClick(folder)}
                    >
                      <Folder className="h-4 w-4 mr-2" />
                      {folder}
                      <Badge variant="outline" className="ml-auto">
                        {media.filter((item) => item.folder === folder && !item.isDeleted).length}
                      </Badge>
                    </Button>
                  ))}
                  {folders.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No folders yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {activeTab === "upload" ? (
              <div className="space-y-6">
                <RegionSelector selectedRegion={selectedRegion} onRegionChange={setSelectedRegion} />
                <UploadZone
                  selectedRegion={selectedRegion}
                  currentFolder={selectedFolder}
                  onUploadComplete={() => {
                    loadFiles()
                    handleTabChange("home")
                  }}
                />
              </div>
            ) : activeTab === "dashboard" ? (
              <AccountDashboard user={user} media={media.filter((item) => !item.isDeleted)} />
            ) : activeTab === "archive" ? (
              <ArchiveSettings
                media={media.filter((item) => !item.isDeleted)}
                onSettingsChange={(settings) => console.log("Archive settings:", settings)}
              />
            ) : activeTab === "settings" ? (
              <div className="space-y-6">
                <SyncStatusComponent />
                <StorageUsageChart providers={cloudProviders} />
                <CloudStorageSettings
                  onSettingsChange={(settings) => {
                    console.log("Storage settings updated:", settings)
                  }}
                />
              </div>
            ) : (
              <>
                {isLoadingFiles ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p>Loading your files...</p>
                  </div>
                ) : viewMode === "grid" ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {filteredMedia.map((item) => (
                      <Card key={item.id} className="group cursor-pointer hover:shadow-lg transition-shadow">
                        <CardContent className="p-0">
                          <div className="relative aspect-square">
                            <Image
                              src={item.thumbnail || "/placeholder.svg"}
                              alt={item.name}
                              fill
                              className="object-cover rounded-t-lg"
                              onClick={() => setSelectedMedia(item)}
                            />

                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-t-lg" />

                            <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
                              <Badge className={getTypeColor(item.type)}>{getTypeIcon(item.type)}</Badge>
                              {item.storageClass && item.storageClass !== "STANDARD" && (
                                <Badge className={getStorageClassColor(item.storageClass)}>{item.storageClass}</Badge>
                              )}
                              {item.isDeleted && <Badge variant="destructive">Deleted</Badge>}
                            </div>

                            {item.type === "video" && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="bg-black/50 rounded-full p-3">
                                  <Play className="h-6 w-6 text-white fill-white" />
                                </div>
                              </div>
                            )}

                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="flex gap-1">
                                {!item.isDeleted && (
                                  <Button
                                    variant="secondary"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      toggleFavorite(item.id)
                                    }}
                                  >
                                    <Heart className={`h-4 w-4 ${item.favorite ? "fill-red-500 text-red-500" : ""}`} />
                                  </Button>
                                )}
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="secondary" size="icon" className="h-8 w-8">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    {item.isDeleted ? (
                                      <>
                                        <DropdownMenuItem onClick={() => handleRestoreFile(item.id)}>
                                          <RotateCcw className="h-4 w-4 mr-2" />
                                          Restore
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          className="text-red-600"
                                          onClick={() => handleDeleteFile(item.id, true)}
                                        >
                                          <Trash2 className="h-4 w-4 mr-2" />
                                          Delete Permanently
                                        </DropdownMenuItem>
                                      </>
                                    ) : (
                                      <>
                                        <DropdownMenuItem onClick={() => handleDownloadFile(item.id)}>
                                          <Download className="h-4 w-4 mr-2" />
                                          Download
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleShareFile(item)}>
                                          <Share2 className="h-4 w-4 mr-2" />
                                          Share
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleMoveFile(item)}>
                                          <Move className="h-4 w-4 mr-2" />
                                          Move to Folder
                                        </DropdownMenuItem>
                                        {item.storageClass === "ARCHIVE" ? (
                                          <DropdownMenuItem onClick={() => handleUnarchiveFile(item.id)}>
                                            <FolderOpen className="h-4 w-4 mr-2" />
                                            Unarchive
                                          </DropdownMenuItem>
                                        ) : (
                                          <DropdownMenuItem onClick={() => handleArchiveFile(item.id)}>
                                            <Archive className="h-4 w-4 mr-2" />
                                            Archive
                                          </DropdownMenuItem>
                                        )}
                                        <DropdownMenuItem
                                          className="text-red-600"
                                          onClick={() => handleDeleteFile(item.id)}
                                        >
                                          <Trash2 className="h-4 w-4 mr-2" />
                                          Delete
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          </div>

                          <div className="p-3">
                            <h4 className="font-medium text-sm truncate">{item.name}</h4>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-xs text-muted-foreground">{item.size}</span>
                              <span className="text-xs text-muted-foreground">{item.date}</span>
                            </div>
                            {item.isDeleted && item.deletedAt && (
                              <div className="text-xs text-red-600 mt-1">
                                Deleted: {new Date(item.deletedAt).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredMedia.map((item) => (
                      <Card key={item.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-4">
                            <div className="relative w-16 h-16 flex-shrink-0">
                              <Image
                                src={item.thumbnail || "/placeholder.svg"}
                                alt={item.name}
                                fill
                                className="object-cover rounded"
                              />
                              {item.type === "video" && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <Play className="h-4 w-4 text-white fill-white" />
                                </div>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium truncate">{item.name}</h4>
                                <Badge className={getTypeColor(item.type)}>{getTypeIcon(item.type)}</Badge>
                                {item.storageClass && item.storageClass !== "STANDARD" && (
                                  <Badge className={getStorageClassColor(item.storageClass)}>{item.storageClass}</Badge>
                                )}
                                {item.favorite && <Heart className="h-4 w-4 fill-red-500 text-red-500" />}
                                {item.isDeleted && <Badge variant="destructive">Deleted</Badge>}
                              </div>
                              <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                                <span>{item.size}</span>
                                <span>{item.date}</span>
                                {item.folder && <span>📁 {item.folder}</span>}
                                {item.isDeleted && item.deletedAt && (
                                  <span className="text-red-600">
                                    Deleted: {new Date(item.deletedAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {!item.isDeleted && (
                                <Button variant="ghost" size="icon" onClick={() => toggleFavorite(item.id)}>
                                  <Heart className={`h-4 w-4 ${item.favorite ? "fill-red-500 text-red-500" : ""}`} />
                                </Button>
                              )}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {item.isDeleted ? (
                                    <>
                                      <DropdownMenuItem onClick={() => handleRestoreFile(item.id)}>
                                        <RotateCcw className="h-4 w-4 mr-2" />
                                        Restore
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        className="text-red-600"
                                        onClick={() => handleDeleteFile(item.id, true)}
                                      >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete Permanently
                                      </DropdownMenuItem>
                                    </>
                                  ) : (
                                    <>
                                      <DropdownMenuItem onClick={() => handleDownloadFile(item.id)}>
                                        <Download className="h-4 w-4 mr-2" />
                                        Download
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => handleShareFile(item)}>
                                        <Share2 className="h-4 w-4 mr-2" />
                                        Share
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => handleMoveFile(item)}>
                                        <Move className="h-4 w-4 mr-2" />
                                        Move to Folder
                                      </DropdownMenuItem>
                                      {item.storageClass === "ARCHIVE" ? (
                                        <DropdownMenuItem onClick={() => handleUnarchiveFile(item.id)}>
                                          <FolderOpen className="h-4 w-4 mr-2" />
                                          Unarchive
                                        </DropdownMenuItem>
                                      ) : (
                                        <DropdownMenuItem onClick={() => handleArchiveFile(item.id)}>
                                          <Archive className="h-4 w-4 mr-2" />
                                          Archive
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem
                                        className="text-red-600"
                                        onClick={() => handleDeleteFile(item.id)}
                                      >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {filteredMedia.length === 0 && !isLoadingFiles && (
                  <div className="text-center py-12">
                    <div className="text-muted-foreground">
                      {showRecycleBin ? (
                        <>
                          <Trash2 className="h-12 w-12 mx-auto mb-4" />
                          <h3 className="text-lg font-medium mb-2">Recycle Bin is Empty</h3>
                          <p>Deleted files will appear here</p>
                        </>
                      ) : showFavoritesOnly ? (
                        <>
                          <Heart className="h-12 w-12 mx-auto mb-4" />
                          <h3 className="text-lg font-medium mb-2">No Favorite Files</h3>
                          <p>Mark files as favorites to see them here</p>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="h-12 w-12 mx-auto mb-4" />
                          <h3 className="text-lg font-medium mb-2">
                            {searchQuery
                              ? `No results for "${searchQuery}"`
                              : selectedFolder
                                ? `No files in "${selectedFolder}"`
                                : "No media found"}
                          </h3>
                          <p>
                            {user?.id === "demo-user-123"
                              ? "Try searching or uploading new files."
                              : "Upload your first file to get started"}
                          </p>
                          <Button className="mt-4" onClick={() => handleTabChange("upload")}>
                            <Upload className="h-4 w-4 mr-2" />
                            Upload Files
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Media Preview Dialog */}
      <Dialog open={!!selectedMedia} onOpenChange={() => setSelectedMedia(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          {selectedMedia && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {getTypeIcon(selectedMedia.type)}
                  {selectedMedia.name}
                  {selectedMedia.storageClass && selectedMedia.storageClass !== "STANDARD" && (
                    <Badge className={getStorageClassColor(selectedMedia.storageClass)}>
                      {selectedMedia.storageClass}
                    </Badge>
                  )}
                  {user?.id === "demo-user-123" && (
                    <Badge variant="outline" className="text-blue-600 border-blue-600">
                      Demo File
                    </Badge>
                  )}
                  {selectedMedia.isDeleted && <Badge variant="destructive">Deleted</Badge>}
                </DialogTitle>
              </DialogHeader>

              <div className="flex flex-col items-center space-y-4">
                <div className="relative max-w-full max-h-[60vh]">
                  {selectedMedia.type === "image" ? (
                    <Image
                      src={selectedMedia.url || "/placeholder.svg"}
                      alt={selectedMedia.name}
                      width={800}
                      height={600}
                      className="object-contain rounded-lg"
                    />
                  ) : selectedMedia.type === "video" ? (
                    <div className="relative">
                      <Image
                        src={selectedMedia.thumbnail || "/placeholder.svg"}
                        alt={selectedMedia.name}
                        width={800}
                        height={600}
                        className="object-contain rounded-lg"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Button size="lg" className="rounded-full">
                          <Play className="h-6 w-6 mr-2 fill-white" />
                          Play Video
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-lg">
                      <FileText className="h-16 w-16 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">{selectedMedia.name}</h3>
                      <p className="text-muted-foreground mb-4">
                        {user?.id === "demo-user-123" ? "Demo document preview" : "Document preview not available"}
                      </p>
                      <Button onClick={() => handleDownloadFile(selectedMedia.id)}>
                        <Download className="h-4 w-4 mr-2" />
                        Download to view
                      </Button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>{selectedMedia.size}</span>
                  <span>•</span>
                  <span>{selectedMedia.date}</span>
                  {selectedMedia.folder && (
                    <>
                      <span>•</span>
                      <span>📁 {selectedMedia.folder}</span>
                    </>
                  )}
                  {selectedMedia.storageClass && (
                    <>
                      <span>•</span>
                      <span>{selectedMedia.storageClass} Storage</span>
                    </>
                  )}
                  {selectedMedia.isDeleted && selectedMedia.deletedAt && (
                    <>
                      <span>•</span>
                      <span className="text-red-600">
                        Deleted: {new Date(selectedMedia.deletedAt).toLocaleDateString()}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {selectedMedia.isDeleted ? (
                    <>
                      <Button variant="outline" onClick={() => handleRestoreFile(selectedMedia.id)}>
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Restore File
                      </Button>
                      <Button variant="destructive" onClick={() => handleDeleteFile(selectedMedia.id, true)}>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Permanently
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button variant="outline" onClick={() => toggleFavorite(selectedMedia.id)}>
                        <Heart
                          className={`h-4 w-4 mr-2 ${selectedMedia.favorite ? "fill-red-500 text-red-500" : ""}`}
                        />
                        {selectedMedia.favorite ? "Remove from favorites" : "Add to favorites"}
                      </Button>
                      <Button variant="outline" onClick={() => handleShareFile(selectedMedia)}>
                        <Share2 className="h-4 w-4 mr-2" />
                        Share
                      </Button>
                      <Button variant="outline" onClick={() => handleDownloadFile(selectedMedia.id)}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                      {selectedMedia.storageClass === "ARCHIVE" ? (
                        <Button variant="outline" onClick={() => handleUnarchiveFile(selectedMedia.id)}>
                          <FolderOpen className="h-4 w-4 mr-2" />
                          Unarchive
                        </Button>
                      ) : (
                        <Button variant="outline" onClick={() => handleArchiveFile(selectedMedia.id)}>
                          <Archive className="h-4 w-4 mr-2" />
                          Archive
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <ShareDialog
        isOpen={showShareDialog}
        onClose={() => {
          setShowShareDialog(false)
          setShareFile(null)
        }}
        file={shareFile}
      />

      {/* Folder Creation Dialog */}
      <FolderDialog
        isOpen={showFolderDialog}
        onClose={() => setShowFolderDialog(false)}
        onFolderCreated={(folderName) => {
          console.log("Folder created:", folderName)
          loadFiles() // Refresh to show new folder structure
        }}
      />

      {/* Move File Dialog */}
      <MoveDialog
        isOpen={showMoveDialog}
        onClose={() => {
          setShowMoveDialog(false)
          setMoveFile(null)
        }}
        file={moveFile}
        folders={folders}
        onFileMoved={() => {
          loadFiles() // Refresh to show updated file locations
        }}
      />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Add bottom padding for mobile nav */}
      <div className="h-20 lg:hidden" />
    </div>
  )
}

export default function PhotoGalleryApp() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
