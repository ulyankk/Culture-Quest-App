import type { ReactNode } from 'react'
import AppHeader from './AppHeader'
import AppFooter from './AppFooter'

export default function AppFrame({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-svh bg-paper">
      <AppHeader />
      <main className={`mx-auto px-4 py-8 sm:px-6 sm:py-10 ${wide ? 'max-w-[1440px]' : 'max-w-5xl'}`}>{children}</main>
      <AppFooter />
    </div>
  )
}
