import { siteUrlFor } from '@/utilities/siteDefaults'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { CaseStudyGridBlock } from '@/blocks/CaseStudyGrid/Component'
import { ExpandingCardCtaBlock } from '@/components/lazyClient'
import { BlockIcon } from '@/components/BlockIcon'
import { Breadcrumbs, buildTrail } from '@/components/Breadcrumbs'
import RichText from '@/components/RichText'
import { getMany, CMS_TAG, notFoundUnlessCmsDown } from '@/utilities/cms'
import {
  byOrderThenName,
  hasPublicPage,
  publicCustomerQuery,
  publicCustomers,
  sectorIds,
} from '@/utilities/customers'
import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'
import { SplitHeading } from '@/motion/SplitHeading'
import { Toc } from './Toc'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { previewedVersionOf } from '@/utilities/versionPreview'
import { robotsFor } from '@/utilities/searchVisibility'
import type { Customer, Integration, Product, Sector } from '@/payload-types'

type Args = { params: Promise<{ slug: string }> }

/**
 * A customer's own page, in the site's light theme. Shown only for a
 * published customer with its own page switched on. The CMS sets that to
 * false for any customer with Show real name off and strips their details,
 * so every result and quote that arrives here may be shown.
 */
const loadCustomer = async (slug: string): Promise<(Customer & { slug: string }) | null> => {
  // An old version opened from the CMS History tab, whatever its status.
  const previewed = await previewedVersionOf<Customer & { slug: string }>('customers', slug)
  if (previewed) return previewed
  const docs = await getMany<Customer>(
    'customers',
    {
      ...publicCustomerQuery,
      'where[slug][equals]': slug,
      limit: 1,
      depth: 2,
    },
    { tags: [CMS_TAG, 'customers', `customer-${slug}`] },
  )
  const c = publicCustomers(docs)[0]
  return hasPublicPage(c) ? c : null
}

// Up to three other customers in the same sector that have their own page.
const loadOthers = async (c: Customer): Promise<Customer[]> => {
  const ids = sectorIds(c.sectors)
  if (!ids.length) return []
  const docs = await getMany<Customer>(
    'customers',
    {
      ...publicCustomerQuery,
      'where[sectors][in]': ids.join(','),
      'where[hasOwnPage][equals]': true,
      'where[id][not_equals]': c.id,
      sort: 'order',
      limit: 12,
      depth: 1,
    },
    { tags: [CMS_TAG, 'customers'] },
  )
  return publicCustomers(docs).filter(hasPublicPage).sort(byOrderThenName).slice(0, 3)
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const c = await loadCustomer(slug)
  if (!c) return {}
  const canonical = siteUrlFor(`/customers/${slug}`)
  // The SEO tab wins where it is filled; the page's own heading and summary
  // are the fallback, as they were before the tab existed.
  const title = c.meta?.title || c.heroHeading || c.name
  const description = c.meta?.description || c.summary
  const shareImage = pickMedia(c.meta?.image as MediaValue)
  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    // "Hide from search engines" on the SEO tab: noindex, follow.
    ...robotsFor(c),
    openGraph: mergeOpenGraph({
      title,
      ...(description ? { description } : {}),
      ...(canonical ? { url: canonical } : {}),
      // Without one the site falls back to the drawn card.
      ...(shareImage ? { images: [{ url: shareImage.src }] } : {}),
    }),
  }
}

const populated = <T extends { id: string }>(
  list?: (string | T | null | undefined)[] | null,
): T[] => (list || []).filter((x): x is T => Boolean(x && typeof x === 'object'))

const hasText = (rich: unknown) =>
  Boolean(rich && typeof rich === 'object' && (rich as any).root?.children?.length)

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section'

