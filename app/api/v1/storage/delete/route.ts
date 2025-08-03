import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function DELETE(request: NextRequest) {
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

    const { fileId, region } = await request.json()

    if (!fileId || !region) {
      return NextResponse.json({ error: "FileId and region are required" }, { status: 400 })
    }

    // Verify file ownership
    const { data: file, error: fetchError } = await supabase
      .from("file_metadata")
      .select("*")
      .eq("id", fileId)
      .eq("user_id", user.id)
      .single()

    if (fetchError || !file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 })
    }

    // Delete from R2
    const r2Response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/r2/buckets/so-data-bucket-2025/objects/${fileId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${process.env.CLOUDFLARE_R2_TOKEN}`,
        },
      },
    )

    if (!r2Response.ok) {
      throw new Error("Failed to delete from R2")
    }

    // Delete metadata from database
    const { error: dbError } = await supabase.from("file_metadata").delete().eq("id", fileId).eq("user_id", user.id)

    if (dbError) {
      throw new Error("Failed to delete metadata")
    }

    return NextResponse.json({
      success: true,
      message: "File deleted successfully",
    })
  } catch (error) {
    console.error("Delete error:", error)
    return NextResponse.json({ error: "Delete failed" }, { status: 500 })
  }
}
