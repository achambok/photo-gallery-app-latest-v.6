interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

interface FileMetadata {
  id: string
  filename: string
  type: string
  size: number
  region: string
  uploadedAt: string
  tags?: string[]
  thumbnail?: string
  storageClass?: string
  folder?: string
  isDeleted?: boolean
  deletedAt?: string
  isFavorite?: boolean
}

interface UploadResponse {
  fileId: string
  downloadUrl: string
  metadata: FileMetadata
}

interface StorageRegion {
  id: string
  name: string
}

class SODataApiClient {
  private baseUrl: string
  public authToken: string | null = null

  constructor(baseUrl = "/api/v1") {
    this.baseUrl = baseUrl
  }

  setAuthToken(token: string) {
    this.authToken = token
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    }

    if (this.authToken) {
      headers.Authorization = `Bearer ${this.authToken}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      })

      const data = await response.json()

      if (!response.ok) {
        return {
          success: false,
          error: data.error || `HTTP ${response.status}: ${response.statusText}`,
        }
      }

      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("API Request Error:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Network error occurred",
      }
    }
  }

  async uploadFile(
    file: File,
    region: string,
    metadata?: { tags?: string[]; storageClass?: string; folder?: string },
  ): Promise<ApiResponse<UploadResponse>> {
    // Handle demo mode - simulate successful upload
    if (this.authToken === "demo-token-123") {
      return new Promise((resolve) => {
        setTimeout(() => {
          const fileId = `demo-upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
          const newFile: FileMetadata = {
            id: fileId,
            filename: file.name,
            type: file.type,
            size: file.size,
            region,
            uploadedAt: new Date().toISOString(),
            tags: metadata?.tags || [],
            storageClass: metadata?.storageClass || "STANDARD",
            folder: metadata?.folder || "Standard",
            thumbnail: this.generateThumbnail(file),
            isFavorite: false,
            isDeleted: false,
          }

          // Persist to localStorage
          this.saveDemoFile(newFile)

          resolve({
            success: true,
            data: {
              fileId,
              downloadUrl: `/placeholder.svg?height=400&width=400&query=${encodeURIComponent(file.name)}`,
              metadata: newFile,
            },
          })
        }, 2000) // Simulate upload time
      })
    }

    // Real upload for authenticated users
    if (!this.authToken) {
      return {
        success: false,
        error: "Authentication required. Please sign in to upload files.",
      }
    }

    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("region", region)
      formData.append("storageClass", metadata?.storageClass || "STANDARD")

      if (metadata?.tags) {
        formData.append("tags", JSON.stringify(metadata.tags))
      }

      if (metadata?.folder) {
        formData.append("folder", metadata.folder)
      }

      const response = await fetch(`${this.baseUrl}/storage/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.authToken}`,
        },
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))

        // Provide specific error messages
        if (response.status === 401) {
          return {
            success: false,
            error: "Authentication failed. Please sign in again.",
          }
        } else if (response.status === 403) {
          return {
            success: false,
            error: "Access denied. Check your permissions.",
          }
        } else if (response.status === 413) {
          return {
            success: false,
            error: "File too large. Use desktop app for files over 5GB.",
          }
        } else if (response.status === 429) {
          return {
            success: false,
            error: "Too many requests. Please wait and try again.",
          }
        }

        throw new Error(errorData.error || `Upload failed: HTTP ${response.status}`)
      }

      const result = await response.json()
      return {
        success: true,
        data: result.data,
      }
    } catch (error) {
      console.error("Upload Error:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Upload failed due to network error",
      }
    }
  }

  private generateThumbnail(file: File): string {
    if (file.type.startsWith("image/")) {
      return `/placeholder.svg?height=200&width=200&query=${encodeURIComponent(`${file.name} image thumbnail`)}`
    } else if (file.type.startsWith("video/")) {
      return `/placeholder.svg?height=200&width=200&query=${encodeURIComponent(`${file.name} video thumbnail`)}`
    } else {
      return `/placeholder.svg?height=200&width=200&query=${encodeURIComponent(`${file.name} document thumbnail`)}`
    }
  }

  private saveDemoFile(file: FileMetadata) {
    const existingFiles = this.getDemoFiles()
    const updatedFiles = [...existingFiles, file]
    localStorage.setItem("demo-files", JSON.stringify(updatedFiles))
  }

  async listFiles(region?: string, includeDeleted = false): Promise<FileMetadata[]> {
    // Return demo data if using demo token
    if (this.authToken === "demo-token-123") {
      const files = this.getDemoFiles()
      return includeDeleted ? files : files.filter((f) => !f.isDeleted)
    }

    const params = new URLSearchParams()
    if (region) params.append("region", region)
    if (includeDeleted) params.append("includeDeleted", "true")

    try {
      const response = await this.request<FileMetadata[]>(`/storage/list?${params}`)

      if (response.success && response.data) {
        // Ensure we have an array
        return Array.isArray(response.data) ? response.data : []
      }

      return []
    } catch (error) {
      console.error("Failed to list files:", error)
      return []
    }
  }

  private getDemoFiles(): FileMetadata[] {
    // Get existing demo files from localStorage to persist uploads
    const existingFiles = localStorage.getItem("demo-files")
    const baseFiles: FileMetadata[] = [
      {
        id: "demo-file-1-sunset-beach",
        filename: "sunset-beach.jpg",
        type: "image/jpeg",
        size: 2400000,
        region: "us",
        uploadedAt: new Date(Date.now() - 86400000).toISOString(),
        tags: ["vacation", "photos"],
        thumbnail: "/placeholder.svg?height=200&width=200",
        storageClass: "STANDARD",
        folder: "Vacation",
        isFavorite: false,
        isDeleted: false,
      },
      {
        id: "demo-file-2-family-reunion",
        filename: "family-reunion.mp4",
        type: "video/mp4",
        size: 15200000,
        region: "us",
        uploadedAt: new Date(Date.now() - 172800000).toISOString(),
        tags: ["family", "videos"],
        thumbnail: "/placeholder.svg?height=200&width=200",
        storageClass: "STANDARD",
        folder: "Family",
        isFavorite: true,
        isDeleted: false,
      },
      {
        id: "demo-file-3-project-report",
        filename: "project-report.pdf",
        type: "application/pdf",
        size: 1800000,
        region: "eu",
        uploadedAt: new Date(Date.now() - 259200000).toISOString(),
        tags: ["work", "documents"],
        thumbnail: "/placeholder.svg?height=200&width=200",
        storageClass: "COLD",
        folder: "Work",
        isFavorite: false,
        isDeleted: false,
      },
      {
        id: "demo-file-4-archived-backup",
        filename: "archived-backup.zip",
        type: "application/zip",
        size: 45000000,
        region: "us",
        uploadedAt: new Date(Date.now() - 2592000000).toISOString(), // 30 days ago
        tags: ["backup", "archive"],
        thumbnail: "/placeholder.svg?height=200&width=200",
        storageClass: "ARCHIVE",
        folder: "Backups",
        isFavorite: false,
        isDeleted: false,
      },
      {
        id: "demo-file-5-deleted-temp",
        filename: "temp-file.txt",
        type: "text/plain",
        size: 1200,
        region: "us",
        uploadedAt: new Date(Date.now() - 86400000).toISOString(),
        tags: ["deleted"],
        thumbnail: "/placeholder.svg?height=200&width=200",
        storageClass: "STANDARD",
        folder: "Standard",
        isFavorite: false,
        isDeleted: true,
        deletedAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
      },
      {
        id: "demo-file-6-mountain-hike",
        filename: "mountain-hike.jpg",
        type: "image/jpeg",
        size: 3200000,
        region: "eu",
        uploadedAt: new Date(Date.now() - 345600000).toISOString(),
        tags: ["adventure", "nature"],
        thumbnail: "/placeholder.svg?height=200&width=200",
        storageClass: "STANDARD",
        folder: "Adventure",
        isFavorite: true,
        isDeleted: false,
      },
    ]

    if (existingFiles) {
      try {
        const parsed = JSON.parse(existingFiles)
        return [...baseFiles, ...parsed]
      } catch (error) {
        console.error("Error parsing demo files:", error)
      }
    }

    return baseFiles
  }

  async deleteFile(fileId: string, region: string, permanent = false): Promise<ApiResponse<void>> {
    // Handle demo mode
    if (this.authToken === "demo-token-123") {
      const files = this.getDemoFiles()
      const updatedFiles = files
        .map((f) =>
          f.id === fileId
            ? permanent
              ? null // Remove completely for permanent delete
              : { ...f, isDeleted: true, deletedAt: new Date().toISOString() }
            : f,
        )
        .filter(Boolean) as FileMetadata[]

      localStorage.setItem("demo-files", JSON.stringify(updatedFiles))
      return { success: true }
    }

    return this.request<void>("/storage/delete", {
      method: "DELETE",
      body: JSON.stringify({ fileId, region, permanent }),
    })
  }

  async restoreFile(fileId: string): Promise<ApiResponse<void>> {
    // Handle demo mode
    if (this.authToken === "demo-token-123") {
      const files = this.getDemoFiles()
      const updatedFiles = files.map((f) => (f.id === fileId ? { ...f, isDeleted: false, deletedAt: undefined } : f))

      localStorage.setItem("demo-files", JSON.stringify(updatedFiles))
      return { success: true }
    }

    return this.request<void>("/storage/restore", {
      method: "POST",
      body: JSON.stringify({ fileId }),
    })
  }

  async toggleFavorite(fileId: string): Promise<ApiResponse<void>> {
    // Handle demo mode
    if (this.authToken === "demo-token-123") {
      const files = this.getDemoFiles()
      const updatedFiles = files.map((f) => (f.id === fileId ? { ...f, isFavorite: !f.isFavorite } : f))

      localStorage.setItem("demo-files", JSON.stringify(updatedFiles))
      return { success: true }
    }

    return this.request<void>("/storage/favorite", {
      method: "POST",
      body: JSON.stringify({ fileId }),
    })
  }

  async moveFile(fileId: string, newFolder: string): Promise<ApiResponse<void>> {
    // Handle demo mode
    if (this.authToken === "demo-token-123") {
      const files = this.getDemoFiles()
      const updatedFiles = files.map((f) => (f.id === fileId ? { ...f, folder: newFolder } : f))

      localStorage.setItem("demo-files", JSON.stringify(updatedFiles))
      return { success: true }
    }

    return this.request<void>("/storage/move", {
      method: "POST",
      body: JSON.stringify({ fileId, folder: newFolder }),
    })
  }

  async archiveFile(fileId: string): Promise<ApiResponse<void>> {
    // Handle demo mode
    if (this.authToken === "demo-token-123") {
      const files = this.getDemoFiles()
      const updatedFiles = files.map((f) => (f.id === fileId ? { ...f, storageClass: "ARCHIVE" } : f))

      localStorage.setItem("demo-files", JSON.stringify(updatedFiles))
      return { success: true }
    }

    return this.request<void>("/storage/archive", {
      method: "POST",
      body: JSON.stringify({ fileId }),
    })
  }

  async unarchiveFile(fileId: string): Promise<ApiResponse<void>> {
    // Handle demo mode
    if (this.authToken === "demo-token-123") {
      const files = this.getDemoFiles()
      const updatedFiles = files.map((f) => (f.id === fileId ? { ...f, storageClass: "STANDARD" } : f))

      localStorage.setItem("demo-files", JSON.stringify(updatedFiles))
      return { success: true }
    }

    return this.request<void>("/storage/unarchive", {
      method: "POST",
      body: JSON.stringify({ fileId }),
    })
  }

  async createFolder(folderName: string): Promise<ApiResponse<void>> {
    // Handle demo mode - folders are created implicitly when files are uploaded
    if (this.authToken === "demo-token-123") {
      return { success: true }
    }

    return this.request<void>("/storage/folder", {
      method: "POST",
      body: JSON.stringify({ folderName }),
    })
  }

  async getDownloadUrl(fileId: string, region: string): Promise<string> {
    // Handle demo mode
    if (this.authToken === "demo-token-123") {
      const files = this.getDemoFiles()
      const file = files.find((f) => f.id === fileId)
      if (file) {
        // Create a blob URL for demo download
        const blob = new Blob([`Demo content for ${file.filename}`], { type: file.type })
        return URL.createObjectURL(blob)
      }
      return `/placeholder.svg?height=400&width=400&query=demo file ${fileId}`
    }

    const params = new URLSearchParams({ fileId, region })
    return `${this.baseUrl}/storage/download?${params}`
  }

  async shareFile(fileId: string, expiryDays: string): Promise<ApiResponse<{ shareUrl: string }>> {
    // Handle demo mode
    if (this.authToken === "demo-token-123") {
      const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
      const shareUrl = `${baseUrl}/shared/${fileId}?expires=${expiryDays}d&demo=true`
      return {
        success: true,
        data: { shareUrl },
      }
    }

    return this.request<{ shareUrl: string }>("/storage/share", {
      method: "POST",
      body: JSON.stringify({ fileId, expiryDays }),
    })
  }

  async getRegions(): Promise<ApiResponse<StorageRegion[]>> {
    return this.request<StorageRegion[]>("/sovereignty/regions")
  }
}

export const apiClient = new SODataApiClient()
export type { FileMetadata, UploadResponse, ApiResponse, StorageRegion }
