import { Inter } from 'next/font/google'
import type { Metadata } from 'next'
import './globals.css'
import 'bs-icon/icons.css'
import { AuthProvider, Navbar, ThemeProvider } from '@/components/layout'

import { AtomicState, cn } from 'atomic-utils'
import { FetchConfig } from 'atomic-utils'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { getUserPreferences } from '@/lib/server/preferences'
import { cookies } from 'next/headers'
import { Toaster } from '@/components/ui/sonner'

export const metadata: Metadata = {
  title: 'Helium Homes',
  description: 'Helium Homes ensures guaranteed rent and hassle-free property management for homeowners. The website highlights their streamlined process, corporate tenants, proactive maintenance, and 24/7 support, offering a trusted solution with transparency and ease.',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico'
  },
  openGraph: {
    title: 'Helium Homes',
    description: 'Helium Homes ensures guaranteed rent and hassle-free property management for homeowners. The website highlights their streamlined process, corporate tenants, proactive maintenance, and 24/7 support, offering a trusted solution with transparency and ease.',
    images: [
      {
        url: 'https://heliumhomes.vercel.app/og.png?v=5',
        width: 1200,
        height: 630,
        alt: 'Helium Homes',
        type: 'image/png',
        secureUrl: 'https://heliumhomes.vercel.app/og.png?v=5'

      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Helium Homes',
    description: 'Helium Homes ensures guaranteed rent and hassle-free property management for homeowners. The website highlights their streamlined process, corporate tenants, proactive maintenance, and 24/7 support, offering a trusted solution with transparency and ease.',
    images: ['https://heliumhomes.vercel.app/og.png']
  }
}

// ✅ Font must be defined here (module scope)
const inter = Inter({ subsets: ['latin'] })


export default async function MainLayout({ children }: LayoutProps<'/'>) {
  const session = await getServerSession()

  const preferences = await getUserPreferences()

  // If user is signed in but preferences are incomplete, redirect to onboarding
  if (preferences) {
    const needsOnboarding = !preferences.mobile_number || !preferences.interests || (Array.isArray(preferences.interests) && preferences.interests.length === 0)
    if (needsOnboarding) {
      // avoid redirecting from the onboarding page itself
      // Note: layout runs for all routes; allow onboarding route to render
      const pathname = '/onboarding'
      if (!pathname.includes('/onboarding')) redirect('/onboarding')
    }
  }

  const serverTheme = 'light'

  return (
    <html suppressHydrationWarning>
      <body className={cn(inter.className, 'overflow-x-hidden')}>
        <ThemeProvider attribute='class' defaultTheme='light' enableSystem={false}>
          <AuthProvider>
            <AtomicState
              value={{
                'server-theme': serverTheme
              }}
            >
              <FetchConfig
                baseUrl='/api'
                value={{
                  Session: session ?? {},
                  Preferences: preferences ?? {}
                }}
              >
                <Navbar />
                {children}
                <Toaster />
              </FetchConfig>
            </AtomicState>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
