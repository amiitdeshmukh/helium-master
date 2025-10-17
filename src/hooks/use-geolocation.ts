"use client"

import { useState, useEffect } from "react"


export interface Location {
  address: string
  lat: number
  lng: number
  placeId: string
}

interface GeolocationState {
  userLocation: Location | null
  isLoading: boolean
  error: string | null
  requestLocation: () => void
}

export function useGeolocation(): GeolocationState {
  const [userLocation, setUserLocation] = useState<Location | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser")
      return
    }

    setIsLoading(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords

        // Reverse geocode to get address
        if (window.google && window.google.maps) {
          const geocoder = new window.google.maps.Geocoder()
          geocoder.geocode({ location: { lat: latitude, lng: longitude } }, (results, status) => {
            setIsLoading(false)
            if (status === "OK" && results && results[0]) {
              const location: Location = {
                address: results[0].formatted_address,
                lat: latitude,
                lng: longitude,
                placeId: results[0].place_id || "",
              }
              setUserLocation(location)
              // Save to localStorage for future use
              localStorage.setItem("user-location", JSON.stringify(location))
            } else {
              // Fallback without address
              const location: Location = {
                address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
                lat: latitude,
                lng: longitude,
                placeId: "",
              }
              setUserLocation(location)
            }
          })
        } else {
          setIsLoading(false)
          const location: Location = {
            address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
            lat: latitude,
            lng: longitude,
            placeId: "",
          }
          setUserLocation(location)
        }
      },
      (error) => {
        setIsLoading(false)
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setError("Location access denied by user")
            break
          case error.POSITION_UNAVAILABLE:
            setError("Location information is unavailable")
            break
          case error.TIMEOUT:
            setError("Location request timed out")
            break
          default:
            setError("An unknown error occurred while retrieving location")
            break
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000, // 5 minutes
      },
    )
  }

  // Load saved location on mount
  useEffect(() => {
    const saved = localStorage.getItem("user-location")
    if (saved) {
      try {
        const location = JSON.parse(saved)
        setUserLocation(location)
      } catch (error) {
        console.error("Failed to parse saved location:", error)
      }
    }
  }, [])

  return { userLocation, isLoading, error, requestLocation }
}
