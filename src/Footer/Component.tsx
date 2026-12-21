import Link from 'next/link'
import React from 'react'
import { getGlobal, CMS_TAG } from '@/utilities/cms'
import { Logo } from '@/components/Logo/Logo'
import { pickMedia } from '@/utilities/media'
import { CookieSettingsButton } from '@/components/Analytics'
import { GA_ID } from '@/components/Analytics/id'

function hrefFor(link: any): string {
  if (
    link?.type === 'reference' &&
    typeof link?.reference?.value === 'object' &&
    link?.reference?.value?.slug
  ) {
    const prefix = link.reference.relationTo !== 'pages' ? `/${link.reference.relationTo}` : ''
    return `${prefix}/${link.reference.value.slug}`
  }
  return link?.url || '#'
}

export async function Footer() {
  // One brand mark, set once on the header. The footer used to carry its own
  // upload field, which meant updating the logo in the obvious place changed it
  // in only one of the two places it appears.
  const [footerData, headerData] = await Promise.all([
    getGlobal<any>('footer', { depth: 2, tags: [CMS_TAG, 'footer'] }),
    getGlobal<any>('header', { depth: 2, tags: [CMS_TAG, 'header'] }),
  ])

  // Payload returns media paths relative to its own origin and the site runs on
  // a different one, so the URL has to be made absolute here on the server.
  const logo = pickMedia(headerData?.logo)

  const columns = footerData?.columns || []
  const legalItems = footerData?.legalItems || []

  return (
    <footer className="ncx-footer">
      <style>{`
        .ncx-footer{background:var(--ncx-navy);color:#fff;margin-top:auto;
          font-family:var(--font-body),Arial,sans-serif}
        .ncx-footer .inner{padding-block:64px 36px}
        .ncx-footer .cols{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:48px}
        .ncx-footer .tagline{color:#9AA5BF;margin:16px 0 0;max-width:34ch;font-size:16px;line-height:1.6}
        .ncx-footer .ncx-footer__h{font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          font-weight:500;margin:0 0 14px;color:#9AA5BF}
        .ncx-footer a{display:block;color:#fff;text-decoration:none;font-size:16px;
          margin-bottom:9px;opacity:.85}
        .ncx-footer a:hover{opacity:1}
        /* A heading that links keeps the heading's own size and colour, and says so on hover. */
        .ncx-footer .ncx-footer__h .ncx-footer__hlink{display:inline;color:inherit;font-size:inherit;
          margin:0;opacity:1}
        .ncx-footer .ncx-footer__h .ncx-footer__hlink:hover,
        .ncx-footer .ncx-footer__h .ncx-footer__hlink:focus-visible{color:#fff;text-decoration:underline}
        .ncx-footer .note{margin-top:48px;padding-top:22px;border-top:1px solid rgba(255,255,255,.14);
          font-family:var(--font-display),Arial,sans-serif;font-size:14px;color:#9AA5BF;
          display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
        .ncx-footer .note a{display:inline;margin:0 0 0 16px;color:#9AA5BF;font-size:14px}
        .ncx-footer .note .cookie-settings{margin:0 0 0 16px;padding:0;border:0;background:none;color:#9AA5BF;font:inherit;font-size:14px;cursor:pointer}
        .ncx-footer .note .cookie-settings:hover{color:#fff}
        @media(max-width:900px){
          .ncx-footer .inner{padding-block:44px 28px}
          .ncx-footer .cols{grid-template-columns:1fr;gap:32px}
        }
      `}</style>

      <div className="inner ncx-container">
        <div className="cols">
          <div>
            <Link href="/">
              {/* At the foot of the page: never ahead of the images above it. */}
              <Logo src={logo?.src || null} width={logo?.width} height={logo?.height} loading="lazy" priority="low" />
            </Link>
            {footerData?.tagline ? <p className="tagline">{footerData.tagline}</p> : null}
          </div>

          {columns.map((column: any, i: number) => (
            <div key={i}>
              <h2 className="ncx-footer__h">{column?.title}</h2>
              {(column?.navItems || []).map(({ link }: any, j: number) => (
                <Link key={j} href={hrefFor(link)}>
                  {link?.label}
                </Link>
              ))}
            </div>
          ))}

          {footerData?.email || footerData?.phone ? (
            <div>
              {/* The heading links where the CMS points it, else it stays plain text. */}
              <h2 className="ncx-footer__h">
                {footerData?.linkContactHeading ? (
                  <Link
                    className="ncx-footer__hlink"
                    href={hrefFor(footerData.contactLink)}
                    {...(footerData.contactLink?.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {footerData?.contactHeading || 'Contact'}
                  </Link>
                ) : (
                  footerData?.contactHeading || 'Contact'
                )}
              </h2>
              {footerData?.email ? (
                <a href={`mailto:${footerData.email}`}>{footerData.email}</a>
              ) : null}
              {footerData?.phone ? <a href={`tel:${footerData.phone}`}>{footerData.phone}</a> : null}
            </div>
          ) : null}
        </div>

        <div className="note">
          <span>© {new Date().getFullYear()} NeuronCx</span>
          <span>
            {legalItems.map(({ link }: any, i: number) => (
              <Link key={i} href={hrefFor(link)}>
                {link?.label}
              </Link>
            ))}
            {GA_ID ? <CookieSettingsButton className="cookie-settings" /> : null}
          </span>
        </div>
      </div>
    </footer>
  )
}
