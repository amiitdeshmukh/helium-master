"use client"

import type React from "react"

import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Search, X, MapPin, Clock, Loader2, Navigation, AlertCircle, LocateFixed } from "lucide-react"
import { useGoogleMaps } from "../hooks/use-google-maps"
import { useGeolocation } from "../hooks/use-geolocation"
import type { google } from "google-maps"
import { FavoriteLocation } from "@/schemas"

interface PlacePrediction {
  place_id: string
  description: string
  structured_formatting: {
    main_text: string
    secondary_text: string
  }
  types: string[]
}

interface AddressFormData {
  addressLine1: string
  addressLine2: string
  city: string
  district: string
  state: string
  pincode: string
  country: string
}

export default function AddressAutocomplete({ locations, setLocations }: { locations: FavoriteLocation[], setLocations: any }) {
  const { isLoaded, loadError } = useGoogleMaps()
  const { userLocation, isLoading: isLocationLoading, error: locationError, requestLocation } = useGeolocation()

  const [address, setAddress] = useState<AddressFormData>({
    addressLine1: "",
    addressLine2: "",
    city: "",
    district: "",
    state: "",
    pincode: "",
    country: "",
  })

  const [searchValue, setSearchValue] = useState("")
  const [predictions, setPredictions] = useState<PlacePrediction[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [selectedPlaceDetails, setSelectedPlaceDetails] = useState<{
    place_id?: string
    name?: string
    formatted_address?: string
    lat?: number
    lng?: number
  } | null>(null)

  const autocompleteServiceRef = useRef<google.maps.places.AutocompleteService | null>(null)
  const placesServiceRef = useRef<google.maps.places.PlacesService | null>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const mapRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const markersRef = useRef<google.maps.Marker[]>([])

  // Initialize Google Maps services
  useEffect(() => {
    if (isLoaded && window.google && window.google.maps && window.google.maps.places) {
      autocompleteServiceRef.current = new window.google.maps.places.AutocompleteService()
      const dummyDiv = document.createElement("div.invisible")
      dummyDiv.tabIndex = -1; // remove tab focus
      dummyDiv.style.display = "none";
      placesServiceRef.current = new window.google.maps.places.PlacesService(dummyDiv)
    }

    // Load recent searches
    const saved = localStorage.getItem("recent-address-searches")
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved))
      } catch (error) {
        console.error("Failed to parse recent searches:", error)
      }
    }
  }, [isLoaded])

  const saveRecentSearch = (searchTerm: string) => {
    const updated = [searchTerm, ...recentSearches.filter((item) => item !== searchTerm)].slice(0, 5)
    setRecentSearches(updated)
    localStorage.setItem("recent-address-searches", JSON.stringify(updated))
  }

  const parseAddressComponents = (place: google.maps.places.PlaceResult): AddressFormData => {
    const components = place.address_components || []

    // Log all components for debugging
    console.log("All address components:", components)

    const newAddress: AddressFormData = {
      addressLine1: "",
      addressLine2: "",
      city: "",
      district: "",
      state: "",
      pincode: "",
      country: "",
    }

    let streetNumber = ""
    let route = ""

    components.forEach((component) => {
      const types = component.types

      // Log each component's types and values
      console.log("Component:", {
        types: types,
        short_name: component.short_name,
        long_name: component.long_name,
      })

      if (types.includes("street_number")) {
        streetNumber = component.long_name
      }
      if (types.includes("route")) {
        route = component.long_name
      }
      if (types.includes("locality") || types.includes("sublocality_level_1")) {
        newAddress.city = component.long_name
      }
      if (types.includes("administrative_area_level_2")) {
        newAddress.district = component.long_name
      }
      if (types.includes("administrative_area_level_1")) {
        newAddress.state = component.long_name
      }
      if (types.includes("postal_code")) {
        newAddress.pincode = component.long_name
      }
      if (types.includes("country")) {
        newAddress.country = component.long_name
      }
    })

    // Log the final parsed address
    console.log("Parsed address:", newAddress)

    // Combine street number and route for address line 1
    newAddress.addressLine1 = `${streetNumber} ${route}`.trim()

    return newAddress
  }

  const searchPlaces = (query: string) => {
    if (!autocompleteServiceRef.current || query.length < 2) {
      setPredictions([])
      setShowDropdown(false)
      return
    }

    setIsSearching(true)

    const request: google.maps.places.AutocompletionRequest = {
      input: query,
      // Remove types restriction to get all results
    }

    // Add location bias if user location is available
    if (userLocation) {
      request.location = new window.google.maps.LatLng(userLocation.lat, userLocation.lng)
      request.radius = 50000 // 50km radius
    }

    autocompleteServiceRef.current.getPlacePredictions(request, (predictions, status) => {
      setIsSearching(false)
      if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
        setPredictions(predictions as PlacePrediction[])
        setShowDropdown(true)
      } else {
        setPredictions([])
        setShowDropdown(false)
      }
    })
  }

  const handleSearchChange = (value: string) => {
    setSearchValue(value)

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Debounce search
    searchTimeoutRef.current = setTimeout(() => {
      searchPlaces(value)
    }, 300)
  }

  const handlePlaceSelect = (placeId: string, description: string) => {
    if (!placesServiceRef.current) return

    setIsSearching(true)
    setShowDropdown(false)

    placesServiceRef.current.getDetails(
      {
        placeId: placeId,
        fields: ["place_id", "formatted_address", "address_components", "geometry.location", "name"],
      },
      (place, status) => {
        setIsSearching(false)
        if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
          const parsedAddress = parseAddressComponents(place)
          setAddress(parsedAddress)
          setSearchValue(place.formatted_address || description)
          setSelectedPlaceDetails({
            place_id: place.place_id,
            name: place.name || undefined,
            formatted_address: place.formatted_address || undefined,
            lat: place.geometry?.location?.lat?.() ?? undefined,
            lng: place.geometry?.location?.lng?.() ?? undefined
          })
          saveRecentSearch(place.formatted_address || description)
        }
      },
    )
  }

  const handleRecentSearchSelect = (searchTerm: string) => {
    setSearchValue(searchTerm)
    searchPlaces(searchTerm)
  }

  const handleUseCurrentLocation = () => {
    if (userLocation) {
    } else {
      requestLocation()
    }
  }

  const handleInputChange = (field: keyof AddressFormData, value: string) => {
    setAddress((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleSearchFocus = () => {
    if (searchValue.length >= 2) {
      searchPlaces(searchValue)
    } else if (recentSearches.length > 0) {
      setShowDropdown(true)
    }
  }

  const handleClearSearch = () => {
    setSearchValue("")
    setPredictions([])
    setShowDropdown(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log("Address submitted:", address)
    // Handle form submission here
  }

  const addLocation = () => {
    // Compose a FavoriteLocation from selectedPlaceDetails + address
    const name = selectedPlaceDetails?.name || searchValue || address.addressLine1 || `${address.city}`
    const landmark = address.addressLine2 || ''
    const type = 'place'
    // Only use geometry coordinates when a place was explicitly selected.
    // Do NOT fallback to browser geolocation automatically to avoid accidentally
    // adding the current location when user didn't choose it.
    const coords = selectedPlaceDetails?.lat !== undefined && selectedPlaceDetails?.lng !== undefined
      ? { lat: selectedPlaceDetails.lat, lng: selectedPlaceDetails.lng }
      : undefined

    const newLocation: FavoriteLocation = {
      id: `${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      name: name,
      landmark: landmark,
      type,
      coordinates: coords ?? ''
    }

    // avoid duplicates by name+formatted_address
    const exists = locations.some(l => l.name === newLocation.name && JSON.stringify(l.coordinates) === JSON.stringify(newLocation.coordinates))
    if (!exists) {
      setLocations([...locations, newLocation])
      saveRecentSearch(searchValue || name)
      // clear selection
      setSearchValue('')
      setPredictions([])
      setShowDropdown(false)
      setAddress({
        addressLine1: "",
        addressLine2: "",
        city: "",
        district: "",
        state: "",
        pincode: "",
        country: "",
      })
      setSelectedPlaceDetails(null)
    }
  }

  const removeLocation = (id: string) => {
    setLocations(locations.filter(l => l.id !== id))
  }

  // Initialize map and update markers when locations/userLocation change
  useEffect(() => {
    if (!isLoaded || !mapRef.current || !window.google) return

    // create map instance if missing
    if (!mapInstanceRef.current) {
      const center = userLocation
        ? { lat: userLocation.lat, lng: userLocation.lng }
        : { lat: 20.5937, lng: 78.9629 } // fallback to India

      mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
        center,
        zoom: 5,
        disableDefaultUI: true,
        // Disable default keyboard shortcuts (like '?' help overlay)
        keyboardShortcuts: false,
        // Disable default double-click zoom
        disableDoubleClickZoom: true,
        // Disable default map type controls
        mapTypeControl: false,
        // Disable default scale controls

      })
    }

    if (mapRef.current) {
      mapRef.current.tabIndex = -1
      mapRef.current.blur()

      const stopKeyboard = (e: KeyboardEvent) => {
        e.stopPropagation()
      }
      mapRef.current.addEventListener("keydown", stopKeyboard)
      mapRef.current.addEventListener("keypress", stopKeyboard)
      mapRef.current.addEventListener("keyup", stopKeyboard)

      // cleanup
      return () => {
        mapRef.current?.removeEventListener("keydown", stopKeyboard)
        mapRef.current?.removeEventListener("keypress", stopKeyboard)
        mapRef.current?.removeEventListener("keyup", stopKeyboard)
      }
    }

    // clear existing markers
    markersRef.current.forEach((m) => m.setMap(null))
    markersRef.current = []

    const bounds = new window.google.maps.LatLngBounds()
    let haveCoords = false

    locations.forEach((loc) => {
      let coordObj: { lat: number; lng: number } | null = null
      if (loc.coordinates && typeof loc.coordinates === "object" && "lat" in (loc.coordinates as any) && "lng" in (loc.coordinates as any)) {
        coordObj = { lat: Number((loc.coordinates as any).lat), lng: Number((loc.coordinates as any).lng) }
      } else if (Array.isArray(loc.coordinates) && loc.coordinates.length >= 2) {
        coordObj = { lat: Number((loc.coordinates as any)[0]), lng: Number((loc.coordinates as any)[1]) }
      } else if (typeof loc.coordinates === "string") {
        try {
          const parsed = JSON.parse(loc.coordinates)
          if (parsed && typeof parsed === "object" && "lat" in parsed && "lng" in parsed) {
            coordObj = { lat: Number(parsed.lat), lng: Number(parsed.lng) }
          }
        } catch (e) {
          // ignore
        }
      }

      if (coordObj && mapInstanceRef.current) {
        haveCoords = true
        const marker = new window.google.maps.Marker({
          position: coordObj,
          map: mapInstanceRef.current,
          title: loc.name,
        })
        markersRef.current.push(marker)
        bounds.extend(coordObj)
      }
    })

    if (haveCoords && mapInstanceRef.current) {
      try {
        mapInstanceRef.current.fitBounds(bounds, 50)
      } catch (e) {
        // fallback: set center to first marker
        const first = markersRef.current[0]
        if (first) {
          mapInstanceRef.current.setCenter(first.getPosition() as google.maps.LatLng)
          mapInstanceRef.current.setZoom(12)
        }
      }
    } else if (userLocation && mapInstanceRef.current) {
      mapInstanceRef.current.setCenter({ lat: userLocation.lat, lng: userLocation.lng })
      mapInstanceRef.current.setZoom(12)
    }

    // cleanup on unmount
    return () => {
      markersRef.current.forEach((m) => m.setMap(null))
      markersRef.current = []
    }
  }, [isLoaded, locations, userLocation])

  if (loadError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{loadError}</AlertDescription>
      </Alert>
    )
  }

  if (!isLoaded) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Loading Google Maps...</span>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full mx-auto py-2 shadow-none border-none">
      <CardContent className="space-y-6 p-0">
        {/* Map view showing all selected locations */}
        {(locations && locations.length > 0) || userLocation ? (
          <div className="w-full">
            <div ref={mapRef} className="w-full max-w-96 h-64 rounded-md overflow-hidden border" />
          </div>
        ) : null}
        {/* Location Permission Request */}
        {!userLocation && !locationError && (
          <Alert>
            <Navigation className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span className="text-sm">Enable location for better search results</span>
              <Button
                variant="outline"
                size="sm"
                onClick={requestLocation}
                disabled={isLocationLoading}
                className="ml-2 bg-transparent"
                type="button"
              >
                {isLocationLoading ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin mr-1" />
                    Getting...
                  </>
                ) : (
                  "Enable Location"
                )}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Location Error */}
        {locationError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span className="text-sm">{locationError}</span>
              <Button variant="outline" size="sm" onClick={requestLocation} className="ml-2 bg-transparent" type="button"
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Current Location Display */}
        {userLocation && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/30 p-3 rounded-md">
            <Navigation className="w-4 h-4 text-green-600" />
            <span className="flex-1">Your location: {userLocation.address}</span>
            <Button variant="ghost" size="sm" onClick={handleUseCurrentLocation} className="h-auto p-1" type="button">
              <LocateFixed className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Address Search */}
        <div className="space-y-2">
          <Label htmlFor="address-search">Search Address</Label>
          <div className="relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                id="address-search"
                type="text"
                placeholder="Start typing your address..."
                value={searchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={handleSearchFocus}
                className="pl-10 pr-10"
              />
              {isSearching && (
                <Loader2 className="absolute right-10 top-1/2 transform -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
              )}
              {searchValue && !isSearching && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearSearch}
                  type="button"
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Button
                type="button"
                onClick={addLocation}
                disabled={!selectedPlaceDetails}
              >
                Add location
              </Button>
              <div className="text-sm text-muted-foreground">{locations.length} saved</div>
            </div>

            {/* Search Dropdown */}
            {showDropdown && (
              <Card className="absolute top-full left-0 right-0 z-50 mt-1 max-h-80 overflow-hidden shadow-lg">
                <CardContent className="p-0">
                  <div className="max-h-80 overflow-y-auto">
                    {/* Recent Searches */}
                    {predictions.length === 0 && recentSearches.length > 0 && searchValue.length < 2 && (
                      <>
                        <div className="px-4 py-2 text-xs font-medium text-muted-foreground bg-muted/50 border-b">
                          Recent Searches
                        </div>
                        {recentSearches.map((search, index) => (
                          <button
                            key={`recent-${index}`}
                            type="button"
                            onClick={() => handleRecentSearchSelect(search)}
                            className="w-full text-left px-4 py-3 hover:bg-muted transition-colors border-b last:border-b-0 flex items-center gap-3"
                          >
                            <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium truncate">{search}</div>
                            </div>
                          </button>
                        ))}
                      </>
                    )}

                    {/* Search Results */}
                    {predictions.length > 0 && (
                      <>
                        <div className="px-4 py-2 text-xs font-medium text-muted-foreground bg-muted/50 border-b">
                          Search Results
                        </div>
                        {predictions.map((prediction) => (
                          <button
                            key={prediction.place_id}
                            type="button"
                            onClick={() => handlePlaceSelect(prediction.place_id, prediction.description)}
                            className="w-full text-left px-4 py-3 hover:bg-muted transition-colors border-b last:border-b-0 flex items-center gap-3"
                          >
                            <MapPin className="w-4 h-4 text-gray-500 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium truncate">
                                {prediction.structured_formatting.main_text}
                              </div>
                              <div className="text-xs text-muted-foreground truncate">
                                {prediction.structured_formatting.secondary_text}
                              </div>
                            </div>
                          </button>
                        ))}
                      </>
                    )}

                    {/* No Results */}
                    {predictions.length === 0 && searchValue.length >= 2 && !isSearching && (
                      <div className="px-4 py-6 text-center text-muted-foreground">
                        <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No addresses found</p>
                        <p className="text-xs">Try a different search term</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        {/* 
        <div className="space-y-2">
          <Label htmlFor="addressLine1">Address Line 1 *</Label>
          <Input
            id="addressLine1"
            placeholder="Street number and name"
            value={address.addressLine1}
            onChange={(e) => handleInputChange("addressLine1", e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="addressLine2">Address Line 2</Label>
          <Input
            id="addressLine2"
            placeholder="Apartment, suite, unit, building, floor, etc."
            value={address.addressLine2}
            onChange={(e) => handleInputChange("addressLine2", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              placeholder="City"
              value={address.city}
              onChange={(e) => handleInputChange("city", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="district">District</Label>
            <Input
              id="district"
              placeholder="District"
              value={address.district}
              onChange={(e) => handleInputChange("district", e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="state">State *</Label>
            <Input
              id="state"
              placeholder="State"
              value={address.state}
              onChange={(e) => handleInputChange("state", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pincode">Pincode *</Label>
            <Input
              id="pincode"
              placeholder="Pincode"
              value={address.pincode}
              onChange={(e) => handleInputChange("pincode", e.target.value)}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="country">Country *</Label>
          <Input
            id="country"
            placeholder="Country"
            value={address.country}
            onChange={(e) => handleInputChange("country", e.target.value)}
            required
          />
        </div> */}

        {/* Selected Favorite Locations */}
        {locations && locations.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium">Saved locations</div>
            <div className="grid gap-2">
              {locations.map((loc) => (
                <div key={loc.id} className="flex items-center justify-between gap-3 p-2 border rounded">
                  <div>
                    <div className="font-medium">{loc.name}</div>
                    {loc.landmark && <div className="text-xs text-muted-foreground">{loc.landmark}</div>}
                    <div className="text-xs text-muted-foreground">{typeof loc.coordinates === 'string' ? loc.coordinates : JSON.stringify(loc.coordinates)}</div>
                  </div>
                  <div>
                    <Button variant="ghost" size="sm" onClick={() => removeLocation(loc.id!)} type="button">
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  )
}
