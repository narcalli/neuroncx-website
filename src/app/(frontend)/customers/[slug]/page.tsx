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
import { figureValue } from '@/utilities/figures'
import { pickMedia, type MediaValue } from '@/utilities/media'
import { Reveal } from '@/motion/Reveal'
import { SplitHeading } from '@/motion/SplitHeading'
import { Toc } from '@/components/Toc'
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

export default async function CustomerPage({ params }: Args) {
  const { slug } = await params
  const c = await loadCustomer(slug)
  if (!c) notFoundUnlessCmsDown()
  const others = await loadOthers(c)

  const sectors = populated<Sector>(c.sectors)
  const products = populated<Product>(c.products)
  const integrations = populated<Integration>(c.integrations)
  const photo = pickMedia(c.cardPhoto as MediaValue)

  // The figures under the hero, as typed in the CMS: the number (value) and
  // what it counts (label). A row with no number is left out, and with none
  // the strip is not drawn.
  const facts = (c.facts || [])
    .map((f) => ({ id: f.id, label: f.label?.trim() || '', value: figureValue(f.value) }))
    .filter((f) => f.label && f.value)

  // The story, as one article. It is shown once it has body text: a story
  // with only its headings typed in is not.
  const article = prepareStory(c.story, ['story', 'what-they-use'])
  const story = article.hasBody ? article.story : null

  // "What they use": on unless switched off in the CMS, and only with
  // something to list. Empty headings fall back to the defaults below.
  const uses = c.whatTheyUse
  const showUses = uses?.show !== false && Boolean(products.length || integrations.length)

  return (
    <article className="ncx-cust">
      <style>{`
        /* The page's two section steps, named here and used everywhere below,
           so the rhythm is one decision rather than six separate numbers. */
        /* One face for the whole page, story blocks included: headings and
           labels take the body face (Inter) instead of Poppins and Plex Mono. */
        .ncx-cust{--font-display:var(--font-body);--font-label:var(--font-body);
          font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body);
          --sec:clamp(56px,7vw,80px);--sec-lg:clamp(72px,9vw,112px)}
        /* Small capitals in the mono face: breadcrumb, eyebrows, labels, meta lines. */
        .ncx-cust .mono{font-family:var(--font-label),monospace;font-weight:400;
          font-size:13px;line-height:1.4;letter-spacing:.06em;text-transform:uppercase}

        /* Hero. The drifting background blob needs its own clipped wrapper
           (inset:-35% so the animation never shows a seam) — overflow used to
           sit on .ncx-cust__hero itself, which also clipped a blended photo
           pushed up past the section's own top edge. */
        /* overflow-x:clip (not hidden) trims a scaled or offset blended image at
           the screen edge so the page never scrolls sideways, while leaving
           vertical overflow open for an image moved up toward the eyebrow. */
        .ncx-cust__hero{position:relative;isolation:isolate;overflow-x:clip;
          background:var(--wash);padding:0 0 clamp(48px,6vw,64px)}
        .ncx-cust__hero .bg{position:absolute;inset:0;overflow:hidden;z-index:0;pointer-events:none}
        .ncx-cust__hero .bg::before{content:"";position:absolute;inset:-35%;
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
        @media(prefers-reduced-motion:reduce){.ncx-cust__hero .bg::before{animation:none}}
        .ncx-cust__hero .inner{position:relative;z-index:1;padding-block:calc(64px + clamp(44px,6vw,76px)) 0;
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
        /* The H1 alone takes Poppins, on the scale of the other heroes. .ncx-cust
           points --font-display at Inter, so the root value is captured on html
           (where next/font sets it) under its own name before that override. */
        html{--ncx-cust-h1-face:var(--font-display)}
        .ncx-cust h1{font-family:var(--ncx-cust-h1-face),Arial,sans-serif;font-weight:600;
          font-size:clamp(30px,2.65vw,46px);line-height:1.12;letter-spacing:-.022em;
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
        /* Blend: a transparent-background illustration sits on the hero's own
           wash instead of a cropped photo box. overflow:visible lets it be
           pushed up past its own slot (toward the eyebrow line); the content
           column sits above it (z-index) so moving it that far never covers
           the heading or the CTAs. */
        .ncx-cust__content{position:relative;z-index:2}
        .ncx-cust__photo.is-blended{background:transparent;border-radius:0;overflow:visible;position:relative;z-index:1}
        .ncx-cust__photo.is-blended img{object-fit:contain}
        /* The CMS scale and offsets apply side by side only. Stacked, the image
           already spans the screen, so any scale above 100% would push it past
           the edge and scroll the page sideways. */
        @media(min-width:961px){
          .ncx-cust__photo.is-blended img{transform:translate(var(--blend-x,0%),var(--blend-y,0%)) scale(var(--blend-s,1))}
        }

        /* Figures: in the look of the story's Results band (blocks/StoryResults),
           a coloured rule over each (crimson, teal, then grey), the number
           large and what it counts under it. Up to four to a row. */
        .ncx-cust__facts{list-style:none;margin:clamp(48px,6vw,64px) 0 0;padding:0;display:grid;
          grid-template-columns:repeat(var(--facts),minmax(0,1fr));gap:40px}
        .ncx-cust__facts li{margin:0;padding:24px 0 0;border-top:2px solid var(--ncx-rule-strong)}
        .ncx-cust__facts li:nth-child(1){border-top-color:var(--ncx-crimson)}
        .ncx-cust__facts li:nth-child(2){border-top-color:var(--ncx-teal)}
        .ncx-cust__fact-value{font-family:var(--font-display),Arial,sans-serif;font-weight:700;
          font-size:clamp(30px,3.4vw,44px);line-height:1.1;letter-spacing:-.02em;color:var(--ncx-ink);overflow-wrap:anywhere}
        .ncx-cust__fact-label{margin:14px 0 0;font-size:17px;line-height:1.45;color:var(--ncx-muted)}

        /* Story: the article beside its "On this page" list. The list column is
           a fixed width, so a Results band can widen by exactly that column and
           the gap (--story-shift) to reach the page container. */
        .ncx-cust__story{padding:var(--sec-lg) 0;scroll-margin-top:var(--ncx-nav-offset)}
        .ncx-cust__storygrid{--toc-w:210px;--story-gap:clamp(40px,4vw,64px);
          --story-shift:calc(var(--toc-w) + var(--story-gap));display:grid;
          grid-template-columns:var(--toc-w) minmax(0,1fr);gap:var(--story-gap);align-items:start}
        .ncx-cust__storygrid.is-single{--story-shift:0px;grid-template-columns:minmax(0,1fr)}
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
        /* H4 and H5: smaller headings inside a section, sized from the text
           around them, so they step down from H3 and stay above body text. */
        .ncx-cust__article h4,.ncx-cust__article h5{font-family:var(--font-display),Arial,sans-serif;
          font-weight:600;color:var(--ncx-ink);letter-spacing:-.005em}
        .ncx-cust__article h4{font-size:1.125em;line-height:1.4;margin:1.8em 0 .5em}
        .ncx-cust__article h5{font-size:1em;line-height:1.45;margin:1.6em 0 .4em}
        /* Tables: hairlines between rows, no vertical lines, figures lined up.
           Column titles (the header row) are mono capitals; row labels (a
           header column) are semibold ink. A wide table scrolls sideways
           inside the column, not the page. */
        .ncx-cust__article .lexical-table-container{margin:32px 0;overflow-x:auto;-webkit-overflow-scrolling:touch}
        .ncx-cust__article .lexical-table{width:100%;margin:0;border-collapse:collapse;font-size:15px;line-height:1.45;
          font-variant-numeric:tabular-nums}
        .ncx-cust__article .lexical-table-cell{padding:12px 20px 12px 0;border:0;border-bottom:1px solid var(--ncx-rule);
          text-align:left;vertical-align:top;font-family:var(--font-body),Arial,sans-serif;font-weight:400;color:var(--ncx-ink)}
        .ncx-cust__article .lexical-table-cell:last-child{padding-right:0}
        .ncx-cust__article .lexical-table-cell-header-1,
        .ncx-cust__article .lexical-table-cell-header-3{font-family:var(--font-label),monospace;font-size:12px;font-weight:500;
          letter-spacing:.06em;text-transform:uppercase;color:var(--ncx-muted);border-bottom-color:var(--ncx-rule-strong)}
        .ncx-cust__article .lexical-table-cell-header-2{font-weight:600}
        .ncx-cust__article .lexical-table-cell p{margin:0}
        .ncx-cust__toc{position:sticky;top:calc(var(--ncx-nav-offset) + 40px)}
        .ncx-cust__toc p{margin:0 0 12px;font-family:var(--font-label),monospace;font-size:12px;font-weight:400;
          line-height:1.4;letter-spacing:.06em;text-transform:uppercase;color:var(--ncx-muted)}
        .ncx-cust__toc ol{list-style:none;margin:0;padding:0;border-left:1px solid var(--ncx-rule)}
        .ncx-cust__toc a{display:block;padding:6px 0 6px 14px;margin-left:-1px;border-left:1px solid transparent;
          font-size:14px;line-height:1.4;color:var(--ncx-muted);text-decoration:none}
        .ncx-cust__toc a:hover{color:var(--ncx-ink);border-left-color:var(--ncx-hover-line)}
        /* The mark is 3px and sits over the rail, so the label does not move. */
        .ncx-cust__toc a.on{color:var(--ncx-crimson-ink);font-weight:600;
          border-left:3px solid var(--ncx-crimson);margin-left:-2px;padding-left:13px}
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

        /* What they use */
        .ncx-cust__uses{padding:0 0 24px}
        .ncx-cust__uses-eyebrow{margin:0 0 10px;font-size:12px;font-weight:500;line-height:1.33;letter-spacing:.06em;
          text-transform:uppercase;color:var(--ncx-crimson-ink)}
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
          .ncx-cust__facts{grid-template-columns:repeat(2,minmax(0,1fr))}
          .ncx-cust__storygrid{--story-shift:0px;grid-template-columns:minmax(0,1fr);gap:28px}
          .ncx-cust__toc{display:none}
          .ncx-cust__toc-mobile{display:block}
          .ncx-cust__story{padding:var(--sec) 0}
        }
        @media(max-width:600px){
          .ncx-cust__facts{grid-template-columns:minmax(0,1fr);gap:32px}
        }
      `}</style>

      <header className="ncx-cust__hero">
        <div className="bg" aria-hidden="true" />
        <div className="inner ncx-container">
          <Breadcrumbs items={buildTrail({ customer: c })} />

          <div className={`ncx-cust__grid${photo ? '' : ' is-single'}`}>
            <div className="ncx-cust__content">
              {sectors.length ? (
                <p className="ncx-cust__eyebrow-row">
                  {sectors.map((s) => (
                    <span key={s.id} className="ncx-cust__sector mono">
                      {s.name}
                    </span>
                  ))}
                </p>
              ) : null}
              <h1>{c.heroHeading}</h1>
              {c.heroSubheading ? <p className="sub">{c.heroSubheading}</p> : null}
              <div className="cta">
                <Link className="btn" href="/contact">
                  Book a demo
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                {story ? (
                  <a className="read" href="#story">
                    Read the story
                  </a>
                ) : null}
              </div>
            </div>

            {photo ? (
              <figure
                className={`ncx-cust__photo${c.heroBlend ? ' is-blended' : ''}`}
                style={
                  c.heroBlend
                    ? ({
                        '--blend-x': `${c.heroBlendOffsetX ?? 0}%`,
                        '--blend-y': `${c.heroBlendOffsetY ?? 0}%`,
                        '--blend-s': (c.heroBlendScale ?? 100) / 100,
                      } as React.CSSProperties)
                    : undefined
                }
              >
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

          {facts.length ? (
            <ul
              className="ncx-cust__facts"
              aria-label="Key figures"
              style={{ '--facts': Math.min(facts.length, 4) } as React.CSSProperties}
            >
              {facts.map((f, i) => (
                <li key={f.id || i}>
                  <div className="ncx-cust__fact-value">{f.value}</div>
                  <p className="ncx-cust__fact-label">{f.label}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </header>

      {story ? (
        <section className="ncx-cust__story" id="story">
          <div className={`ncx-cust__storygrid ncx-container${article.outline.length > 1 ? '' : ' is-single'}`}>
            {article.outline.length > 1 ? <Toc items={article.outline} /> : null}
            <div className="ncx-cust__flow">
              <RichText data={story} enableGutter={false} className="ncx-cust__article" />
            </div>
          </div>
        </section>
      ) : null}

      {showUses ? (
        <section className="ncx-cust__uses" aria-labelledby="what-they-use">
          <div className="ncx-container">
            {uses?.eyebrow?.trim() ? <p className="ncx-cust__uses-eyebrow">{uses.eyebrow.trim()}</p> : null}
            <SplitHeading as="h2" id="what-they-use">
              {uses?.heading?.trim() || 'What they use'}
            </SplitHeading>
            {products.length ? (
              <section aria-label="Products">
                <h3>{uses?.productsHeading?.trim() || 'Products'}</h3>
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
                <h3>{uses?.integrationsHeading?.trim() || 'Integrations'}</h3>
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
