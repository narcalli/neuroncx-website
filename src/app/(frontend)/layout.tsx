import type { Metadata } from 'next'

import { cn } from '@/utilities/ui'
import localFont from 'next/font/local'
import React from 'react'

import { Analytics } from '@/components/Analytics'
import { VisitSource } from '@/components/VisitSource'
import { GA_ID } from '@/components/Analytics/id'
import { DraftBanner } from '@/components/DraftBanner'
import { SiteWhatsappButton } from '@/components/SiteWhatsappButton'
import { Footer } from '@/Footer/Component'
import { Header } from '@/Header/Component'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { jsonLdHtml, siteIdentity } from '@/utilities/jsonLd'
import { DEFAULT_DESCRIPTION, DEFAULT_LOGO_PATH, DEFAULT_TITLE, SITE_NAME } from '@/utilities/siteDefaults'
import { draftMode } from 'next/headers'

import './fonts.css'
import './globals.css'
import { MotionProvider } from '@/motion/MotionProvider'
import { LoopWatch } from '@/motion/LoopWatch'
import { ReadingProgress } from '@/motion/ReadingProgress'
import { CMS_TAG, getGlobal } from '@/utilities/cms'
import { getPayloadURL, getServerSideURL } from '@/utilities/getURL'
import { getSiteSettings, siteFileUrl } from '@/utilities/siteSettings'
import { currentVersionTarget } from '@/utilities/versionCookie'

// The site's three faces, from files in ./fonts so the build never downloads from Google.
// Every block reads these variables instead of importing a face itself, so swapping one is
// a change here (and in fonts.css) and nowhere else. Weights are the union of what the
// blocks were requesting before they were centralised.
const displayFont = localFont({
  src: [
    { path: './fonts/poppins-500-latin.woff2', weight: '500', style: 'normal' },
    { path: './fonts/poppins-600-latin.woff2', weight: '600', style: 'normal' },
    { path: './fonts/poppins-700-latin.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-display',
  adjustFontFallback: false,
  fallback: ['Poppins Ext', 'Poppins Fallback', 'sans-serif'],
})
const bodyFont = localFont({
  // 700 for the customer page, whose headings are set in this face.
  src: [
    { path: './fonts/inter-variable-latin.woff2', weight: '400 700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-body',
  adjustFontFallback: false,
  fallback: ['Inter Ext', 'Inter Fallback', 'sans-serif'],
})
const labelFont = localFont({
  src: [
    { path: './fonts/ibm-plex-mono-400-latin.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ibm-plex-mono-500-latin.woff2', weight: '500', style: 'normal' },
    { path: './fonts/ibm-plex-mono-600-latin.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-label',
  adjustFontFallback: false,
  fallback: ['IBM Plex Mono Ext', 'IBM Plex Mono Fallback', 'monospace'],
})

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { isEnabled } = await draftMode()
  const version = isEnabled ? await currentVersionTarget() : null
  const settings = await getSiteSettings()
  // The Footer's contact address, for search engines; the same request as the Footer's, so it is read once.
  const footer = await getGlobal<{ email?: string | null }>('footer', { depth: 2, tags: [CMS_TAG, 'footer'] })

  // Each icon falls back to the file shipped in public/ when the CMS field is empty.
  const faviconIco = siteFileUrl(settings.faviconIco) || '/favicon.ico'
  const faviconSvg = siteFileUrl(settings.faviconSvg) || '/favicon.svg'
  const favicon32 = siteFileUrl(settings.favicon32)
  const appleTouchIcon = siteFileUrl(settings.appleTouchIcon)
  // Site Settings, Animations: on until set. In the server HTML, so CSS holds before any script runs.
  const animations = settings.animations || 'on'
  // The logo and favicon load from the CMS address: open that connection early.
  const cmsOrigin = getPayloadURL()
  // Who runs the site, for search engines (utilities/jsonLd.ts). Left out until the site's address is set.
  const identity = siteIdentity({
    siteUrl: getServerSideURL(),
    name: settings.siteName || SITE_NAME,
    legalName: settings.organisation?.legalName,
    description: settings.defaultDescription || DEFAULT_DESCRIPTION,
    logo: siteFileUrl(settings.organisation?.logo) || DEFAULT_LOGO_PATH,
    profiles: settings.organisation?.profiles?.map((p) => p.url),
    email: footer?.email,
  })

  return (
    <html
      className={cn(
        displayFont.variable,
        bodyFont.variable,
        labelFont.variable,
      )}
      lang="en"
      data-motion={animations}
      suppressHydrationWarning
    >
      <head>
        {cmsOrigin ? <link rel="preconnect" href={cmsOrigin} /> : null}
        <link href={faviconIco} rel="icon" sizes="32x32" />
        <link href={faviconSvg} rel="icon" type="image/svg+xml" />
        {favicon32 ? <link href={favicon32} rel="icon" type="image/png" sizes="32x32" /> : null}
        {appleTouchIcon ? <link href={appleTouchIcon} rel="apple-touch-icon" sizes="180x180" /> : null}
        <link href="/manifest.webmanifest" rel="manifest" />
        {settings.themeColor ? <meta name="theme-color" content={settings.themeColor} /> : null}
        {identity ? <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(identity)} /> : null}
      </head>
      <body>
        {/* The first stop for keyboard users: past the header to the content. */}
        <a className="ncx-skip" href="#main">
          Skip to content
        </a>
        <MotionProvider site={animations}>
          <ReadingProgress />
          <LoopWatch />
          <Header />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <Footer />
          <SiteWhatsappButton />
        </MotionProvider>
        {/* Google Analytics behind the cookie banner; never in a CMS preview, and loads only on a production build. */}
        {/* Where the visit came from, sent with the contact form (utilities/visitSource.ts). */}
        {!isEnabled ? <VisitSource /> : null}
        {GA_ID && !isEnabled ? <Analytics id={GA_ID} load={process.env.NODE_ENV === 'production'} /> : null}
        {/* Every page, while draft mode is on: a preview is never mistaken for the live site. */}
        {isEnabled ? <DraftBanner version={version ? { at: version.at } : null} /> : null}
      </body>
    </html>
  )
}

// metadataBase only when the site's address is known: without it there are
// no relative share URLs left to resolve (see mergeOpenGraph, generateMeta).
const siteUrl = getServerSideURL()
// Google Search Console's HTML tag code, for the https://neuroncx.ai/ property. Not secret: it is in
// every page's source. GOOGLE_SITE_VERIFICATION in Netlify wins; "off" leaves the tag out.
const DEFAULT_GOOGLE_VERIFICATION = 'M_pVqCOVk7b37InsAPM26ApOBo763KC065ilbFoPJ9U'
const googleVerificationEnv = process.env.GOOGLE_SITE_VERIFICATION?.trim()
const googleVerification =
  googleVerificationEnv === 'off' ? '' : googleVerificationEnv || DEFAULT_GOOGLE_VERIFICATION

// The site-wide defaults (siteDefaults.ts). Each page's own metadata replaces them.
export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  openGraph: mergeOpenGraph(),
  twitter: {
    card: 'summary_large_image',
    // TODO: add `creator` (and `site`) once NeuronCx has an X/Twitter handle.
  },
}