// "since" is a full date; the page shows month and year. Read in India time,
// so a date picked as midnight IST does not slip into the previous month.
const monthYear = (iso?: string | null) => {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

type Part = { id: string; title: string; eyebrow?: string; body: unknown }
type Quote = NonNullable<Customer['quotes']>[number]

export default async function CustomerPage({ params }: Args) {
  const { slug } = await params
  const c = await loadCustomer(slug)
  if (!c) notFoundUnlessCmsDown()
  const others = await loadOthers(c)

  const sectors = populated<Sector>(c.sectors)
  const products = populated<Product>(c.products)
  const integrations = populated<Integration>(c.integrations)
  const logo = pickMedia(c.image as MediaValue)
  const logoHeight = Math.round(40 * ((c.logoScale ?? 100) / 100))
  const since = monthYear(c.since)

  // Details card rows; a row with no value is left out.
  const rows: { label: string; value: React.ReactNode }[] = []
  if (c.city) rows.push({ label: 'City', value: c.city })
  if (typeof c.locations === 'number')
    rows.push({ label: 'Sites', value: new Intl.NumberFormat('en-IN').format(c.locations) })
  if (since) rows.push({ label: 'Customer since', value: since })
  if (products.length) {
    rows.push({
      label: 'Products',
      value: (
        <span className="pills">
          {products.map((p) => (
            <span key={p.id} className="tag">
              {p.name}
            </span>
          ))}
        </span>
      ),
    })
  }
  const hasCard = Boolean(logo || rows.length)

  // Results, with each source numbered once and listed under the band. When
  // every result shares one source, the line just names it.
  const results = (c.results || []).filter((r) => r && r.value && r.metric)
  const sources = Array.from(
    new Set(results.map((r) => r.source?.trim()).filter((s): s is string => Boolean(s))),
  )
  const oneSource = sources.length === 1 && results.every((r) => r.source?.trim() === sources[0])
  const sourceNumber = (r: (typeof results)[number]) =>
    !oneSource && r.source?.trim() ? sources.indexOf(r.source.trim()) + 1 : null

  // Story sections, in order, with unique anchors for "On this page". The
  // "What they use" heading further down already has its own id.
  const parts: Part[] = []
  const used = new Set<string>(['what-they-use'])
  const addPart = (title: string, body: unknown, eyebrow?: string) => {
    let id = slugify(title)
    for (let n = 2; used.has(id); n++) id = `${slugify(title)}-${n}`
    used.add(id)
    parts.push({ id, title, body, eyebrow })
  }
  if (hasText(c.challenge)) addPart('The challenge', c.challenge)
  if (hasText(c.approach)) addPart('What we set up', c.approach)
  for (const s of c.storySections || []) {
    if (!s || (!s.heading && !hasText(s.body))) continue
    const product = s.product && typeof s.product === 'object' ? (s.product as Product) : null
    addPart(s.heading || product?.name || 'More detail', s.body, product?.name)
  }
  // Quotes sit between sections; any left over follow the last one.
  const quotes = (c.quotes || []).filter((q): q is Quote => Boolean(q && q.quote && q.person))
  const between = Math.max(0, parts.length - 1)
  const flow: ({ kind: 'part'; part: Part } | { kind: 'quote'; quote: Quote })[] = []
  parts.forEach((part, i) => {
    flow.push({ kind: 'part', part })
    if (i < between && quotes[i]) flow.push({ kind: 'quote', quote: quotes[i] })
  })
  quotes
    .slice(Math.min(between, quotes.length))
    .forEach((quote) => flow.push({ kind: 'quote', quote }))

  return (
    <article className="ncx-cust">
      <style>{`
        /* The page's two section steps, named here and used everywhere below,
           so the rhythm is one decision rather than six separate numbers. */
        .ncx-cust{font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body);
          --sec:clamp(56px,7vw,80px);--sec-lg:clamp(72px,9vw,112px)}

        /* Hero: the same stage, breadcrumb pill and spacing as the Stat Hero
           on /integrations. */
        .ncx-cust__hero{position:relative;overflow:hidden;isolation:isolate;
          background:var(--wash);padding:0 0 var(--sec)}
        .ncx-cust__hero::before{content:"";position:absolute;inset:-35%;z-index:0;
          background:
            radial-gradient(38% 46% at 18% 28%, var(--g1), transparent 66%),
            radial-gradient(44% 52% at 78% 16%, var(--g2), transparent 66%),
            radial-gradient(46% 54% at 62% 88%, var(--g3), transparent 66%),
            radial-gradient(42% 50% at 8% 86%, var(--g4), transparent 66%);
          animation:ncxDrift 26s ease-in-out infinite alternate;will-change:transform}
        @keyframes ncxDrift{
          0%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}
          50%{transform:translate3d(5%,-4%,0) scale(1.16) rotate(4deg)}
          100%{transform:translate3d(-4%,5%,0) scale(1.06) rotate(-3deg)}
        }
        @media(prefers-reduced-motion:reduce){.ncx-cust__hero::before{animation:none}}
        .ncx-cust__hero .inner{position:relative;z-index:1;padding-block:calc(64px + clamp(44px,6vw,76px)) 0;
          --crumb-top:calc(28px - clamp(44px,6vw,76px))}
        .ncx-cust__grid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,.9fr);gap:56px;align-items:start}
        .ncx-cust__grid.is-single{grid-template-columns:minmax(0,1fr)}
        /* With no card beside it the heading has the whole row, which is far
           too long a line to read. Hold it to the measure it has with one. */
        .ncx-cust__grid.is-single h1{max-width:min(100%,20ch)}
        .ncx-cust .sectors{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px;padding:0;list-style:none}
        .ncx-cust .sector{font-size:12px;font-weight:500;color:var(--ncx-ink);background:var(--ncx-white);
          border:1px solid var(--ncx-rule);border-radius:999px;padding:5px 12px}
        .ncx-cust h1{font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:clamp(32px,4.6vw,56px);line-height:1.1;letter-spacing:-.021em;
          margin:0;max-width:var(--ncx-heading-max);text-wrap:balance;color:var(--ncx-ink)}
        .ncx-cust .sub{margin:24px 0 0;max-width:52ch;font-size:18px;line-height:1.56;color:var(--ncx-muted)}
        .ncx-cust .cta{margin-top:34px;display:flex;gap:12px;flex-wrap:wrap}
        .ncx-cust .btn{font-family:var(--font-display),Arial,sans-serif;font-size:15px;font-weight:500;
          padding:13px 24px;border-radius:8px;text-decoration:none;display:inline-block;
          background:var(--ncx-crimson);color:var(--ncx-on-navy);transition:background .18s ease}
        .ncx-cust .btn:hover{background:var(--ncx-crimson-hover)}
        .ncx-cust .btn:focus-visible,.ncx-cust a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}

        /* Details card */
        .ncx-cust__card{background:var(--ncx-white);border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-card);
          box-shadow:var(--ncx-shadow);padding:24px 26px}
        .ncx-cust__logo{display:flex;align-items:center;min-height:40px;padding-bottom:20px;margin-bottom:4px;
          border-bottom:1px solid var(--ncx-rule-soft)}
        .ncx-cust__logo img{width:auto;max-width:100%;object-fit:contain}
        .ncx-cust__rows{margin:0}
        .ncx-cust__row{display:grid;grid-template-columns:minmax(0,9rem) minmax(0,1fr);gap:16px;
          padding:13px 0;border-bottom:1px solid var(--ncx-rule-soft)}
        .ncx-cust__row:last-child{border-bottom:0;padding-bottom:0}
        .ncx-cust__row dt{font-size:12px;color:var(--ncx-muted)}
        .ncx-cust__row dd{margin:0;font-size:16px;color:var(--ncx-ink);font-weight:500}
        .ncx-cust .pills{display:flex;flex-wrap:wrap;gap:6px}
        .ncx-cust .tag{padding:3px 10px;border-radius:999px;background:var(--ncx-cloud);
          border:1px solid var(--ncx-rule-soft);font-size:12px;font-weight:500;color:var(--ncx-ink)}

        /* Results */
        .ncx-cust__results{background:var(--ncx-white);border-block:1px solid var(--ncx-rule);padding:var(--sec) 0}
        .ncx-cust__metrics{list-style:none;margin:0;padding:0;display:grid;
          grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:32px}
        /* One hairline per gutter. There are exactly as many columns here as
           there are results, so every item but the first starts one. */
        .ncx-cust__metrics > li + li{border-left:1px solid var(--ncx-rule-soft);padding-left:32px}
        /* The mono face, at its own size rather than as a shrunken headline.
           A value is often a short phrase and not a figure, and words set at
           the old 46px display weight read as a slogan. */
        .ncx-cust__value{font-family:var(--font-label),monospace;font-weight:600;
          font-size:28px;line-height:1.21;letter-spacing:-.018em;color:var(--ncx-ink)}
        .ncx-cust__metric{margin:12px 0 0;font-size:15px;color:var(--ncx-ink)}
        .ncx-cust__metric sup,.ncx-cust__sources sup{font-size:11px;color:var(--ncx-muted);margin-left:2px}
        .ncx-cust__meta{margin:6px 0 0;font-size:13px;color:var(--ncx-muted)}
        .ncx-cust__sources{margin:32px 0 0;padding-top:16px;border-top:1px solid var(--ncx-rule-soft);
          font-size:12px;color:var(--ncx-faint);display:flex;flex-wrap:wrap;gap:4px 18px}

        /* Story */
        .ncx-cust__story{padding:var(--sec-lg) 0}
        .ncx-cust__storygrid{display:grid;grid-template-columns:200px minmax(0,52ch);gap:64px;align-items:start}
        .ncx-cust__storygrid.is-single{grid-template-columns:minmax(0,52ch)}
        .ncx-cust__toc{position:sticky;top:calc(var(--ncx-nav-offset) + 40px)}
        .ncx-cust__toc p{margin:0 0 12px;font-size:12px;font-weight:500;line-height:1.33;letter-spacing:.033em;
          text-transform:uppercase;color:var(--ncx-muted)}
        .ncx-cust__toc ol{list-style:none;margin:0;padding:0;border-left:1px solid var(--ncx-rule)}
        .ncx-cust__toc a{display:block;padding:6px 0 6px 14px;margin-left:-1px;border-left:1px solid transparent;
          font-size:14px;line-height:1.4;color:var(--ncx-muted);text-decoration:none}
        .ncx-cust__toc a:hover{color:var(--ncx-ink);border-left-color:var(--ncx-hover-line)}
        /* The mark is 2px and sits over the rail, so the label does not move. */
        .ncx-cust__toc a.on{color:var(--ncx-crimson-ink);font-weight:600;
          border-left:2px solid var(--ncx-crimson);margin-left:-2px;padding-left:13px}
        .ncx-cust__toc a:focus-visible,
        .ncx-cust__toc-mobile a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}

        /* The same list as a box above the story, on screens with no room beside it. */
        .ncx-cust__toc-mobile{display:none;margin:0;padding:0 16px;background:var(--ncx-white);
          border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-card)}
        .ncx-cust__toc-mobile summary{padding:14px 0;font-size:14px;font-weight:600;color:var(--ncx-ink);cursor:pointer}
        .ncx-cust__toc-mobile summary:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}
        .ncx-cust__toc-mobile ol{list-style:none;margin:0 0 10px;padding:0}
        .ncx-cust__toc-mobile a{display:block;padding:7px 0;font-size:14px;line-height:1.4;
          color:var(--ncx-muted);text-decoration:none}
        .ncx-cust__toc-mobile a.on{color:var(--ncx-crimson-ink);font-weight:600}
        .ncx-cust__part{scroll-margin-top:calc(var(--ncx-nav-offset) + 40px)}
        .ncx-cust__part + .ncx-cust__part{margin-top:var(--sec)}
        .ncx-cust__part h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:24px;
          line-height:1.25;letter-spacing:-.013em;color:var(--ncx-ink);margin:0 0 16px}
        .ncx-cust__eyebrow{margin:0 0 8px;font-size:12px;font-weight:500;line-height:1.33;letter-spacing:.033em;
          text-transform:uppercase;color:var(--ncx-crimson-ink)}
        .ncx-cust__part .payload-richtext h3{font-family:var(--font-display),Arial,sans-serif}
        .ncx-cust__pull{margin:48px 0;padding:2px 0 2px 24px;border-left:2px solid var(--ncx-crimson)}
        .ncx-cust__pull blockquote{margin:0}
        .ncx-cust__pull p{margin:0;font-family:var(--font-display),Arial,sans-serif;font-weight:500;
          font-size:clamp(20px,2.1vw,24px);line-height:1.45;letter-spacing:-.01em;color:var(--ncx-ink)}
        .ncx-cust__pull figcaption{margin-top:14px;font-size:14px;color:var(--ncx-muted)}
        .ncx-cust__pull figcaption b{color:var(--ncx-ink);font-weight:600}

        /* What they use */
        .ncx-cust__uses{padding:0 0 24px}
        .ncx-cust__uses h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;
          font-size:clamp(26px,3vw,32px);line-height:1.19;letter-spacing:-.016em;
          color:var(--ncx-ink);margin:0 0 28px}
        .ncx-cust__uses h3{margin:0 0 14px;font-size:12px;font-weight:500;line-height:1.33;letter-spacing:.033em;
          text-transform:uppercase;color:var(--ncx-muted)}
        .ncx-cust__uses section + section{margin-top:32px}
        .ncx-cust__cards{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}
        .ncx-cust__small{display:flex;gap:12px;align-items:flex-start;background:var(--ncx-white);
          border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-card);padding:16px 18px;height:100%}
        .ncx-cust__mark{flex:0 0 34px;width:34px;height:34px;border-radius:8px;background:var(--ncx-cloud);
          display:flex;align-items:center;justify-content:center;overflow:hidden;color:var(--ncx-ink)}
        .ncx-cust__mark svg{width:18px;height:18px}
        .ncx-cust__mark img{max-width:26px;max-height:26px;width:auto;height:auto;object-fit:contain}
        .ncx-cust__initial{font-family:var(--font-display),Arial,sans-serif;font-size:15px;font-weight:500;color:var(--ncx-muted)}
        .ncx-cust__small b{display:block;font-family:var(--font-display),Arial,sans-serif;font-size:15px;font-weight:600;color:var(--ncx-ink)}
        .ncx-cust__small span.note{display:block;margin-top:4px;font-size:13px;line-height:1.5;color:var(--ncx-muted)}

        @media(max-width:960px){
          .ncx-cust__grid{grid-template-columns:minmax(0,1fr);gap:36px}
          .ncx-cust__metrics{grid-template-columns:repeat(var(--cols-tablet),minmax(0,1fr))}
          .ncx-cust__storygrid{grid-template-columns:minmax(0,52ch);gap:28px}
          .ncx-cust__toc{display:none}
          .ncx-cust__toc-mobile{display:block}
          /* Two columns, so the rule falls between a pair and never at a row start. */
          .ncx-cust__metrics > li + li{border-left:0;padding-left:0}
          .ncx-cust__metrics > li:nth-child(even){border-left:1px solid var(--ncx-rule-soft);padding-left:32px}
          .ncx-cust__story{padding:var(--sec) 0}
        }
        @media(max-width:600px){
          .ncx-cust__metrics{grid-template-columns:minmax(0,1fr);gap:24px}
          .ncx-cust__metrics > li:nth-child(even){border-left:0;padding-left:0}
          .ncx-cust__row{grid-template-columns:minmax(0,1fr);gap:4px}
          .ncx-cust__card{padding:20px}
        }
      `}</style>

      <header className="ncx-cust__hero" data-loop>
        <div className="inner ncx-container">
          <Breadcrumbs items={buildTrail({ customer: c })} />

          <div className={`ncx-cust__grid${hasCard ? '' : ' is-single'}`}>
            <div>
              {sectors.length ? (
                <ul className="sectors" aria-label="Sector">
                  {sectors.map((s) => (
                    <li key={s.id} className="sector">
                      {s.name}
                    </li>
                  ))}
                </ul>
              ) : null}
              <h1>{c.heroHeading}</h1>
              {c.heroSubheading ? <p className="sub">{c.heroSubheading}</p> : null}
              <div className="cta">
                <Link className="btn" href="/contact">
                  Book a demo
                </Link>
              </div>
            </div>

            {hasCard ? (
              <aside className="ncx-cust__card" aria-label={`About ${c.name}`}>
                {logo ? (
                  <div className="ncx-cust__logo">
                    <Image
                      src={logo.src}
                      alt={c.name}
                      width={logo.width || 400}
                      height={logo.height || 200}
                      style={{ height: logoHeight }}
                      sizes="320px"
                      unoptimized={logo.unoptimized}
                    />
                  </div>
                ) : null}
                {rows.length ? (
                  <dl className="ncx-cust__rows">
                    {rows.map((r) => (
                      <div className="ncx-cust__row" key={r.label}>
                        <dt>{r.label}</dt>
                        <dd>{r.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </aside>
            ) : null}
          </div>
        </div>
      </header>

      {results.length ? (
        <section
          className="ncx-cust__results"
          aria-label="Results"
          style={
            {
              '--cols': Math.min(results.length, 4),
              '--cols-tablet': Math.min(results.length, 2),
            } as React.CSSProperties
          }
        >
          <div className="ncx-container">
            <Reveal as="ul" stagger className="ncx-cust__metrics">
              {results.slice(0, 4).map((r, i) => {
                const n = sourceNumber(r)
                return (
                  <li key={r.id || i}>
                    <div className="ncx-cust__value">{r.value}</div>
                    <p className="ncx-cust__metric">
                      {r.metric}
                      {n ? <sup>{n}</sup> : null}
                    </p>
                    {r.baseline || r.period ? (
                      <p className="ncx-cust__meta">
                        {[r.baseline ? `Baseline ${r.baseline}` : null, r.period]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    ) : null}
                  </li>
                )
              })}
            </Reveal>
            {/* On the band itself, next to the superscripts it explains. */}
            {sources.length ? (
              <p className="ncx-cust__sources">
                {oneSource ? (
                  <span>Source: {sources[0]}</span>
                ) : (
                  sources.map((s, i) => (
                    <span key={s}>
                      <sup>{i + 1}</sup> {s}
                    </span>
                  ))
                )}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {flow.length ? (
        <section className="ncx-cust__story">
          <div
            className={`ncx-cust__storygrid ncx-container${parts.length > 1 ? '' : ' is-single'}`}
          >
            {parts.length > 1 ? <Toc items={parts.map(({ id, title }) => ({ id, title }))} /> : null}
            <div>
              {flow.map((item, i) =>
                item.kind === 'part' ? (
                  <section className="ncx-cust__part" id={item.part.id} key={item.part.id}>
                    {item.part.eyebrow && item.part.eyebrow !== item.part.title ? (
                      <Reveal as="p" from="left" className="ncx-cust__eyebrow">
                        {item.part.eyebrow}
                      </Reveal>
                    ) : null}
                    <SplitHeading as="h2">{item.part.title}</SplitHeading>
                    {hasText(item.part.body) ? (
                      <Reveal>
                        <RichText data={item.part.body as any} enableGutter={false} />
                      </Reveal>
                    ) : null}
                  </section>
                ) : (
                  <Reveal key={item.quote.id || `q${i}`}>
                    <figure className="ncx-cust__pull">
                      <blockquote>
                        <p>&ldquo;{item.quote.quote}&rdquo;</p>
                      </blockquote>
                      <figcaption>
                        <b>{item.quote.person}</b>
                        {item.quote.role ? `, ${item.quote.role}` : ''}
                      </figcaption>
                    </figure>
                  </Reveal>
                ),
              )}
            </div>
          </div>
        </section>
      ) : null}

      {products.length || integrations.length ? (
        <section className="ncx-cust__uses" aria-labelledby="what-they-use">
          <div className="ncx-container">
            <SplitHeading as="h2" id="what-they-use">
              What they use
            </SplitHeading>
            {products.length ? (
              <section aria-label="Products">
                <h3>Products</h3>
                <Reveal as="ul" stagger className="ncx-cust__cards">
                  {products.map((p) => (
                    <li key={p.id}>
                      <div className="ncx-cust__small">
                        <span className="ncx-cust__mark" aria-hidden="true">
                          <BlockIcon name={p.icon} fallback="layers" />
                        </span>
                        <span>
                          <b>{p.name}</b>
                          {p.shortDescription ? (
                            <span className="note">{p.shortDescription}</span>
                          ) : null}
                        </span>
                      </div>
                    </li>
                  ))}
                </Reveal>
              </section>
            ) : null}
            {integrations.length ? (
              <section aria-label="Integrations">
                <h3>Integrations</h3>
                <Reveal as="ul" stagger className="ncx-cust__cards">
                  {/* Not linked: there is no /integrations/[slug] route, and
                      integrations have no own page yet. */}
                  {integrations.map((it) => {
                    const mark = pickMedia(it.logo as MediaValue)
                    return (
                      <li key={it.id}>
                        <div className="ncx-cust__small">
                          <span className="ncx-cust__mark" aria-hidden="true">
                            {mark ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={mark.src} alt="" loading="lazy" />
                            ) : (
                              <span className="ncx-cust__initial">{it.name.charAt(0)}</span>
                            )}
                          </span>
                          <span>
                            <b>{it.name}</b>
                            {it.summary ? <span className="note">{it.summary}</span> : null}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </Reveal>
              </section>
            ) : null}
          </div>
        </section>
      ) : null}

      {others.length ? (
        <CaseStudyGridBlock
          blockType="caseStudyGrid"
          heading="More customers"
          populateBy="selection"
          selectedDocs={others}
          cardStyle="tilt"
        />
      ) : null}

      {/* The heading is set in two lines because the card opens around them. */}
      <ExpandingCardCtaBlock
        blockType="expandingCardCta"
        headingLine1="See how this would work"
        headingLine2="for your team"
        ctaLabel="Book a 20-minute demo"
        ctaUrl="/contact"
        startShape="square"
      />
    </article>
  )
}
