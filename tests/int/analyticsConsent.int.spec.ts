import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { contentSecurityPolicy } from '../../securityHeaders'
import { Analytics } from '@/components/Analytics'
import { consentValue, isAnalyticsCookie, readConsent } from '@/components/Analytics/consent'
import { gaIdFrom } from '@/components/Analytics/id'

/** Google Analytics behind the cookie banner. */

const NOW = Date.UTC(2026, 11, 21)
const DAY = 24 * 60 * 60 * 1000

describe('the stored answer', () => {
  it('reads back what was chosen', () => {
    expect(readConsent(consentValue('granted', NOW), NOW)).toBe('granted')
    expect(readConsent(consentValue('denied', NOW), NOW + 30 * DAY)).toBe('denied')
  })

  it('asks again with no answer, a broken one, or one over a year old', () => {
    expect(readConsent(null, NOW)).toBeNull()
    expect(readConsent('yes', NOW)).toBeNull()
    expect(readConsent(JSON.stringify({ v: 'maybe', at: NOW }), NOW)).toBeNull()
    expect(readConsent(consentValue('granted', NOW), NOW + 366 * DAY)).toBeNull()
  })

  it("knows Google Analytics' own cookies", () => {
    expect(['_ga', '_ga_ABC123', '_gid'].every(isAnalyticsCookie)).toBe(true)
    expect(['ncx-version', '__cf_bm', 'gaxx'].some(isAnalyticsCookie)).toBe(false)
  })
})

describe('the measurement ID', () => {
  it("is the site's own unless Netlify sets another, and \"off\" turns it off", () => {
    expect(gaIdFrom(undefined)).toBe('G-T98LWQSPTG')
    expect(gaIdFrom('  ')).toBe('G-T98LWQSPTG')
    expect(gaIdFrom('G-OTHER123')).toBe('G-OTHER123')
    expect(gaIdFrom('off')).toBe('')
  })
})

describe('the page as served', () => {
  it('carries no Google tag and no banner before the browser reads the answer', () => {
    const html = renderToStaticMarkup(React.createElement(Analytics, { id: 'G-TEST', load: true }))
    expect(html).toBe('')
  })
})

describe('the security policy', () => {
  const csp = contentSecurityPolicy({ cmsUrls: [], isDev: false })
  const directive = (name: string) => csp.split('; ').find((d) => d.startsWith(name + ' ')) ?? ''

  it("allows Google Analytics' tag and the addresses it sends to", () => {
    expect(directive('script-src')).toContain('https://www.googletagmanager.com')
    expect(directive('connect-src')).toContain('https://*.google-analytics.com')
    expect(directive('connect-src')).toContain('https://*.analytics.google.com')
  })
})
