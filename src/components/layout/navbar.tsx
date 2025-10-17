'use client'

import { usePathname } from 'next/navigation'
import Menu from './menu'

export default function Navbar() {
  const pathname = usePathname();
  if (pathname === '/login') {
    return null
  }
  return (
    <header className='border-b border-neutral-100 dark:border-inherit  sticky top-0 z-50 h-14 items-center bg-background'>
      <div className='max-w-6xl mx-auto flex items-center h-full justify-between py-2 px-6 md:px-8'>
        <Menu />
      </div>
    </header>
  )
}
