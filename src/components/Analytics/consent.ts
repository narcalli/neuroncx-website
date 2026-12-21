/**
 * The visitor's answer to the cookie banner (Analytics/index.tsx), kept in
 * this browser's localStorage. Google Analytics loads only after "Accept".
 * An answer is asked again after a year, and "Cookie settings" in the footer
 * reopens the banner at any time.
 */

export type Consent = 'granted' | 'denied'

export const CONSENT_KEY = 'ncx-analytics-consent'
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000

/** Fired by the footer's "Cookie settings" to reopen the banner. */
export const OPEN_SETTINGS_EVENT = 'ncx:cookie-settings'

/** The stored answer, or null when there is none, it is unreadable, or it is over a year old. */
export const readConsent = (raw: string | null | undefined, now = Date.now()): Consent | null => {
  if (!raw) return null
  try {
    const { v, at } = JSON.parse(raw) as { v?: unknown; at?: unknown }
    if ((v !== 'granted' && v !== 'denied') || typeof at !== 'number') return null
    return now - at > MAX_AGE_MS ? null : v
  } catch {
    return null
  }
}

export const consentValue = (v: Consent, now = Date.now()): string => JSON.stringify({ v, at: now })

/** Google Analytics' own cookies, to clear when a visitor changes their answer to Decline. */
export const isAnalyticsCookie = (name: string): boolean => name === '_ga' || name.startsWith('_ga_') || name === '_gid'
