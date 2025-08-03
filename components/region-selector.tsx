"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Globe, Shield, CheckCircle, Info, MapPin } from "lucide-react"
import { type StorageRegion, storageRegions } from "@/lib/cloud-storage"

interface RegionSelectorProps {
  selectedRegion: string
  onRegionChange: (region: string) => void
  className?: string
}

// Cloudflare R2 locations by region
const CLOUDFLARE_LOCATIONS = {
  us: [
    { code: "US-EAST", name: "US East (Virginia)", city: "Ashburn" },
    { code: "US-WEST", name: "US West (California)", city: "San Jose" },
    { code: "US-CENTRAL", name: "US Central (Texas)", city: "Dallas" },
  ],
  eu: [
    { code: "EU-WEST", name: "EU West (Germany)", city: "Frankfurt" },
    { code: "EU-NORTH", name: "EU North (Netherlands)", city: "Amsterdam" },
    { code: "EU-SOUTH", name: "EU South (France)", city: "Paris" },
  ],
  asia: [
    { code: "ASIA-PACIFIC", name: "Asia Pacific (Singapore)", city: "Singapore" },
    { code: "ASIA-EAST", name: "Asia East (Japan)", city: "Tokyo" },
    { code: "ASIA-SOUTH", name: "Asia South (Australia)", city: "Sydney" },
  ],
}

export function RegionSelector({ selectedRegion, onRegionChange, className }: RegionSelectorProps) {
  const [regions] = useState<StorageRegion[]>(storageRegions)
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>([])
  const [selectedLocation, setSelectedLocation] = useState<string>("")

  // Reset benefits and location when region changes
  useEffect(() => {
    setSelectedBenefits([])
    setSelectedLocation("")
  }, [selectedRegion])

  const getRegionBenefits = (regionId: string) => {
    switch (regionId) {
      case "eu":
        return [
          { id: "gdpr", label: "GDPR Compliant", description: "Full compliance with European data protection laws" },
          { id: "eu-laws", label: "EU Data Laws", description: "Adherence to all European Union data regulations" },
          { id: "dpa", label: "Data Protection Act", description: "UK and EU data protection compliance" },
        ]
      case "us":
        return [
          { id: "low-latency", label: "Low Latency", description: "Optimized for North American users" },
          { id: "high-performance", label: "High Performance", description: "Premium infrastructure for fast access" },
          { id: "hipaa", label: "HIPAA Ready", description: "Healthcare data compliance available" },
        ]
      case "asia":
        return [
          { id: "regional-opt", label: "Regional Optimization", description: "Optimized for Asia-Pacific region" },
          { id: "fast-access", label: "Fast Access", description: "Low latency for Asian users" },
          { id: "pdpa", label: "PDPA Compliant", description: "Singapore Personal Data Protection Act" },
        ]
      default:
        return []
    }
  }

  const toggleBenefit = (benefitId: string) => {
    if (!selectedRegion) return // Can't select benefits without a region

    setSelectedBenefits((prev) =>
      prev.includes(benefitId) ? prev.filter((id) => id !== benefitId) : [...prev, benefitId],
    )
  }

  const handleRegionChange = (region: string) => {
    onRegionChange(region)
    // Auto-select first location for the region
    const locations = CLOUDFLARE_LOCATIONS[region as keyof typeof CLOUDFLARE_LOCATIONS]
    if (locations && locations.length > 0) {
      setSelectedLocation(locations[0].code)
    }
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Data Sovereignty Region
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Choose where your data is stored for optimal performance and compliance
        </p>
      </CardHeader>
      <CardContent>
        <RadioGroup value={selectedRegion} onValueChange={handleRegionChange}>
          <div className="space-y-6">
            {regions.map((region) => {
              const benefits = getRegionBenefits(region.id)
              const locations = CLOUDFLARE_LOCATIONS[region.id as keyof typeof CLOUDFLARE_LOCATIONS]
              const isSelected = selectedRegion === region.id

              return (
                <div key={region.id} className="flex items-start space-x-3">
                  <RadioGroupItem value={region.id} id={region.id} className="mt-1" />
                  <div className="flex-1">
                    <Label htmlFor={region.id} className="cursor-pointer">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{region.flag}</span>
                        <span className="font-medium">{region.name}</span>
                        <Badge variant="outline">{region.code}</Badge>
                        {isSelected && (
                          <Badge variant="secondary" className="text-green-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Selected
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{region.description}</p>

                      {/* Server Location Selection */}
                      {isSelected && locations && (
                        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <MapPin className="h-4 w-4 text-blue-600" />
                            <span className="font-medium text-blue-900">Select Server Location</span>
                          </div>
                          <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Choose server location" />
                            </SelectTrigger>
                            <SelectContent>
                              {locations.map((location) => (
                                <SelectItem key={location.code} value={location.code}>
                                  <div className="flex items-center gap-2">
                                    <span>{location.name}</span>
                                    <Badge variant="outline" className="text-xs">
                                      {location.city}
                                    </Badge>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {/* Interactive Benefits - Only for selected region */}
                      {isSelected && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium flex items-center gap-1">
                            <Info className="h-3 w-3" />
                            Compliance & Features
                          </h4>
                          <div className="grid grid-cols-1 gap-2">
                            {benefits.map((benefit) => (
                              <Button
                                key={benefit.id}
                                variant={selectedBenefits.includes(benefit.id) ? "secondary" : "outline"}
                                size="sm"
                                className="justify-start h-auto p-2 text-left"
                                onClick={() => toggleBenefit(benefit.id)}
                              >
                                <div>
                                  <div className="font-medium text-xs">{benefit.label}</div>
                                  <div className="text-xs text-muted-foreground">{benefit.description}</div>
                                </div>
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                    </Label>
                  </div>
                </div>
              )
            })}
          </div>
        </RadioGroup>

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900 mb-1">Data Sovereignty Guarantee</h4>
              <p className="text-sm text-blue-700">
                Your data will be stored exclusively in the selected region and never transferred without your explicit
                consent. All files are encrypted at rest and in transit.
              </p>
              {selectedBenefits.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-blue-600">
                    Active compliance: {selectedBenefits.length} requirements selected
                  </p>
                </div>
              )}
              {selectedLocation && (
                <div className="mt-2">
                  <p className="text-xs text-blue-600">
                    Server location:{" "}
                    {
                      CLOUDFLARE_LOCATIONS[selectedRegion as keyof typeof CLOUDFLARE_LOCATIONS]?.find(
                        (l) => l.code === selectedLocation,
                      )?.name
                    }
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
