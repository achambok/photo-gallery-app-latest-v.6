export class ThumbnailGenerator {
  static async generateImageThumbnail(file: File, maxSize = 200): Promise<string> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")
      const img = new Image()

      img.onload = () => {
        // Calculate dimensions
        const { width, height } = this.calculateDimensions(img.width, img.height, maxSize)

        canvas.width = width
        canvas.height = height

        // Draw and compress
        ctx?.drawImage(img, 0, 0, width, height)

        // Convert to base64 with compression
        const thumbnail = canvas.toDataURL("image/jpeg", 0.7)
        resolve(thumbnail)
      }

      img.onerror = reject
      img.src = URL.createObjectURL(file)
    })
  }

  static async generateVideoThumbnail(file: File, timeOffset = 1): Promise<string> {
    return new Promise((resolve, reject) => {
      const video = document.createElement("video")
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")

      video.onloadedmetadata = () => {
        video.currentTime = Math.min(timeOffset, video.duration / 2)
      }

      video.onseeked = () => {
        const { width, height } = this.calculateDimensions(video.videoWidth, video.videoHeight, 200)

        canvas.width = width
        canvas.height = height

        ctx?.drawImage(video, 0, 0, width, height)

        const thumbnail = canvas.toDataURL("image/jpeg", 0.7)
        resolve(thumbnail)

        // Cleanup
        URL.revokeObjectURL(video.src)
      }

      video.onerror = reject
      video.src = URL.createObjectURL(file)
      video.load()
    })
  }

  static generateDocumentThumbnail(file: File): string {
    // Generate a simple document icon thumbnail
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")

    canvas.width = 200
    canvas.height = 200

    if (ctx) {
      // Background
      ctx.fillStyle = "#f8f9fa"
      ctx.fillRect(0, 0, 200, 200)

      // Document icon
      ctx.fillStyle = "#6c757d"
      ctx.fillRect(40, 30, 120, 140)

      // Corner fold
      ctx.fillStyle = "#495057"
      ctx.beginPath()
      ctx.moveTo(140, 30)
      ctx.lineTo(160, 50)
      ctx.lineTo(140, 50)
      ctx.closePath()
      ctx.fill()

      // Lines
      ctx.fillStyle = "#ffffff"
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(55, 70 + i * 15, 90, 2)
      }
    }

    return canvas.toDataURL("image/png")
  }

  private static calculateDimensions(originalWidth: number, originalHeight: number, maxSize: number) {
    let { width, height } = { width: originalWidth, height: originalHeight }

    if (width > height) {
      if (width > maxSize) {
        height = (height * maxSize) / width
        width = maxSize
      }
    } else {
      if (height > maxSize) {
        width = (width * maxSize) / height
        height = maxSize
      }
    }

    return { width: Math.round(width), height: Math.round(height) }
  }
}
