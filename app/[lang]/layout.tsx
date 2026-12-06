import type { Metadata } from "next"
import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from "next/font/google"
import "../globals.css"
import "../motion.css"
import { UiProvider } from "@/components/ui/provider"
import { Toaster } from "@/components/ui/toaster"
import { dirOf, isLocale, locales } from "@/i18n/config"
import { I18nProvider } from "@/i18n/I18nProvider"
import { dictionaryFor } from "@/i18n/dictionaries"

import Providers from "./providers"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

// Geist has no Arabic letters; the browser takes them from this font.
const arabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
})

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

type Props = { children: ReactNode; params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const t = dictionaryFor(lang)
  return {
    title: t.meta.title,
    description: t.meta.description,
    alternates: { languages: { en: "/en", ar: "/ar" } },
  }
}

export default async function RootLayout({ children, params }: Readonly<Props>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  return (
    <html
      lang={lang}
      dir={dirOf(lang)}
      className={`${geistSans.variable} ${geistMono.variable} ${arabic.variable}`}
      suppressHydrationWarning
    >
      <body>
        <I18nProvider locale={lang}>
          <Providers>
            <UiProvider>
              {children}
              <Toaster />
            </UiProvider>
          </Providers>
        </I18nProvider>
      </body>
    </html>
  )
}
