import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url)
    const region = searchParams.get("region")

    let query = supabase
      .from("file_metadata")
      .select("*")
      .eq("user_id", user.id)
      .order("uploaded_at", { ascending: false })

    if (region) {
      query = query.eq("region", region)
    }

    const { data: files, error } = await query

    if (error) {
      throw new Error("Failed to fetch files")
    }

    const formattedFiles = files.map((file) => ({
      id: file.id,
      filename: file.filename,
      type: file.type,
      size: file.size,
      region: file.region,
      uploadedAt: file.uploaded_at,
      tags: file.tags || [],
      thumbnail: file.thumbnail,
    }))

    return NextResponse.json({
      success: true,
      data: formattedFiles,
    })
  } catch (error) {
    console.error("List files error:", error)
    return NextResponse.json({ error: "Failed to list files" }, { status: 500 })
  }
}
