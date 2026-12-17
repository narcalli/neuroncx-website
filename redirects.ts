import type { NextConfig } from 'next'

export const redirects: NextConfig['redirects'] = async () => {
  const internetExplorerRedirect = {
    destination: '/ie-incompatible.html',
    has: [
      {
        type: 'header' as const,
        key: 'user-agent',
        value: '(.*Trident.*)', // all ie browsers
      },
    ],
    permanent: false,
    source: '/:path((?!ie-incompatible.html$).*)', // all pages except the incompatibility page
  }

  // The bot swarm hub was previewed here before it took over /bot-swarm.
  const botSwarmPreview = {
    source: '/bot-swarm-preview',
    destination: '/bot-swarm',
    permanent: true,
  }

  // The CMS page /integration and the master's preview were replaced by /integrations, drawn from the
  // main Integrations master (app/(frontend)/integrations/page.tsx).
  const integrationsLanding = [
    { source: '/integration', destination: '/integrations', permanent: true },
    { source: '/integrations-preview', destination: '/integrations', permanent: true },
  ]

  const blogRedirect = {
    source: '/blog',
    destination: '/posts',
    permanent: true,
  }

  // Page 1 of the blog index is /posts itself (components/PostsIndex).
  const blogFirstPage = {
    source: '/posts/page/1',
    destination: '/posts',
    permanent: true,
  }

  // Old neuroncx.in addresses, each to its page on this site.
  const oldSite: [string, string][] = [
    ['/ai-assisted-chatbot-for-admissions-college-and-higher-education-institution/3', '/higher-education'],
    ['/knowledge-base/ai-augmented-semantic-content-management-system/4', '/knowledge-base'],
    ['/knowledge-base/ncx_articlegenerate-generative-content-augmentation-workflows/7', '/knowledge-base'],
    ['/knowledge-base/ncx_responsequalitymonitor-monitors-content-quality-threshold/8', '/knowledge-base'],
    ['/omnichannel-cx/multi-modal-transactional-ai-chatbots-for-inbound-sales/2', '/omnichannel-cx'],
    ['/user-analytics/ai-first-customer-data-accumulation-and-analytics-platform/9', '/user-intelligence'],
    ['/omnichannel-cx/ncx-appointment-assist-workflow-on-transactional-chatbot/5', '/omnichannel-cx'],
    ['/omnichannel-cx/ncx-applicationassist-helps-students-on-admission-appilcation-journey/6', '/higher-education'],
    ['/omnichannel-cx/virtual-agent-chatbots-on-whatsapp-business-api/23', '/omnichannel-cx'],
    ['/omnichannel-cx/full-duplex-voice-bots-and-agentless-call-handling/24', '/omnichannel-cx'],
    ['/deep-integrate-your-ai-apps-with-crm-booking-inventory-and-reservation-managers/14', '/integrations'],
    ['/neuroncx-integrations/fbcloud-whatsapp-api-integration-with-leadsquared-powered-by-neuroncx/15', '/integrations/ncx-integrations-leadsquared'],
    ['/neuroncx-integrations/fbcloud-whatsapp-doctor-appointment-booking-with-docpulse-integration/16', '/integrations/docpulse'],
    ['/neuroncx-integrations/fb-cloud-whatsapp-integration-college-admission-management-system/17', '/integrations/meritto'],
    // The blog addresses: each has a published post with the same subject.
    ['/omnichannel-cx/can-whatsapp-flow-api-form-compare-with-native-apps-experience/26', '/posts/can-whatsapp-flow-api-form-compare-with-native-apps-experience'],
    ['/enhance-application-completion-rates-whatsapp-api/25', '/posts/enhance-application-completion-rates-whatsapp-api'],
    ['/omnichannel-cx/leverage-whatsapp-flows-recent-upgrades-for-complex-transactional-forms/27', '/posts/leverage-whatsapp-flows-recent-upgrades-for-complex-transactional-form'],
    ['/omnichannel-cx/three-whatsapp-flows-for-d2c-and-retail/29', '/posts/three-whatsapp-flows-for-d2c-and-retail'],
    ['/omnichannel-cx/four-essential-whatsapp-flows-for-healthcare/28', '/posts/four-essential-whatsapp-flows-for-healthcare'],
    // Any other old address. The number at the end keeps these clear of pages
    // here, which are never three levels deep under these two.
    ['/omnichannel-cx/:slug/:id(\\d+)', '/omnichannel-cx'],
    ['/knowledge-base/:slug/:id(\\d+)', '/knowledge-base'],
    ['/neuroncx-integrations/:path*', '/integrations'],
    ['/user-analytics/:path*', '/user-intelligence'],
  ]

  // Hosts sent for good to the site's own address, chosen by that address so
  // nothing redirects before a real domain is set. On neuroncx.in: the Netlify
  // subdomain. On neuroncx.ai: that and the old neuroncx.in too (Netlify's
  // domain alias normally answers first; this covers it if not). Deploy
  // previews have other hosts.
  const site = (process.env.NEXT_PUBLIC_SERVER_URL || '').trim().replace(/\/+$/, '')
  const toSite = (host: string) => ({
    source: '/:path*',
    has: [{ type: 'host' as const, value: host }],
    destination: `${site}/:path*`,
    permanent: true,
  })
  const hostRedirects = (
    site === 'https://neuroncx.ai'
      ? ['neuroncx.netlify.app', 'neuroncx.in', 'www.neuroncx.in']
      : site === 'https://neuroncx.in'
        ? ['neuroncx.netlify.app']
        : []
  ).map(toSite)

  return [
    ...hostRedirects,
    internetExplorerRedirect,
    botSwarmPreview,
    blogRedirect,
    blogFirstPage,
    ...integrationsLanding,
    ...oldSite.map(([source, destination]) => ({ source, destination, permanent: true })),
  ]
}
