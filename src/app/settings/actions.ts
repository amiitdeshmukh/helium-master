'use server'

import { getUserPreferences } from '@/lib/server/preferences'
import { prisma } from '@/lib/server/prisma'
import { UpdatePreferencesPayload } from '@/schemas'
import { actionData } from 'atomic-utils'

export async function updateUserPreferences(payload: UpdatePreferencesPayload) {
  const preferences = await getUserPreferences()

  // Ensure favorite_locations is a plain JSON value (no custom class/typed arrays)
  const favLocations = payload.favorite_locations ?? preferences.favorite_locations
  const favLocationsJson = favLocations ? JSON.parse(JSON.stringify(favLocations)) : undefined

  const updatedPreferences = await prisma.preferences.update({
    where: {
      id: preferences.id
    },
    data: {
      user_fullname: payload.user_fullname?.trim() || preferences.user_fullname,
      user_description:
        payload.user_description?.trim() || preferences.user_description
      ,
      // optional fields
      mobile_number: payload.mobile_number ?? preferences.mobile_number,
      // Prisma JSON/update types don't accept `null` in this context; convert null to undefined
      // and ensure the value is plain JSON-compatible
      favorite_locations: favLocationsJson as any,
      interests: payload.interests ?? preferences.interests,
      pan: payload.pan ?? preferences.pan,
      cibil_score: payload.cibil_score ?? preferences.cibil_score
    }
  })

  return actionData(updatedPreferences)
}
