import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Provider from './session/Provider'
import { Toaster } from 'sonner'
import PageGhost from './components/GhostMascot/PageGhost'
import BootScreen from './components/BootScreen/BootScreen'

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Ghost Finance',
  description: 'In progress...',
  icons: { icon: '/mascot/cat-peek.svg' },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Provider>
          <BootScreen>
            <Toaster />
            <PageGhost />
            <div className="fixed inset-0 -z-10 h-full w-full"></div>
            {children}
          </BootScreen>
        </Provider>
      </body>
    </html>
  )
}
