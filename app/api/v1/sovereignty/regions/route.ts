import { NextResponse } from "next/server"
import { storageRegions } from "@/lib/cloud-storage"

export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      data: storageRegions,
    })
  } catch (error) {
    console.error("Regions error:", error)
    return NextResponse.json({ error: "Failed to fetch regions" }, { status: 500 })
  }
}
