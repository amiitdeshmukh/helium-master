import Link from 'next/link'
import { getUserPreferences } from '@/lib/server/preferences'
import { redirect } from 'next/navigation'
import { IoLogoGithub, IoLogoVercel } from 'react-icons/io5'

import { Button } from '@/components/ui'

export default async function Page() {
  const preferences = await getUserPreferences()
  if (preferences) {
    const needsOnboarding = !preferences.mobile_number || !preferences.interests || (Array.isArray(preferences.interests) && preferences.interests.length === 0)
    if (needsOnboarding) redirect('/onboarding')
  }

  return (
    <>
      <section className='space-y-6 pb-8 py-8 md:py-16 lg:py-20 '>
        <div className='container flex max-w-5xl flex-col items-center gap-4 text-center mx-auto'>
          <h1 className='font-bold text-3xl sm:text-5xl md:text-6xl'>
            Helium Homes
          </h1>
          <p>This is a starter project</p>
          <div className='flex gap-x-2 *:*:gap-x-2'>
            <Link
              href='https://github.com/danybeltran/nextjs-typescript-and-postgresql'
              target='_blank'
              rel='noreferrer'
            >
              <Button variant='outline'>
                <IoLogoGithub />
                GitHub
              </Button>
            </Link>
            <Link
              target='_blank'
              href='https://vercel.com/new/clone?repository-url=https://github.com/danybeltran/nextjs-typescript-and-postgresql'
            >
              <Button>
                <IoLogoVercel /> Deploy
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
