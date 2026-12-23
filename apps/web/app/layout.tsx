import type { Metadata, Viewport } from 'next'
import { Big_Shoulders, Newsreader } from 'next/font/google'
import type { ReactNode } from 'react'
import { themeScript } from '@/ui/theme'
import { Providers } from '@/web3/Providers'
import './globals.css'

const display = Big_Shoulders({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-display',
  display: 'swap',
  adjustFontFallback: false,
  fallback: ['Arial Narrow', 'Roboto Condensed', 'sans-serif'],
})

const text = Newsreader({
  subsets: ['latin'],
  axes: ['opsz'],
  style: ['normal', 'italic'],
  variable: '--font-text',
  display: 'swap',
})

const description =
  'Mint a bronze cast on Base Sepolia. Pick a mould, watch the pour, and get a token stamped with its number and your address.'

export const metadata: Metadata = {
  title: 'Foundry',
  description,
  openGraph: { title: 'Foundry', description, type: 'website' },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b0a09' },
    { media: '(prefers-color-scheme: light)', color: '#e8e3da' },
  ],
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
