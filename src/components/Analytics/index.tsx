'use client'

import Link from 'next/link'
import Script from 'next/script'
import React, { useEffect, useState, useSyncExternalStore } from 'react'

import { CONSENT_KEY, consentValue, isAnalyticsCookie, OPEN_SETTINGS_EVENT, readConsent, type Consent } from './consent'
import { isContactLink, track } from './track'

/**
 * Google Analytics behind a cookie banner. Nothing from Google loads, and no
 * cookie is set, until the visitor accepts. The answer is kept in
 * localStorage (consent.ts); "Cookie settings" in the footer reopens the
 * banner. The layout renders this only when there is a measurement ID (id.ts)
 * and the site is not in draft mode, and passes load only on a production build, so
 * local development and CMS previews are never counted.
 */

// Before hydration there is no localStorage to read, so the banner waits.
const NOT_READ = '\u0000'

const listeners = new Set<() => void>()
const subscribe = (onChange: () => void) => {
  listeners.add(onChange)
  window.addEventListener('storage', onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}
const stored = (): string | null => {
  try {
    return window.localStorage.getItem(CONSENT_KEY)
  } catch {
    return null
  }
}

const clearAnalyticsCookies = () => {
  const host = window.location.hostname
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`]
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0]?.trim()
    if (!name || !isAnalyticsCookie(name)) continue
    for (const d of domains) document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`
  }
}

export const Analytics: React.FC<{ id: string; load: boolean }> = ({ id, load }) => {
  const raw = useSyncExternalStore(subscribe, stored, () => NOT_READ)
  const consent = raw === NOT_READ ? undefined : readConsent(raw)
  const [reopened, setReopened] = useState(false)

  useEffect(() => {
    const open = () => setReopened(true)
    window.addEventListener(OPEN_SETTINGS_EVENT, open)
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open)
  }, [])

  // Every click on a link to the contact page, from anywhere on the site (track.ts).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!link || !isContactLink(link.href, window.location.href)) return
      track('cta_click', { cta_location: window.location.pathname, cta_label: link.textContent ?? '' })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  // In local development Google's tag never loads, so events would go nowhere.
  // A stand-in gtag keeps them in window.dataLayer, where they can be checked;
  // nothing leaves the browser.
  useEffect(() => {
    if (load || consent !== 'granted') return
    const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
    w.dataLayer = w.dataLayer || []
    if (typeof w.gtag !== 'function')
      w.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments)
      }
  }, [load, consent])

  // Google's own switch: a tag already on the page stops sending once declined.
  useEffect(() => {
    if (consent === undefined) return
    ;(window as unknown as Record<string, boolean>)[`ga-disable-${id}`] = consent !== 'granted'
    document.documentElement.dataset.analytics = consent ?? 'unanswered'
  }, [consent, id])

  const choose = (v: Consent) => {
    try {
      window.localStorage.setItem(CONSENT_KEY, consentValue(v))
    } catch {
      // Private browsing can refuse storage: the answer then holds for this visit only.
    }
    if (v === 'denied') clearAnalyticsCookies()
    listeners.forEach((l) => l())
    setReopened(false)
  }

  const showBanner = consent !== undefined && (consent === null || reopened)

  return (
    <>
      {load && consent === 'granted' ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`} strategy="afterInteractive" />
          <Script id="ncx-ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(id)});`}
          </Script>
        </>
      ) : null}
      {showBanner ? (
        <section className="ncx-cookies" role="region" aria-label="Cookie choice">
          <style>{css}</style>
          <p className="ck-title">Cookies</p>
          <p className="ck-text">
            We&apos;d like to use Google Analytics cookies to see how people use this site, so we can improve it.
            Nothing is set unless you accept. See our <Link href="/privacy-policy">Privacy Policy</Link>.
          </p>
          <div className="ck-actions">
            <button type="button" className="ck-btn ck-accept" onClick={() => choose('granted')}>
              Accept
            </button>
            <button type="button" className="ck-btn" onClick={() => choose('denied')}>
              Decline
            </button>
          </div>
        </section>
      ) : null}
    </>
  )
}

/** "Cookie settings" in the footer: reopens the banner to change the answer. */
export const CookieSettingsButton: React.FC<{ className?: string }> = ({ className }) => (
  <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))}>
    Cookie settings
  </button>
)

// Above the WhatsApp button (z-index 50), which it covers only until answered.
const css = `
  .ncx-cookies{position:fixed;left:20px;bottom:20px;z-index:60;width:min(400px,calc(100vw - 40px));
    padding:20px 22px;border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-card);background:var(--ncx-white);
    box-shadow:var(--ncx-lift);font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-ink)}
  .ncx-cookies .ck-title{margin:0 0 6px;font:600 16px var(--font-display),Arial,sans-serif}
  .ncx-cookies .ck-text{margin:0;font-size:14px;line-height:1.55;color:var(--ncx-muted)}
  .ncx-cookies .ck-text a{color:var(--ncx-link);text-decoration:underline}
  .ncx-cookies .ck-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
  .ncx-cookies .ck-btn{min-height:42px;border-radius:8px;border:1px solid var(--ncx-rule-strong);background:var(--ncx-white);
    color:var(--ncx-ink);font:600 14px var(--font-body),Arial,sans-serif;cursor:pointer}
  .ncx-cookies .ck-btn:hover{border-color:var(--ncx-ink)}
  .ncx-cookies .ck-accept{background:var(--ncx-navy);border-color:var(--ncx-navy);color:var(--ncx-on-navy)}
  .ncx-cookies .ck-accept:hover{border-color:var(--ncx-navy)}
  .ncx-cookies a:focus-visible,.ncx-cookies .ck-btn:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}
  @media(max-width:560px){.ncx-cookies{left:12px;right:12px;width:auto;bottom:calc(12px + env(safe-area-inset-bottom,0px))}}
`
