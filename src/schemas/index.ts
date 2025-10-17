import { z } from 'zod'

export const postSchema = z.object({
  title: z.string().min(1, "Title can't be empty"),
  content: z.string().min(1, "Description can't be empty")
})

export interface UpdatePreferencesPayload {
  user_fullname?: string
  user_description?: string
  mobile_number?: string
  favorite_locations?: FavoriteLocation[]
  interests?: string[]
  pan?: string
  cibil_score?: number
}

export interface FavoriteLocation {
  id?: string
  name: string
  landmark?: string
  type?: string
  // coordinates can be an object { lat, lng } or an array [lng, lat] depending on usage
  coordinates?: { lat: number; lng: number } | [number, number] | string
}
