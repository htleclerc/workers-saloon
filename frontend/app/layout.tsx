import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import ClientInitializer from '@/components/ClientInitializer'
import SWRegister from './sw-register'
import PWAInstallPrompt from '@/components/PWAInstallPrompt'
import { ThemeProvider } from '@/components/ThemeProvider'
import ColorTheme from '@/components/ColorTheme'
import { I18nProvider } from '@/components/I18nProvider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Braiders Salon - Gestion',
  description: 'Application de gestion de salon de coiffure',
  manifest: '/manifest.json',
  themeColor: '#d946ef',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Braiders Salon',
  },
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
    userScalable: true,
  },
  icons: {
    icon: [
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#d946ef" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Braiders Salon" />
      </head>
      <body className={inter.className}>
        <ThemeProvider>
          <I18nProvider>
            <ColorTheme />
            <ClientInitializer />
            <SWRegister />
            <PWAInstallPrompt />
            {children}
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}

