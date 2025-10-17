import React from 'react'
import { submitOnboardingAndRedirect } from './actions'

export default function OnboardingPage() {
  async function handleSubmit(formData: FormData) {
    'use server'

    const mobile_number = formData.get('mobile_number') as string
    const interests = (formData.get('interests') as string)?.split(',').map(s => s.trim())
    const pan = formData.get('pan') as string
    const cibil_score = Number(formData.get('cibil_score')) || null
    const favorite_locations_raw = formData.get('favorite_locations') as string
    let favorite_locations = []
    try {
      favorite_locations = favorite_locations_raw ? JSON.parse(favorite_locations_raw) : []
    } catch (e) {
      favorite_locations = []
    }

  await submitOnboardingAndRedirect({ mobile_number, interests, pan, cibil_score, favorite_locations })

    // Client-side redirect isn't available in server action; use revalidation or client navigation instead.
  }

  return (
    <div className='max-w-2xl mx-auto py-12'>
      <h1 className='text-2xl font-semibold mb-4'>Welcome — let's finish your profile</h1>
      <form action={handleSubmit}>
        <label className='block mb-2'>Mobile number</label>
        <input name='mobile_number' className='border p-2 w-full mb-4' />

        <label className='block mb-2'>Interests (comma-separated)</label>
        <input name='interests' className='border p-2 w-full mb-4' />

        <label className='block mb-2'>PAN</label>
        <input name='pan' className='border p-2 w-full mb-4' />

        <label className='block mb-2'>CIBIL score</label>
        <input name='cibil_score' type='number' className='border p-2 w-full mb-4' />

        <label className='block mb-2'>Favorite locations (JSON array)</label>
        <textarea name='favorite_locations' className='border p-2 w-full mb-4' placeholder='[ { "name": "Home", "coordinates": { "lat": 0, "lng": 0 } } ]' />

        <button type='submit' className='btn btn-primary'>Save</button>
      </form>
    </div>
  )
}
