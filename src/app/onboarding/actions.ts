"use server"

import { updateUserPreferences } from '@/app/settings/actions'
import { redirect } from 'next/navigation'

export async function submitOnboarding(data: any) {
  // pass through to server action that updates preferences
  return await updateUserPreferences(data)
}

export async function submitOnboardingAndRedirect(data: any) {
  await updateUserPreferences(data)
  redirect('/')
}
