import { afterEach, describe, expect, it, vi } from 'vitest'

import { cleanParams, isContactLink, track } from '@/components/Analytics/track'
import { consentValue } from '@/components/Analytics/consent'
import { cleanVisitSource, deviceOf, nextVisitSource, outsideReferrer, type VisitSource } from '@/utilities/visitSource'

/** Contact form tracking (docs/plans/contact-form-tracking.md). */

const at = (u: string) => new URL(u)
const stored: VisitSource = {
  landingPage: '/integrations/docpulse',
  referrer: 'google.com',
  utmSource: '',
  utmMedium: '',
  utmCampaign: '',
}

describe('where the visit came from', () => {
  it('starts a new entry for UTM tags from another site, or with no referrer', () => {
    expect(
      nextVisitSource({ stored, url: at('https://neuroncx.ai/pricing?utm_source=linkedin&utm_medium=paid&utm_campaign=dec'), referrer: 'https://www.linkedin.com/feed' }),
    ).toEqual({ landingPage: '/pricing', referrer: 'linkedin.com', utmSource: 'linkedin', utmMedium: 'paid', utmCampaign: 'dec' })
    expect(nextVisitSource({ stored, url: at('https://neuroncx.ai/?utm_source=newsletter'), referrer: '' })).toMatchObject({
      landingPage: '/',
      referrer: '',
      utmSource: 'newsletter',
    })
  })

  it('ignores UTM tags on a link from our own site', () => {
    expect(nextVisitSource({ stored, url: at('https://neuroncx.ai/contact?utm_source=footer'), referrer: 'https://www.neuroncx.ai/pricing' })).toBeNull()
  })

  it('stores the first page of a visit, with the referrer only when it is another site', () => {
    expect(nextVisitSource({ stored: null, url: at('https://neuroncx.ai/healthcare?x=1'), referrer: 'https://www.google.com/' })).toEqual({
      landingPage: '/healthcare',
      referrer: 'google.com',
      utmSource: '',
      utmMedium: '',
      utmCampaign: '',
    })
    expect(nextVisitSource({ stored: null, url: at('https://neuroncx.ai/'), referrer: 'https://neuroncx.ai/blog' })?.referrer).toBe('')
  })

  it('leaves the stored source alone on later pages, including the contact page', () => {
    expect(nextVisitSource({ stored, url: at('https://neuroncx.ai/contact'), referrer: 'https://www.google.com/' })).toBeNull()
  })

  it('never takes our own domain as the referrer', () => {
    expect(outsideReferrer('https://www.neuroncx.ai/x', 'neuroncx.ai')).toBe('')
    expect(outsideReferrer('not a url', 'neuroncx.ai')).toBe('')
  })

  it('names the device by the site breakpoints', () => {
    expect([390, 767, 768, 1023, 1024, 1440].map(deviceOf)).toEqual(['mobile', 'mobile', 'tablet', 'tablet', 'desktop', 'desktop'])
  })

  it('passes only the known keys on to the CMS', () => {
    expect(cleanVisitSource({ landingPage: ' /a ', device: 'phone', email: 'x@y.z', utmSource: 'x'.repeat(300) })).toEqual({
      landingPage: '/a',
      utmSource: 'x'.repeat(200),
    })
    expect(cleanVisitSource('nope')).toEqual({})
  })
})

describe('sending events', () => {
  afterEach(() => vi.unstubAllGlobals())

  const browser = (consent: 'granted' | 'denied' | null) => {
    const gtag = vi.fn()
    vi.stubGlobal('window', { gtag, localStorage: { getItem: () => (consent ? consentValue(consent) : null) } })
    return gtag
  }

  it('sends only after the visitor accepted cookies', () => {
    const gtag = browser('granted')
    track('form_start', { form_id: 'contact' })
    expect(gtag).toHaveBeenCalledWith('event', 'form_start', { form_id: 'contact' })
    for (const answer of ['denied', null] as const) {
      const off = browser(answer)
      track('form_start', { form_id: 'contact' })
      expect(off).not.toHaveBeenCalled()
    }
  })

  it('drops anything that looks like an email or phone number', () => {
    expect(cleanParams({ cta_label: 'Book a demo', a: 'asha@acme.in', b: '+91 98863 99991', n: 12, u: undefined })).toEqual({
      cta_label: 'Book a demo',
      n: 12,
    })
  })

  it('knows a contact link from any other', () => {
    const base = 'https://neuroncx.ai/pricing'
    expect(['/contact', '/contact/', 'https://neuroncx.ai/contact?x=1', '/contact-us'].map((h) => isContactLink(h, base))).toEqual([true, true, true, false])
    expect(isContactLink('https://elsewhere.com/contact', base)).toBe(false)
  })
})
