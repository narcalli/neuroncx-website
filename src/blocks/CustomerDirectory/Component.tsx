import React from 'react'

import { getMany, CMS_TAG } from '@/utilities/cms'
import { byOrderThenName, customerHref, publicCustomerQuery, publicCustomers, sectorIds } from '@/utilities/customers'
import type { Customer, CustomerDirectoryBlock as CustomerDirectoryProps, Sector } from '@/payload-types'

import type { DirectoryRow } from './DirectoryList'
import { DirectoryList } from '@/components/lazyClient'
import { caseArtVars } from '@/blocks/CaseStudyGrid/CaseCard'
import { storyCardCss } from './StoryCard'
import { featuredCardCss } from './FeaturedCard'
import { figureValue } from '@/utilities/figures'
import { directoryListCss } from './styles'
import { pickMedia, type MediaValue } from '@/utilities/media'
import { SplitHeading } from '@/motion/SplitHeading'
import { Reveal } from '@/motion/Reveal'

const MAX_ROWS = 100
/** The cap on a hand-picked row, matching maxRows on the field. */
const MAX_PICKED = 6

export const CustomerDirectoryBlock: React.FC<CustomerDirectoryProps> = async ({
  eyebrow,
  heading,
  intro,
  populateBy,
  sectors,
  selectedDocs,
  challengeLabel,
  outcomeLabel,
  showFilters,
  layout,
  emptyStateText,
}) => {
  const picked = populateBy === 'selection'

  // Hand-picked customers are read back by id rather than taken from the
  // page's own relationship payload. That way their sectors are populated
  // whatever depth the page was fetched at, and the CMS strips the ones who
  // are not named, exactly as it does for the whole collection.
  const pickedIds = picked
    ? (selectedDocs || [])
        .map((d) => (typeof d === 'object' && d ? d.id : d))
        .filter((id): id is string => Boolean(id))
        .slice(0, MAX_PICKED)
    : []

  const query: Record<string, string | number | boolean | undefined> = {
    ...publicCustomerQuery,
    depth: 1,
  }
  if (picked) {
    query['where[id][in]'] = pickedIds.join(',')
    query.limit = MAX_PICKED
  } else {
    query.sort = 'order'
    query.limit = MAX_ROWS
    const ids = sectorIds(sectors)
    if (ids.length) query['where[sectors][in]'] = ids.join(',')
  }

  const docs =
    picked && !pickedIds.length
      ? []
      : await getMany<Customer>('customers', query, { tags: [CMS_TAG, 'customers'] })

  const found = publicCustomers(docs)
  // Hand-picked keeps the order they were added in; the whole collection
  // keeps the order set on each customer.
  const ordered = picked
    ? pickedIds.map((id) => found.find((c) => c.id === id)).filter((c): c is Customer => Boolean(c))
    : found.sort(byOrderThenName)

  // name is already anonymised by the CMS for customers with Show real name off.
  const rows: DirectoryRow[] = ordered.map((c) => ({
    id: c.id,
    href: customerHref(c),
    name: c.name,
    summary: c.summary,
    sectors: ((c.sectors || []) as (string | Sector)[])
      .filter((s): s is Sector => typeof s === 'object' && s !== null)
      .map((s) => ({ id: s.id, name: s.name })),
    // The story card's own photo, which unlike the logo is kept for a
    // customer who is not named.
    photo: pickMedia(c.cardPhoto as MediaValue, 'wide'),
    photoAlt: c.cardPhotoAlt,
    cardTitle: c.cardTitle,
    cardChallenge: c.cardChallenge,
    cardOutcome: c.cardOutcome,
    cardColour: c.cardColour,
    // For the featured card. The CMS drops the hero heading and the figures
    // for a customer who is not named, so theirs falls back to the outcome.
    featured: c.featured,
    heroHeading: c.heroHeading,
    figures: (c.facts || [])
      .map((f) => ({ value: figureValue(f.value), label: f.label?.trim() || '' }))
      .filter((f) => f.value && f.label),
  }))

  return (
    <section className="ncx-dir">
      <style>{`
        .ncx-dir{${caseArtVars}padding:88px 0;background:var(--ncx-cloud);
          font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
        .ncx-dir__wrap{display:flex;flex-direction:column;gap:32px}
        .ncx-dir__eyebrow{font-weight:600;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--ncx-crimson-ink);margin:0 0 10px}
        .ncx-dir__heading{font-family:var(--font-display),Arial,sans-serif;font-weight:700;font-size:clamp(1.5rem,3vw,2rem);color:var(--ncx-ink);margin:0}
        .ncx-dir__intro{font-size:15px;line-height:1.6;color:var(--ncx-muted);margin:10px 0 0}
${directoryListCss}
${storyCardCss}
${featuredCardCss}`}</style>
      <div className="ncx-dir__wrap ncx-container">
        {eyebrow || heading || intro ? (
          <header>
            {eyebrow ? <Reveal as="p" from="left" className="ncx-dir__eyebrow">{eyebrow}</Reveal> : null}
            {heading ? <SplitHeading as="h2" className="ncx-dir__heading">{heading}</SplitHeading> : null}
            {intro ? <Reveal as="p" className="ncx-dir__intro">{intro}</Reveal> : null}
          </header>
        ) : null}
        <DirectoryList
          rows={rows}
          showFilters={showFilters !== false}
          layout={layout === 'grid' || layout === 'featured' ? layout : 'list'}
          emptyStateText={emptyStateText || 'More stories coming soon.'}
          challengeWord={challengeLabel || 'Challenge'}
          outcomeWord={outcomeLabel || 'Outcome'}
        />
      </div>
    </section>
  )
}
