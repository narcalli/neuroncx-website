/**
 * Security headers for every response (next.config.ts headers()).
 *
 * The Content-Security-Policy is enforced. It ran as Report-Only first; a walk
 * through the live site on 17 Nov 2026 reported only Cloudflare's analytics
 * beacon, now allowed. Set ENFORCE_CSP to false to go back to reporting only.
 *
 * What it allows, and why:
 *   - scripts: this site, Next's inline bootstrap scripts, Cloudflare Turnstile,
 *     Cloudflare Web Analytics (injected by Cloudflare in front of the site),
 *     and Google Analytics (loaded only after the cookie banner's Accept)
 *   - styles: inline (blocks and the custom HTML/CSS visuals carry their own)
 *   - fonts: this site (self-hosted by next/font)
 *   - images and video: the CMS, and any https address (S3, editors' own picks)
 *   - frames: Turnstile; and this site may be framed by the CMS (live preview) only
 *
 * X-Frame-Options is not used: it cannot allow the CMS, so it would break
 * live preview. frame-ancestors does that job.
 */

export const ENFORCE_CSP = true

const TURNSTILE = 'https://challenges.cloudflare.com'
const CF_ANALYTICS = 'https://static.cloudflareinsights.com'
// Google Analytics 4: the tag, and where it sends hits (Google's own CSP guidance).
const GA_TAG = 'https://www.googletagmanager.com'
const GA_HITS = ['https://*.google-analytics.com', 'https://*.analytics.google.com', GA_TAG]

const originOf = (value: string): string | null => {
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

export const contentSecurityPolicy = ({ cmsUrls, isDev }: { cmsUrls: string[]; isDev: boolean }): string => {
  const cms = [...new Set(cmsUrls.map(originOf).filter((o): o is string => Boolean(o)))]
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    // Next's dev server evaluates code and reloads over a websocket.
    'script-src': ["'self'", "'unsafe-inline'", TURNSTILE, CF_ANALYTICS, GA_TAG, ...(isDev ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'"],
    'font-src': ["'self'", 'data:'],
    'img-src': ["'self'", 'data:', 'blob:', 'https:', ...cms],
    'media-src': ["'self'", 'blob:', 'https:', ...cms],
    'connect-src': ["'self'", TURNSTILE, 'https://cloudflareinsights.com', ...GA_HITS, ...cms, ...(isDev ? ['ws:'] : [])],
    'frame-src': ["'self'", TURNSTILE],
    'frame-ancestors': ["'self'", ...cms],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  }
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ')
}

export const securityHeaders = (args: { cmsUrls: string[]; isDev: boolean }): { key: string; value: string }[] => [
  {
    key: ENFORCE_CSP ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only',
    value: contentSecurityPolicy(args),
  },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
]
