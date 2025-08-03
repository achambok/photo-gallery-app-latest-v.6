"use client"

import type React from "react"

import { createContext, useContext, useEffect, useState } from "react"
import { createClient, type User } from "@supabase/supabase-js"
import { apiClient } from "@/lib/api-client"

// Provide fallback values for demo mode when environment variables are not set
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://demo.supabase.co"
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "demo-anon-key"

const supabase = createClient(supabaseUrl, supabaseAnonKey)

interface AuthContextType {
  user: User | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signOut: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check for demo user in localStorage
    const demoUser = localStorage.getItem("demo-user")
    if (demoUser) {
      try {
        const parsedUser = JSON.parse(demoUser)
        setUser(parsedUser)
        // Set a mock token for demo mode
        apiClient.setAuthToken("demo-token-123")
        setLoading(false)
        return
      } catch (error) {
        console.error("Error parsing demo user:", error)
        localStorage.removeItem("demo-user")
      }
    }

    // If no real Supabase URL is provided, use demo mode
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL === "https://demo.supabase.co") {
      // Create a demo user for testing
      const demoUser = {
        id: "demo-user-123",
        email: "demo@example.com",
        user_metadata: {
          full_name: "Demo User",
          avatar_url: "/placeholder.svg?height=40&width=40",
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      setUser(demoUser as User)
      apiClient.setAuthToken("demo-token-123")
      setLoading(false)
      return
    }

    // Get initial session for real Supabase
    const getInitialSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        setUser(session?.user ?? null)

        if (session?.access_token) {
          apiClient.setAuthToken(session.access_token)
        } else if (session?.user) {
          // Fallback for demo or development
          apiClient.setAuthToken("demo-token-123")
        }

        setLoading(false)
      } catch (error) {
        console.error("Error getting session:", error)
        setLoading(false)
      }
    }

    getInitialSession()

    // Listen for auth changes only if we have a real Supabase URL
    let subscription: any = null

    try {
      const {
        data: { subscription: authSubscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        setUser(session?.user ?? null)

        if (session?.access_token) {
          apiClient.setAuthToken(session.access_token)
        } else if (session?.user) {
          // Fallback for demo or development
          apiClient.setAuthToken("demo-token-123")
        }

        setLoading(false)
      })

      subscription = authSubscription
    } catch (error) {
      console.error("Error setting up auth listener:", error)
      setLoading(false)
    }

    return () => {
      if (subscription) {
        subscription.unsubscribe()
      }
    }
  }, [])

  const signOut = async () => {
    // Clear demo user
    localStorage.removeItem("demo-user")

    // Sign out from Supabase only if we have a real URL
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL !== "https://demo.supabase.co") {
      try {
        await supabase.auth.signOut()
      } catch (error) {
        console.error("Error signing out:", error)
      }
    }

    // Clear API client token
    apiClient.setAuthToken("")

    // Reset user state
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, signOut }}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

// Helper function to set demo user
export const setDemoUser = (user: any) => {
  localStorage.setItem("demo-user", JSON.stringify(user))
  // Set demo token immediately
  apiClient.setAuthToken("demo-token-123")
  window.location.reload()
}
