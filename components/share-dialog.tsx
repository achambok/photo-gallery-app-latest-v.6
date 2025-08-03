"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Copy, Mail, MessageCircle, Twitter, Facebook, Linkedin, QrCode, Link, Clock, CheckCircle } from "lucide-react"
import { apiClient } from "@/lib/api-client"

interface ShareDialogProps {
  isOpen: boolean
  onClose: () => void
  file: {
    id: string
    name: string
    type: string
    size: string
  } | null
}

export function ShareDialog({ isOpen, onClose, file }: ShareDialogProps) {
  const [shareUrl, setShareUrl] = useState("")
  const [expiryDays, setExpiryDays] = useState("7")
  const [copied, setCopied] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)

  if (!file) return null

  const generateShareUrl = async () => {
    setIsGenerating(true)
    try {
      const response = await apiClient.shareFile(file.id, expiryDays)
      if (response.success && response.data) {
        setShareUrl(response.data.shareUrl)
      } else {
        console.error("Failed to generate share URL:", response.error)
      }
    } catch (error) {
      console.error("Error generating share URL:", error)
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = async () => {
    if (!shareUrl) {
      await generateShareUrl()
      return
    }

    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy:", error)
    }
  }

  const shareVia = async (platform: string) => {
    if (!shareUrl) {
      await generateShareUrl()
      return
    }

    const text = `Check out this file: ${file.name}`
    const encodedUrl = encodeURIComponent(shareUrl)
    const encodedText = encodeURIComponent(text)

    const urls = {
      whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      email: `mailto:?subject=${encodedText}&body=Access the file here: ${shareUrl}`,
    }

    window.open(urls[platform as keyof typeof urls], "_blank", "width=600,height=400")
  }

  const generateQRCode = () => {
    if (!shareUrl) {
      generateShareUrl()
      return
    }

    // For demo purposes, show a placeholder QR code
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareUrl)}`
    window.open(qrUrl, "_blank")
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link className="h-5 w-5" />
            Share File
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* File Info */}
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="font-medium truncate">{file.name}</div>
            <div className="text-sm text-muted-foreground">
              {file.size} • {file.type}
            </div>
          </div>

          <Tabs defaultValue="link" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="link">Share Link</TabsTrigger>
              <TabsTrigger value="social">Social Media</TabsTrigger>
            </TabsList>

            <TabsContent value="link" className="space-y-4">
              {/* Expiry Settings */}
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Link expires in
                </label>
                <select
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(e.target.value)}
                  className="w-full p-2 border rounded-md"
                >
                  <option value="1">1 day</option>
                  <option value="7">7 days</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="never">Never</option>
                </select>
              </div>

              {/* Generate/Copy Link */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    value={shareUrl}
                    placeholder="Click 'Generate Link' to create shareable URL"
                    readOnly
                    className="flex-1"
                  />
                  <Button onClick={generateShareUrl} variant="outline" disabled={isGenerating}>
                    {isGenerating ? "..." : "Generate"}
                  </Button>
                </div>

                {shareUrl && (
                  <Button onClick={copyToClipboard} className="w-full" variant="secondary">
                    {copied ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Link
                      </>
                    )}
                  </Button>
                )}
              </div>
            </TabsContent>

            <TabsContent value="social" className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => shareVia("whatsapp")}
                  variant="outline"
                  className="flex items-center gap-2 bg-green-50 hover:bg-green-100"
                >
                  <MessageCircle className="h-4 w-4 text-green-600" />
                  WhatsApp
                </Button>

                <Button
                  onClick={() => shareVia("twitter")}
                  variant="outline"
                  className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100"
                >
                  <Twitter className="h-4 w-4 text-blue-600" />
                  Twitter/X
                </Button>

                <Button
                  onClick={() => shareVia("facebook")}
                  variant="outline"
                  className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100"
                >
                  <Facebook className="h-4 w-4 text-blue-800" />
                  Facebook
                </Button>

                <Button
                  onClick={() => shareVia("linkedin")}
                  variant="outline"
                  className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100"
                >
                  <Linkedin className="h-4 w-4 text-blue-700" />
                  LinkedIn
                </Button>

                <Button
                  onClick={() => shareVia("email")}
                  variant="outline"
                  className="flex items-center gap-2 col-span-2"
                >
                  <Mail className="h-4 w-4" />
                  Email
                </Button>
              </div>

              <div className="text-center">
                <Button variant="outline" className="flex items-center gap-2 bg-transparent" onClick={generateQRCode}>
                  <QrCode className="h-4 w-4" />
                  Generate QR Code
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          <div className="text-xs text-muted-foreground text-center">
            Shared files are encrypted and require the link to access
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
