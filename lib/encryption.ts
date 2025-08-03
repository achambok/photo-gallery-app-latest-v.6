// Client-side encryption utilities
export class FileEncryption {
  private static async generateKey(): Promise<CryptoKey> {
    return await crypto.subtle.generateKey(
      {
        name: "AES-GCM",
        length: 256,
      },
      true,
      ["encrypt", "decrypt"],
    )
  }

  private static async exportKey(key: CryptoKey): Promise<string> {
    const exported = await crypto.subtle.exportKey("raw", key)
    return btoa(String.fromCharCode(...new Uint8Array(exported)))
  }

  private static async importKey(keyString: string): Promise<CryptoKey> {
    const keyData = new Uint8Array(
      atob(keyString)
        .split("")
        .map((char) => char.charCodeAt(0)),
    )

    return await crypto.subtle.importKey(
      "raw",
      keyData,
      {
        name: "AES-GCM",
        length: 256,
      },
      true,
      ["encrypt", "decrypt"],
    )
  }

  static async encryptFile(
    file: File,
    userKey?: string,
  ): Promise<{
    encryptedFile: Blob
    key: string
    iv: string
  }> {
    // Generate or use provided key
    const key = userKey ? await this.importKey(userKey) : await this.generateKey()

    // Generate random IV
    const iv = crypto.getRandomValues(new Uint8Array(12))

    // Read file as array buffer
    const fileBuffer = await file.arrayBuffer()

    // Encrypt the file
    const encryptedBuffer = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      key,
      fileBuffer,
    )

    // Create encrypted blob with same type
    const encryptedFile = new Blob([encryptedBuffer], { type: file.type })

    return {
      encryptedFile,
      key: await this.exportKey(key),
      iv: btoa(String.fromCharCode(...iv)),
    }
  }

  static async decryptFile(
    encryptedBlob: Blob,
    keyString: string,
    ivString: string,
    originalType: string,
  ): Promise<Blob> {
    // Import key and IV
    const key = await this.importKey(keyString)
    const iv = new Uint8Array(
      atob(ivString)
        .split("")
        .map((char) => char.charCodeAt(0)),
    )

    // Read encrypted data
    const encryptedBuffer = await encryptedBlob.arrayBuffer()

    // Decrypt
    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      key,
      encryptedBuffer,
    )

    return new Blob([decryptedBuffer], { type: originalType })
  }

  static async generateUserMasterKey(): Promise<string> {
    const key = await this.generateKey()
    return await this.exportKey(key)
  }
}
