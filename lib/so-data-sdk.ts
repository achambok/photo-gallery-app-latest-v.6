// SO-DATA Platform SDK for JavaScript/TypeScript
export interface SODataConfig {
  apiUrl?: string
  authToken?: string
  region?: string
  encryption?: boolean
}

export interface FileUploadOptions {
  region?: string
  tags?: string[]
  encrypt?: boolean
  generateThumbnail?: boolean
}

export interface FileMetadata {
  id: string
  filename: string
  type: string
  size: number
  region: string
  uploadedAt: string
  tags?: string[]
  thumbnail?: string
  encrypted?: boolean
}

export class SODataSDK {
  private config: Required<SODataConfig>

  constructor(config: SODataConfig = {}) {
    this.config = {
      apiUrl: config.apiUrl || "/api/v1",
      authToken: config.authToken || "",
      region: config.region || "us",
      encryption: config.encryption || false,
    }
  }

  setAuthToken(token: string): void {
    this.config.authToken = token
  }

  setRegion(region: string): void {
    this.config.region = region
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.config.apiUrl}${endpoint}`

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    }

    if (this.config.authToken) {
      headers.Authorization = `Bearer ${this.config.authToken}`
    }

    const response = await fetch(url, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Request failed" }))
      throw new Error(error.error || `HTTP ${response.status}`)
    }

    return response.json()
  }

  async uploadFile(
    file: File,
    options: FileUploadOptions = {},
  ): Promise<{
    fileId: string
    downloadUrl: string
    metadata: FileMetadata
  }> {
    const uploadOptions = {
      region: options.region || this.config.region,
      tags: options.tags || [],
      encrypt: options.encrypt || this.config.encryption,
      generateThumbnail: options.generateThumbnail || true,
    }

    let fileToUpload = file
    let encryptionData: { key: string; iv: string } | undefined

    // Client-side encryption if enabled
    if (uploadOptions.encrypt) {
      const { FileEncryption } = await import("./encryption")
      const { encryptedFile, key, iv } = await FileEncryption.encryptFile(file)
      fileToUpload = new File([encryptedFile], file.name, { type: file.type })
      encryptionData = { key, iv }
    }

    // Generate thumbnail if requested
    let thumbnail: string | undefined
    if (uploadOptions.generateThumbnail) {
      const { ThumbnailGenerator } = await import("./thumbnail-generator")

      if (file.type.startsWith("image/")) {
        thumbnail = await ThumbnailGenerator.generateImageThumbnail(file)
      } else if (file.type.startsWith("video/")) {
        thumbnail = await ThumbnailGenerator.generateVideoThumbnail(file)
      } else {
        thumbnail = ThumbnailGenerator.generateDocumentThumbnail(file)
      }
    }

    const formData = new FormData()
    formData.append("file", fileToUpload)
    formData.append("region", uploadOptions.region)
    formData.append("tags", JSON.stringify(uploadOptions.tags))

    if (thumbnail) {
      formData.append("thumbnail", thumbnail)
    }

    if (encryptionData) {
      formData.append("encryption", JSON.stringify(encryptionData))
    }

    const response = await fetch(`${this.config.apiUrl}/storage/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.authToken}`,
      },
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Upload failed" }))
      throw new Error(error.error || `HTTP ${response.status}`)
    }

    const result = await response.json()
    return result.data
  }

  async listFiles(region?: string): Promise<FileMetadata[]> {
    const params = new URLSearchParams()
    if (region) params.append("region", region)

    const response = await this.request<{ data: FileMetadata[] }>(`/storage/list?${params}`)
    return response.data
  }

  async deleteFile(fileId: string, region?: string): Promise<void> {
    await this.request("/storage/delete", {
      method: "DELETE",
      body: JSON.stringify({
        fileId,
        region: region || this.config.region,
      }),
    })
  }

  async downloadFile(fileId: string, region?: string): Promise<Blob> {
    const params = new URLSearchParams({
      fileId,
      region: region || this.config.region,
    })

    const response = await fetch(`${this.config.apiUrl}/storage/download?${params}`, {
      headers: {
        Authorization: `Bearer ${this.config.authToken}`,
      },
    })

    if (!response.ok) {
      throw new Error("Download failed")
    }

    return response.blob()
  }

  async getRegions(): Promise<Array<{ id: string; name: string; code: string }>> {
    const response = await this.request<{ data: any[] }>("/sovereignty/regions")
    return response.data
  }
}

// Default export for easy importing
export default SODataSDK
