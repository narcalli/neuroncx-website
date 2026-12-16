import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import { StoryCard, storyCardCss, type StoryCardItem } from '@/blocks/CustomerDirectory/StoryCard'

/**
 * A preview of the real StoryCard component in its documented states: full,
 * no photo (the placeholder art), no challenge/outcome pair (falls back to
 * the summary line), and no own page (no "Read story" link). Renders the
 * actual component, not a copy, so this can never drift from production.
 *
 * Development only. The file ends in .dev.tsx, and next.config.ts treats
 * .dev.tsx as a page only while developing, so a production build never
 * includes this route. The notFound() below is a second guard. Never indexed.
 */

export const metadata: Metadata = {
  title: 'Story card states (development)',
  robots: { index: false, follow: false },
}

const full: StoryCardItem = {
  id: 'full',
  tag: 'Healthcare',
  name: 'Women and child specialty hospital group',
  title: 'One patient record from first enquiry to pregnancy follow-up',
  challenge:
    'Enquiries came in by phone, messaging, web forms, advertisements, partner services and walk-ins, and care carried on for months after the first appointment, so each patient needed an owner and a next step.',
  outcome:
    'Each enquiry is recorded with its source and assigned to a person, bookings and payment links sit on the same record, and maternity patients are followed through milestones by a named coordinator.',
  href: '/customers/ovum',
  art: 'navyTeal',
}

const noPhoto: StoryCardItem[] = [
  {
    id: 'np1',
    tag: 'Retail',
    name: 'A regional pharmacy chain',
    title: 'Refill reminders that route to the nearest branch with stock',
    challenge: 'A refill request had no way to know which branch could fill it that day.',
    outcome: 'Requests now check live stock across branches before a courier is booked.',
    art: 'navy',
  },
  {
    id: 'np2',
    tag: 'Diagnostics',
    name: 'A multi-branch diagnostics group',
    title: 'One booking desk across every lab',
    challenge: 'Each lab took its own bookings, so a patient calling the wrong branch was turned away.',
    outcome: 'Any branch can now book a slot at any lab from the same screen.',
    art: 'crimson',
  },
  {
    id: 'np3',
    tag: 'Dental',
    name: 'A dental clinic network',
    title: 'Recall campaigns that fill the slow season',
    challenge: "Recall reminders went out on one fixed schedule, regardless of a chair's actual gaps.",
    outcome: 'Reminders now target the clinics and weeks with open chairs first.',
    art: 'wash',
  },
]

const noPair: StoryCardItem = {
  id: 'nopair',
  tag: 'Healthcare',
  name: 'A private hospital group',
  art: 'teal',
  fallback: 'Enquiry capture, agent allocation and appointment booking across four branches.',
}

const noOwnPage: StoryCardItem = {
  id: 'noown',
  tag: 'Eye care',
  name: 'A specialty eye care chain',
  title: "Follow-up calls that don't get lost between visits",
  challenge: 'Post-surgery follow-ups were tracked on a spreadsheet, and some were missed entirely.',
  outcome: 'Every follow-up is scheduled automatically from the procedure record.',
  art: 'ocean',
}

export default function StoryCardDemoPage() {
  if (process.env.NODE_ENV !== 'development') notFound()

  return (
    <main style={{ background: 'var(--ncx-paper)', minHeight: '100vh' }}>
      <style>{storyCardCss}</style>
      <style>{`
        .ncx-scd-wrap{max-width:1180px;margin-inline:auto;padding:48px 24px 72px}
        .ncx-scd-head{margin-bottom:40px;max-width:70ch}
        .ncx-scd-head p.eyebrow{font-family:var(--font-label,monospace);font-size:12px;letter-spacing:.08em;
          text-transform:uppercase;color:var(--ncx-crimson-ink);margin:0 0 10px}
        .ncx-scd-head h1{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:clamp(26px,3.4vw,36px);
          letter-spacing:-.02em;line-height:1.15;color:var(--ncx-ink);margin:0 0 12px}
        .ncx-scd-head p.lede{color:var(--ncx-muted);font-size:16px;line-height:1.65;margin:0}
        .ncx-scd-head code{font-family:var(--font-label,monospace);font-size:14px;background:var(--ncx-cloud);padding:1px 6px;border-radius:4px}
        .ncx-scd-section{margin-top:52px}
        .ncx-scd-section h2{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:19px;color:var(--ncx-ink);margin:0 0 6px}
        .ncx-scd-section p.note{font-size:13.5px;color:var(--ncx-muted);margin:0 0 16px;max-width:52ch}
        .ncx-scd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:22px}
        .ncx-scd-caption{margin-top:10px;font-size:12.5px;color:var(--ncx-muted);font-family:var(--font-label,monospace)}
      `}</style>

      <div className="ncx-scd-wrap">
        <div className="ncx-scd-head">
          <p className="eyebrow">Component reference, live</p>
          <h1>Story Card states</h1>
          <p className="lede">
            This renders the real <code>StoryCard</code> component and its exact CSS. One card below is the
            actual <code>ovum</code> customer record; the rest are labelled examples showing the three
            fallback states the as-built doc describes.
          </p>
        </div>

        <section className="ncx-scd-section">
          <h2>Full state</h2>
          <p className="note">Photo art, sector tag, title, the challenge/outcome pair, and a &quot;Read story&quot; link.</p>
          <div className="ncx-scd-grid">
            <StoryCard item={full} index={0} challengeWord="Challenge" outcomeWord="Outcome" />
          </div>
          <p className="ncx-scd-caption">
            Real record: customers/ovum. No cardPhoto is set yet, so this uses the navyTeal placeholder art.
          </p>
        </section>

        <section className="ncx-scd-section">
          <h2>No photo</h2>
          <p className="note">
            Without <code>cardPhoto</code>, the card draws a brand gradient with the customer&apos;s name on it.
          </p>
          <div className="ncx-scd-grid">
            {noPhoto.map((item, i) => (
              <StoryCard key={item.id} item={item} index={i} challengeWord="Challenge" outcomeWord="Outcome" />
            ))}
          </div>
          <p className="ncx-scd-caption">
            Illustrative examples. No customer named here has agreed to be identified.
          </p>
        </section>

        <section className="ncx-scd-section">
          <h2>No challenge/outcome pair</h2>
          <p className="note">
            Without both <code>cardChallenge</code> and <code>cardOutcome</code>, the card falls back to the
            summary line instead of an empty pair.
          </p>
          <div className="ncx-scd-grid" style={{ maxWidth: 640 }}>
            <StoryCard item={noPair} index={0} challengeWord="Challenge" outcomeWord="Outcome" />
          </div>
        </section>

        <section className="ncx-scd-section">
          <h2>No own page</h2>
          <p className="note">
            A customer with <code>hasOwnPage</code> off renders the same card with no &quot;Read story&quot;
            link. This is the state almost every current customer record is actually in.
          </p>
          <div className="ncx-scd-grid" style={{ maxWidth: 640 }}>
            <StoryCard item={noOwnPage} index={0} challengeWord="Challenge" outcomeWord="Outcome" />
          </div>
        </section>
      </div>
    </main>
  )
}
