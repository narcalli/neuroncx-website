/**
 * The Google Analytics 4 measurement ID. NEXT_PUBLIC_GA_ID in Netlify wins
 * when set; otherwise the site's own ID. It is not a secret: Google's tag
 * shows it in every page's source. Set NEXT_PUBLIC_GA_ID to "off" to turn
 * Google Analytics and the cookie banner off without a code change.
 */
const DEFAULT_GA_ID = 'G-T98LWQSPTG'

export const gaIdFrom = (env: string | undefined): string => {
  const value = env?.trim()
  if (value?.toLowerCase() === 'off') return ''
  return value || DEFAULT_GA_ID
}

export const GA_ID = gaIdFrom(process.env.NEXT_PUBLIC_GA_ID)
