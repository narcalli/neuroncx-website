import { siteUrlFor } from '@/utilities/siteDefaults'
import type { Metadata } from 'next'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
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
import { prepareStory } from '@/utilities/storyArticle'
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

type Part = { id: string; title: string; eyebrow?: string | null; body: unknown }
type Quote = NonNullable<Customer['quotes']>[number]

export default async function CustomerPage({ params }: Args) {
  const { slug } = await params
  const c = await loadCustomer(slug)
  if (!c) notFoundUnlessCmsDown()
  const others = await loadOthers(c)

  const sectors = populated<Sector>(c.sectors)
  const products = populated<Product>(c.products)
  const integrations = populated<Integration>(c.integrations)
  const photo = pickMedia(c.cardPhoto as MediaValue)
  // "Customer since" is a year, typed in the CMS.
  const since = typeof c.since === 'number' ? String(c.since) : null

  // The facts strip under the hero; a fact with no value is left out.
  const facts: { label: string; value: string }[] = [{ label: 'Customer', value: c.name }]
  if (c.city) facts.push({ label: 'City', value: c.city })
  if (typeof c.locations === 'number') {
    const n = new Intl.NumberFormat('en-IN').format(c.locations)
    facts.push({ label: 'Sites', value: c.locationsLabel ? `${n} ${c.locationsLabel}` : n })
  }
  if (since) facts.push({ label: 'Customer since', value: since })
  if (products.length) facts.push({ label: 'Products', value: products.map((p) => p.name).join(' · ') })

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
  // story itself and "What they use" already have their own ids.
  const parts: Part[] = []
  const used = new Set<string>(['story', 'what-they-use'])
  const addPart = (title: string, body: unknown, eyebrow?: string | null) => {
    let id = slugify(title)
    for (let n = 2; used.has(id); n++) id = `${slugify(title)}-${n}`
    used.add(id)
    parts.push({ id, title, body, eyebrow })
  }
  if (hasText(c.challenge)) addPart('The challenge', c.challenge, c.challengeEyebrow)
  if (hasText(c.approach)) addPart('What we set up', c.approach, c.approachEyebrow)
  for (const s of c.storySections || []) {
    if (!s || (!s.heading && !hasText(s.body))) continue
    const product = s.product && typeof s.product === 'object' ? (s.product as Product) : null
    // An empty eyebrow falls back to the section's product name, unless that
    // name is already standing in for a missing heading.
    addPart(s.heading || product?.name || 'More detail', s.body, s.eyebrow || (s.heading ? product?.name : null))
  }
  // "01 · Context": the number is the section's place in the story; the word is the editor's.
  const partNumber = new Map(parts.map((p, i) => [p.id, String(i + 1).padStart(2, '0')]))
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

  // The story as one article. It replaces the old story fields and the
  // results band only once it has body text; headings alone do not count.
  const article = prepareStory(c.story, ['story', 'what-they-use'])
  const useArticle = Boolean(article.hasBody && article.story)

  return (
    <article className="ncx-cust">
      <style>{`
        /* The page's two section steps, named here and used everywhere below,
           so the rhythm is one decision rather than six separate numbers. */
        .ncx-cust{font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body);
          --sec:clamp(56px,7vw,80px);--sec-lg:clamp(72px,9vw,112px)}
        /* Small capitals in the mono face: breadcrumb, eyebrows, labels, meta lines. */
        .ncx-cust .mono{font-family:var(--font-label),monospace;font-weight:400;
          font-size:13px;line-height:1.4;letter-spacing:.06em;text-transform:uppercase}

        /* Hero */
        .ncx-cust__hero{background:var(--ncx-paper);padding:0 0 40px}
        .ncx-cust__hero .inner{padding-block:calc(64px + clamp(44px,6vw,76px)) 0;
          --crumb-top:calc(28px - clamp(44px,6vw,76px))}
        .ncx-cust .ncx-crumbs{font-family:var(--font-label),monospace;font-weight:400;margin-bottom:32px}
        .ncx-cust .ncx-crumbs__current{font-weight:400}
        .ncx-cust__grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:56px;align-items:center}
        .ncx-cust__grid.is-single{grid-template-columns:minmax(0,1fr)}
        /* With no photo beside it the heading has the whole row, which is far
           too long a line to read. Hold it to the measure it has with one. */
        .ncx-cust__grid.is-single h1{max-width:min(100%,20ch)}
        .ncx-cust__eyebrow-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 24px}
        .ncx-cust__sector{color:var(--ncx-teal-ink);background:var(--ncx-teal-tint);padding:5px 10px;border-radius:2px}
        .ncx-cust__who{color:var(--ncx-muted)}
        .ncx-cust h1{font-family:var(--font-display),Arial,sans-serif;font-weight:700;
          font-size:clamp(36px,5vw,64px);line-height:1.1;letter-spacing:-.025em;
          margin:0;max-width:var(--ncx-heading-max);text-wrap:balance;color:var(--ncx-ink)}
        .ncx-cust .sub{margin:28px 0 0;max-width:52ch;font-size:clamp(17px,1.5vw,20px);line-height:1.6;color:var(--ncx-muted)}
        .ncx-cust .cta{margin-top:40px;display:flex;align-items:center;gap:12px 32px;flex-wrap:wrap}
        .ncx-cust .btn{display:inline-flex;align-items:center;gap:10px;font-family:var(--font-display),Arial,sans-serif;
          font-size:16px;font-weight:600;padding:18px 28px;border-radius:6px;text-decoration:none;
          background:var(--ncx-crimson);color:var(--ncx-on-navy);transition:background .18s ease}
        .ncx-cust .btn:hover{background:var(--ncx-crimson-hover)}
        .ncx-cust .btn svg{transition:transform .18s ease}
        .ncx-cust .btn:hover svg{transform:translateX(3px)}
        .ncx-cust .read{font-family:var(--font-display),Arial,sans-serif;font-size:16px;font-weight:600;
          color:var(--ncx-ink);text-decoration:none}
        .ncx-cust .read:hover{text-decoration:underline;text-underline-offset:4px}
        .ncx-cust .btn:focus-visible,.ncx-cust a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}
        .ncx-cust__photo{margin:0;aspect-ratio:3/2;border-radius:var(--ncx-r-card);overflow:hidden;background:var(--ncx-rule-soft)}
        .ncx-cust__photo img{width:100%;height:100%;object-fit:cover;display:block}

        /* Facts strip */
        .ncx-cust__facts{margin:40px 0 0;padding-top:32px;border-top:1px solid var(--ncx-rule);display:grid;
          grid-template-columns:repeat(var(--facts),minmax(0,1fr));gap:24px 32px}
        .ncx-cust__facts dt{color:var(--ncx-muted)}
        .ncx-cust__facts dd{margin:10px 0 0;font-size:clamp(16px,1.3vw,19px);line-height:1.35;font-weight:600;color:var(--ncx-ink)}

        /* Results */
        .ncx-cust__results{background:var(--wash);padding:var(--sec-lg) 0}
        .ncx-cust__metrics{list-style:none;margin:0;padding:0;display:grid;
          grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:40px}
        /* The rule over each result: crimson, then teal, then grey. */
        .ncx-cust__metrics > li{border-top:2px solid var(--ncx-rule-strong);padding-top:28px}
        .ncx-cust__metrics > li:nth-child(1){border-top-color:var(--ncx-crimson)}
        .ncx-cust__metrics > li:nth-child(2){border-top-color:var(--ncx-teal)}
        .ncx-cust__value{font-family:var(--font-display),Arial,sans-serif;font-weight:700;
          font-size:clamp(36px,4vw,52px);line-height:1.08;letter-spacing:-.025em;color:var(--ncx-ink)}
        .ncx-cust__metric{margin:20px 0 0;font-size:18px;line-height:1.5;color:var(--ncx-ink)}
        .ncx-cust__metric sup,.ncx-cust__sources sup{font-size:12px;color:var(--ncx-crimson-ink);margin-left:2px}
        /* Mono, but in sentence case: these are phrases, not labels. */
        .ncx-cust .ncx-cust__meta{margin:14px 0 0;color:var(--ncx-muted);text-transform:none;letter-spacing:.04em}
        .ncx-cust .ncx-cust__sources{margin:48px 0 0;color:var(--ncx-muted);text-transform:none;letter-spacing:.04em;
          display:flex;flex-wrap:wrap;gap:4px 18px}

        /* Story */
        .ncx-cust__story{padding:var(--sec-lg) 0;scroll-margin-top:var(--ncx-nav-offset)}
        .ncx-cust__storygrid{display:grid;grid-template-columns:minmax(200px,330px) minmax(0,1fr);gap:clamp(40px,4vw,60px);align-items:start}
        .ncx-cust__storygrid.is-single{grid-template-columns:minmax(0,1fr)}
        .ncx-cust__flow{max-width:760px}

        /* The story as one article. The contents column is a fixed width here,
           so a Results band can widen by exactly that column and the gap
           (--story-shift) to reach the page container. */
        .ncx-cust__storygrid--article{--toc-w:330px;--story-gap:clamp(40px,4vw,60px);
          --story-shift:calc(var(--toc-w) + var(--story-gap));
          grid-template-columns:var(--toc-w) minmax(0,1fr);gap:var(--story-gap)}
        .ncx-cust__storygrid--article.is-single{--story-shift:0px;grid-template-columns:minmax(0,1fr)}
        .ncx-cust__flow--article{max-width:none}
        .ncx-cust__article > *{max-width:760px}
        .ncx-cust__article > :first-child{margin-top:0}
        .ncx-cust__article > .ncx-story-results{max-width:none;width:calc(100% + var(--story-shift));
          margin-left:calc(-1 * var(--story-shift))}
        .ncx-cust__article [id]{scroll-margin-top:calc(var(--ncx-nav-offset) + 40px)}
        .ncx-cust__article h2{font-family:var(--font-display),Arial,sans-serif;font-weight:700;
          font-size:clamp(30px,3.4vw,44px);line-height:1.15;letter-spacing:-.02em;color:var(--ncx-ink);margin:var(--sec) 0 24px}
        .ncx-cust__article > .ncx-story-section{margin-top:var(--sec)}
        .ncx-cust__article > .ncx-story-section:first-child{margin-top:0}
        .ncx-cust__article h3{font-family:var(--font-display),Arial,sans-serif;color:var(--ncx-ink)}
        .ncx-cust__toc{position:sticky;top:calc(var(--ncx-nav-offset) + 40px)}
        .ncx-cust__toc p{margin:0 0 20px;font-family:var(--font-label),monospace;font-size:13px;font-weight:400;
          line-height:1.4;letter-spacing:.06em;text-transform:uppercase;color:var(--ncx-muted)}
        .ncx-cust__toc ol{list-style:none;margin:0;padding:0;border-left:1px solid var(--ncx-rule)}
        .ncx-cust__toc a{display:block;padding:8px 0 8px 20px;margin-left:-1px;border-left:1px solid transparent;
          font-size:16px;line-height:1.4;color:var(--ncx-muted);text-decoration:none}
        .ncx-cust__toc a:hover{color:var(--ncx-ink);border-left-color:var(--ncx-hover-line)}
        /* The mark is 3px and sits over the rail, so the label does not move. */
        .ncx-cust__toc a.on{color:var(--ncx-crimson-ink);font-weight:600;
          border-left:3px solid var(--ncx-crimson);margin-left:-2px;padding-left:19px}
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
        .ncx-cust__part h2{font-family:var(--font-display),Arial,sans-serif;font-weight:700;
          font-size:clamp(30px,3.4vw,44px);line-height:1.15;letter-spacing:-.02em;color:var(--ncx-ink);margin:0 0 24px}
        .ncx-cust__eyebrow{margin:0 0 18px;color:var(--ncx-crimson-ink)}
        .ncx-cust__part .payload-richtext{max-width:65ch}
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
          .ncx-cust__facts{grid-template-columns:repeat(3,minmax(0,1fr))}
          .ncx-cust__metrics{grid-template-columns:repeat(var(--cols-tablet),minmax(0,1fr))}
          .ncx-cust__storygrid{grid-template-columns:minmax(0,1fr);gap:28px}
          .ncx-cust__storygrid--article{--story-shift:0px}
          .ncx-cust__toc{display:none}
          .ncx-cust__toc-mobile{display:block}
          .ncx-cust__story{padding:var(--sec) 0}
        }
        @media(max-width:600px){
          .ncx-cust__facts{grid-template-columns:repeat(2,minmax(0,1fr))}
          .ncx-cust__metrics{grid-template-columns:minmax(0,1fr);gap:32px}
        }
      `}</style>

      <header className="ncx-cust__hero">
        <div className="inner ncx-container">
          <Breadcrumbs items={buildTrail({ customer: c })} />

          <div className={`ncx-cust__grid${photo ? '' : ' is-single'}`}>
            <div>
              <p className="ncx-cust__eyebrow-row">
                {sectors.map((s) => (
                  <span key={s.id} className="ncx-cust__sector mono">
                    {s.name}
                  </span>
                ))}
                <span className="ncx-cust__who mono">{c.name}</span>
              </p>
              <h1>{c.heroHeading}</h1>
              {c.heroSubheading ? <p className="sub">{c.heroSubheading}</p> : null}
              <div className="cta">
                <Link className="btn" href="/contact">
                  Book a demo
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                {useArticle || flow.length ? (
                  <a className="read" href="#story">
                    Read the story
                  </a>
                ) : null}
              </div>
            </div>

            {photo ? (
              <figure className="ncx-cust__photo">
                <Image
                  src={photo.src}
                  alt={c.cardPhotoAlt || ''}
                  width={photo.width || 1200}
                  height={photo.height || 800}
                  sizes="(max-width: 960px) 100vw, 45vw"
                  priority
                  unoptimized={photo.unoptimized}
                />
              </figure>
            ) : null}
          </div>

          <dl
            className="ncx-cust__facts"
            style={{ '--facts': facts.length } as React.CSSProperties}
          >
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="mono">{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {!useArticle && results.length ? (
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
                      <p className="ncx-cust__meta mono">
                        {[r.baseline ? `Baseline: ${r.baseline}` : null, r.period]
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
              <p className="ncx-cust__sources mono">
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

      {useArticle && article.story ? (
        <section className="ncx-cust__story" id="story">
          <div
            className={`ncx-cust__storygrid ncx-cust__storygrid--article ncx-container${article.outline.length > 1 ? '' : ' is-single'}`}
          >
            {article.outline.length > 1 ? <Toc items={article.outline} /> : null}
            <div className="ncx-cust__flow ncx-cust__flow--article">
              <RichText data={article.story} enableGutter={false} className="ncx-cust__article" />
            </div>
          </div>
        </section>
      ) : flow.length ? (
        <section className="ncx-cust__story" id="story">
          <div
            className={`ncx-cust__storygrid ncx-container${parts.length > 1 ? '' : ' is-single'}`}
          >
            {parts.length > 1 ? <Toc items={parts.map(({ id, title }) => ({ id, title }))} /> : null}
            <div className="ncx-cust__flow">
              {flow.map((item, i) =>
                item.kind === 'part' ? (
                  <section className="ncx-cust__part" id={item.part.id} key={item.part.id}>
                    <Reveal as="p" from="left" className="ncx-cust__eyebrow mono">
                      {partNumber.get(item.part.id)}
                      {item.part.eyebrow ? ` · ${item.part.eyebrow}` : null}
                    </Reveal>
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
