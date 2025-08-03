import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

// Regional bucket configuration
const REGIONAL_BUCKETS = {
  us: "so-data-us-2025",
  eu: "so-data-eu-2025",
  asia: "so-data-asia-2025",
}

// Create bucket if it doesn't exist
async function ensureBucketExists(bucketName: string, region: string) {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/r2/buckets`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.CLOUDFLARE_R2_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: bucketName,
          locationHint: region === "eu" ? "EEUR" : region === "asia" ? "APAC" : "WNAM",
        }),
      },
    )

    if (response.status === 409) {
      // Bucket already exists, that's fine
      return true
    }

    return response.ok
  } catch (error) {
    console.error("Failed to create bucket:", error)
    return false
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify JWT token
    const authHeader = request.headers.get("authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const token = authHeader.split(" ")[1]
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File
    const region = formData.get("region") as string
    const tags = formData.get("tags") ? JSON.parse(formData.get("tags") as string) : []
    const thumbnail = formData.get("thumbnail") as string | null
    const encryption = formData.get("encryption") ? JSON.parse(formData.get("encryption") as string) : null
    const storageClass = (formData.get("storageClass") as string) || "STANDARD"

    if (!file || !region) {
      return NextResponse.json({ error: "File and region are required" }, { status: 400 })
    }

    // Check file size and recommend desktop app for large files
    const MAX_WEB_SIZE = 5 * 1024 * 1024 * 1024 // 5GB
    if (file.size > MAX_WEB_SIZE) {
      return NextResponse.json(
        {
          error: "File too large for web upload. Please use our desktop application for files larger than 5GB.",
          recommendDesktopApp: true,
          fileSize: file.size,
        },
        { status: 413 },
      )
    }

    const bucketName = REGIONAL_BUCKETS[region as keyof typeof REGIONAL_BUCKETS]
    if (!bucketName) {
      return NextResponse.json({ error: "Invalid region" }, { status: 400 })
    }

    // Ensure bucket exists
    await ensureBucketExists(bucketName, region)

    // Convert file to buffer for R2 upload
    const buffer = Buffer.from(await file.arrayBuffer())
    const fileId = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`

    // Upload to appropriate regional Cloudflare R2 bucket
    const r2Response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/r2/buckets/${bucketName}/objects/${fileId}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${process.env.CLOUDFLARE_R2_TOKEN}`,
          "Content-Type": file.type,
          "X-Custom-Region": region,
          "X-Custom-User-ID": user.id,
          "X-Custom-Storage-Class": storageClass,
          ...(encryption && { "X-Custom-Encrypted": "true" }),
        },
        body: buffer,
      },
    )

    if (!r2Response.ok) {
      const errorText = await r2Response.text()
      console.error("R2 upload failed:", errorText)
      throw new Error(`Failed to upload to R2: ${r2Response.status} ${errorText}`)
    }

    // Store metadata in Supabase
    const metadata = {
      id: fileId,
      user_id: user.id,
      filename: file.name,
      type: file.type,
      size: file.size,
      region: region,
      bucket: bucketName,
      storage_class: storageClass,
      tags: tags,
      thumbnail: thumbnail,
      encrypted: !!encryption,
      encryption_data: encryption,
      uploaded_at: new Date().toISOString(),
    }

    const { error: dbError } = await supabase.from("file_metadata").insert(metadata)

    if (dbError) {
      console.error("Database error:", dbError)
      throw new Error("Failed to store metadata")
    }

    // Generate signed download URL
    const downloadUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/v1/storage/download?fileId=${fileId}&region=${region}`

    return NextResponse.json({
      success: true,
      data: {
        fileId,
        downloadUrl,
        metadata: {
          id: fileId,
          filename: file.name,
          type: file.type,
          size: file.size,
          region,
          bucket: bucketName,
          storageClass,
          uploadedAt: metadata.uploaded_at,
          tags,
          thumbnail,
          encrypted: !!encryption,
        },
      },
    })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Upload failed",
      },
      { status: 500 },
    )
  }
}
