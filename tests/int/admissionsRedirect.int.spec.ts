import { describe, expect, it } from 'vitest'

import { redirects } from '../../redirects'

/**
 * /ai-assisted-chatbot-college-admissions redirects to its article in the CMS
 * (Redirects collection). The code redirects must neither point at that page,
 * which would add a second hop, nor define the page's own redirect.
 */

const PAGE = '/ai-assisted-chatbot-college-admissions'

describe('the old admissions page', () => {
  it('is never the target or the source of a code redirect', async () => {
    const list = await redirects!()
    expect(list.filter((r) => r.destination === PAGE || r.destination.startsWith(`${PAGE}?`))).toEqual([])
    expect(list.filter((r) => r.source === PAGE)).toEqual([])
  })
})
