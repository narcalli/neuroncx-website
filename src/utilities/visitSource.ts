/**
 * Where this visit came from, kept for the visit in sessionStorage and sent
 * with the contact form, so every enquiry records its source whether or not
 * the visitor accepted cookies (neuroncx-cms src/collections/enquiries/source.ts).
 *
 * Read once per full page load (components/VisitSource.tsx), never on in-site
 * navigation: the site changes pages without reloading, and the browser keeps
 * reporting the original referrer, so a tagged internal link would otherwise
 * look like a fresh visit from that outside site.
 *
 * The rules (docs/plans/contact-form-tracking.md):
 * 1. UTM tags, arriving from another site or with no referrer: a new campaign
 *    entry, which replaces what is stored.
 * 2. Nothing stored yet: the first page of the visit. Store it, and the
 *    referrer only when it is another site.
 * 3. Anything else, including an internal link with UTM tags: leave it alone.
 */

export type VisitSource = {
  landingPage: string
  referrer: string
  utmSource: string
  utmMedium: string
  utmCampaign: string
}

export type Device = 'mobile' | 'tablet' | 'desktop'

export const VISIT_SOURCE_KEY = 'ncx-visit-source'
const MAX = 200

const clip = (v: string | null | undefined) => (v || '').replace(/\s+/g, ' ').trim().slice(0, MAX)

/** The host without "www.", so www.neuroncx.ai and neuroncx.ai count as one site. */
const siteOf = (host: string) => host.toLowerCase().replace(/^www\./, '')

const referrerSite = (referrer: string): string => {
  try {
    return referrer ? siteOf(new URL(referrer).hostname) : ''
  } catch {
    return ''
  }
}

/** The referring site's host, or '' when there is none, it is unreadable, or it is this site. */
export const outsideReferrer = (referrer: string, ownHost: string): string => {
  const site = referrerSite(referrer)
  return site && site !== siteOf(ownHost) ? site : ''
}

/** What to store for this page load, or null to leave the stored source alone. */
export const nextVisitSource = ({
  stored,
  url,
  referrer,
}: {
  stored: VisitSource | null
  url: URL
  referrer: string
}): VisitSource | null => {
  const tags = url.searchParams
  const hasUtm = [...tags.keys()].some((k) => k.toLowerCase().startsWith('utm_'))
  const fromOutside = outsideReferrer(referrer, url.hostname)
  const internal = referrerSite(referrer) === siteOf(url.hostname)

  const here = (withUtm: boolean): VisitSource => ({
    landingPage: clip(url.pathname),
    referrer: fromOutside,
    utmSource: withUtm ? clip(tags.get('utm_source')) : '',
    utmMedium: withUtm ? clip(tags.get('utm_medium')) : '',
    utmCampaign: withUtm ? clip(tags.get('utm_campaign')) : '',
  })

  if (hasUtm && !internal) return here(true)
  if (!stored) return here(false)
  return null
}

/** The site's Tailwind breakpoints: md is 768px, lg is 1024px. */
export const deviceOf = (width: number): Device => (width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop')

const parse = (raw: string | null): VisitSource | null => {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<VisitSource>
    return typeof v?.landingPage === 'string' ? (v as VisitSource) : null
  } catch {
    return null
  }
}

/** Runs the rules for this page load and stores the result. Browser only. */
export const captureVisitSource = () => {
  try {
    const stored = parse(window.sessionStorage.getItem(VISIT_SOURCE_KEY))
    const next = nextVisitSource({ stored, url: new URL(window.location.href), referrer: document.referrer })
    if (next) window.sessionStorage.setItem(VISIT_SOURCE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be refused (private browsing): the enquiry then goes without a source.
  }
}

/** The stored source plus the device, to send with the form. Browser only. */
export const visitSourceForForm = (): (Partial<VisitSource> & { device: Device }) => {
  let stored: VisitSource | null = null
  try {
    stored = parse(window.sessionStorage.getItem(VISIT_SOURCE_KEY))
  } catch {
    stored = null
  }
  return { ...(stored ?? {}), device: deviceOf(window.innerWidth) }
}

/** The source as the browser sent it, reduced to the known keys, for the enquiry route. */
export const cleanVisitSource = (raw: unknown): Partial<VisitSource> & { device?: Device } => {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const out: Partial<VisitSource> & { device?: Device } = {}
  for (const key of ['landingPage', 'referrer', 'utmSource', 'utmMedium', 'utmCampaign'] as const) {
    const v = typeof input[key] === 'string' ? clip(input[key] as string) : ''
    if (v) out[key] = v
  }
  if (input.device === 'mobile' || input.device === 'tablet' || input.device === 'desktop') out.device = input.device
  return out
}
