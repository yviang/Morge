import { Analytics } from '@vercel/analytics/next'
import { Cormorant_Garamond, Geist, Geist_Mono } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--geist-mono' })
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-heading',
})

export const metadata: Metadata = {
  title: {
    default: 'ELORIA FUNERAL HOME',
    template: '%s | ELORIA FUNERAL HOME',
  },
  description:
    'Compassionate funeral care, casket choices, immediate requests, and cash-only memorial plans for families in the Philippines.',
  applicationName: 'ELORIA FUNERAL HOME',
  generator: 'v0.app',
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f8f6fb',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="bg-background">
      <body className={`${geist.variable} ${geistMono.variable} ${cormorant.variable} min-h-screen antialiased`}>
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
