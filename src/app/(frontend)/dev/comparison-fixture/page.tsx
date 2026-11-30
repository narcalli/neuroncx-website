import { notFound } from 'next/navigation'
import React from 'react'

import { ComparisonTableBlock } from '@/blocks/ComparisonTable/Component'
import { BlockMotion } from '@/motion/BlockMotion'
import type { Media } from '@/payload-types'
import { getPayloadURL } from '@/utilities/getURL'

/**
 * A fixed comparison table, for the end to end tests only.
 *
 * The gallery is the one piece of this block that a unit test cannot see:
 * opening it, walking it with the keyboard, and what the browser does or
 * does not fetch are all real browser behaviour. Those tests need a page
 * that reliably holds screens, and no real page does yet.
 *
 * It is not a page of the site: outside `next dev` it does not exist, so a
 * production build serves 404 here and nothing links to it. Its screens are
 * the ones scripts/seed-comparison-images-fixture.ts puts in the media
 * library, read back by filename over the public media API, so this file
 * holds no image data of its own and the test and the CMS cannot drift.
 */

export const dynamic = 'force-dynamic'

const PREFIX = 'cmp-fixture-'

/** The seeded screens, by the key in their filename. */
const loadScreens = async (): Promise<Record<string, Media>> => {
  const base = getPayloadURL()
  if (!base) return {}
  const url = new URL('/api/media', base)
  url.searchParams.set('where[filename][like]', PREFIX)
  url.searchParams.set('limit', '50')
  url.searchParams.set('depth', '0')
  const res = await fetch(url.toString(), { cache: 'no-store' })
  if (!res.ok) return {}
  const { docs } = (await res.json()) as { docs: Media[] }
  const out: Record<string, Media> = {}
  for (const doc of docs) {
    const key = /cmp-fixture-([a-z0-9]+)/.exec(doc.filename || '')?.[1]
    // Re-seeding can leave -2, -3 copies; the first of each key is enough.
    if (key && !out[key]) out[key] = doc
  }
  return out
}

/** Exactly 120 characters, the field's limit, to size the caption box at its worst. */
const LONG_CAPTION =
  'A caption at the full hundred and twenty characters, long enough that it wraps onto a second line in the gallery, below.'

export default async function ComparisonFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ motion?: string }>
}) {
  if (process.env.NODE_ENV !== 'development') notFound()

  const screens = await loadScreens()
  const need = ['row', 'one', 'two', 'three', 'mid', 'nocap', 'band']
  const missing = need.filter((k) => !screens[k])
  if (missing.length) {
    return (
      <main style={{ padding: 40 }}>
        <h1>Fixture not seeded</h1>
        <p data-fixture-error="missing-media">
          Missing screens: {missing.join(', ')}. Run scripts/seed-comparison-images-fixture.ts in neuroncx-cms.
        </p>
      </main>
    )
  }

  const img = (key: string, caption?: string) => ({ media: screens[key], ...(caption ? { caption } : {}) })

  const withScreens = {
    blockType: 'comparisonTable' as const,
    eyebrow: 'How it compares',
    heading: 'NeuronCx and the systems you might use instead',
    intro: 'What each kind of system typically covers.',
    rowHeading: 'Capability',
    columns: [
      { id: 'c1', label: 'NeuronCx', highlight: true },
      { id: 'c2', label: 'A classic CRM', highlight: false },
      { id: 'c3', label: 'A chatbot tool', highlight: false },
    ],
    rows: [
      {
        id: 'r1',
        label: 'Enquiry and lead management',
        labelImages: [img('row', 'Lead queue, routed by skill and presence.')],
        cells: [
          {
            id: 'r1c1',
            text: 'The walk-in lead form checks past transactions and merges duplicates.',
            images: [
              img('one', 'Walk-in lead form, checked against past visits.'),
              img('two', 'Two possible matches held side by side.'),
              img('three', 'The merged record.'),
            ],
          },
          { id: 'r1c2', text: 'Lists and imports. Duplicates found later.', images: [img('mid', 'An imported list.')] },
          { id: 'r1c3', text: 'Not its job. Every contact becomes a ticket.' },
        ],
      },
      {
        id: 'r2',
        label: 'Bookings, carts and orders',
        // No caption here, and this file has no alt either.
        cells: [
          { id: 'r2c1', text: 'Many carts on one transaction.', images: [img('nocap')] },
          { id: 'r2c2', text: 'One booking record.' },
          { id: 'r2c3', text: 'A ticket with a note.' },
        ],
      },
      {
        id: 'r3',
        label: 'Reports and analytics',
        cells: [
          { id: 'r3c1', text: 'One filter serves reports, segments and campaigns.', images: [img('band', LONG_CAPTION)] },
          { id: 'r3c2', text: 'Reports per system, joined by hand.' },
          { id: 'r3c3', text: 'Ticket reports.' },
        ],
      },
    ],
    footnote: 'Typical setups, not named products.',
  }

  const plain = {
    blockType: 'comparisonTable' as const,
    heading: 'A table with no screens',
    columns: [
      { id: 'p1', label: 'NeuronCx', highlight: true },
      { id: 'p2', label: 'A classic CRM', highlight: false },
      { id: 'p3', label: 'A chatbot tool', highlight: false },
    ],
    rows: [
      { id: 'pr1', label: 'Customer record', cells: [{ text: 'One record' }, { text: 'Contacts' }, { text: 'Chat only' }] },
      { id: 'pr2', label: 'Follow-up', cells: [{ text: 'Agents' }, { text: 'Tasks' }, { text: 'None' }] },
    ],
  }

  // ?motion=off drives the reduced and off paths, the same switch the CMS
  // sets on a block.
  const { motion } = await searchParams

  type Props = React.ComponentProps<typeof ComparisonTableBlock>
  return (
    <main data-fixture="comparison-images">
      <BlockMotion motion={motion}>
        <div data-fixture-table="with-screens">
          <ComparisonTableBlock {...(withScreens as unknown as Props)} />
        </div>
      </BlockMotion>
      <div data-fixture-table="no-screens">
        <ComparisonTableBlock {...(plain as unknown as Props)} />
      </div>
    </main>
  )
}
