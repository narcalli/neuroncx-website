import { CONSENT_KEY, readConsent } from './consent'

/**
 * Sends one event to Google Analytics (docs/plans/contact-form-tracking.md).
 * Does nothing unless the visitor accepted cookies and the tag is on the page
 * (Analytics/index.tsx), so it is safe to call anywhere. Never sends personal
 * data: values are short, and any that look like an email address or a phone
 * number are dropped.
 */

export type TrackParams = Record<string, string | number | undefined>

const LOOKS_PERSONAL = /@|\d[\d\s-]{6,}\d/

export const cleanParams = (params: TrackParams): Record<string, string | number> => {
  const out: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'number') {
      if (Number.isFinite(value)) out[key] = value
    } else if (typeof value === 'string') {
      const v = value.replace(/\s+/g, ' ').trim().slice(0, 100)
      if (v && !LOOKS_PERSONAL.test(v)) out[key] = v
    }
  }
  return out
}

export const track = (name: string, params: TrackParams = {}) => {
  if (typeof window === 'undefined') return
  try {
    if (readConsent(window.localStorage.getItem(CONSENT_KEY)) !== 'granted') return
  } catch {
    return
  }
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
  if (typeof gtag === 'function') gtag('event', name, cleanParams(params))
}

/** Whether a link goes to the contact page, the target of every contact button. */
export const isContactLink = (href: string, base: string): boolean => {
  try {
    const url = new URL(href, base)
    return url.origin === new URL(base).origin && url.pathname.replace(/\/+$/, '') === '/contact'
  } catch {
    return false
  }
}
