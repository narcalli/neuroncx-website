import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { MotionPage } from '@/motion/MotionProvider'
import { getPayloadURL } from '@/utilities/getURL'

/**
 * A preview of the eight company page blocks with the approved company page
 * copy, for developers checking layout and motion. The photos are read from
 * the CMS by filename, so the preview shows the blocks as they stand; with
 * no CMS reachable it still draws, with the photo areas empty.
 *
 * Add ?motion=on, reduced or off to draw it at that motion level.
 *
 * Development only. The file ends in .dev.tsx, and next.config.ts treats
 * .dev.tsx as a page only while developing, so a production build never
 * includes this route. The notFound() below is a second guard. Never indexed.
 */

export const metadata: Metadata = {
  title: 'Company blocks (development)',
  robots: { index: false, follow: false },
}

const layout = [
  {
    id: 'b1',
    blockType: 'companyRecordHero',
    eyebrow: 'About NeuronCx',
    heading: 'An agentic CRM harness,',
    headingAccent: 'built around one customer record.',
    lede: 'NeuronCx brings CRM, omnichannel customer engagement and marketing automation onto a single record, so every channel, agent and campaign works from the same facts instead of its own silo.',
    buttons: [
      { id: 'c1', label: 'Explore the platform', url: '#build', style: 'primary' },
      { id: 'c2', label: 'How it works', url: '#approach', style: 'secondary' },
    ],
    imageAlt: 'Team reviewing customer data together',
    badge: { title: 'Record synced', line: 'Same data, every channel' },
    facts: [
      { id: 'f1', label: 'Entity', value: 'Neuron Cognitive OPC Pvt Ltd' },
      { id: 'f2', label: 'Founded', value: '2018' },
      { id: 'f3', label: 'Headquarters', value: 'India' },
      { id: 'f4', label: 'Category', value: 'AI-native CRM & CX platform' },
    ],
  },
  {
    id: 'b2',
    blockType: 'companyStatementPanel',
    eyebrow: 'What we are',
    heading: 'CRM, customer experience and marketing automation, run from the same record.',
    lede: 'Most platforms make you stitch a CRM, a chat tool and a campaign engine together after the fact. NeuronCx starts from one customer record and builds outward: the same data a service agent sees on a call is what a WhatsApp bot answers from and what a campaign targets on next.',
    imageAlt: 'Team working from a shared customer record',
    imageSide: 'right',
  },
  {
    id: 'b3',
    blockType: 'companyPillarCards',
    eyebrow: 'What we build',
    heading: 'One platform, four ways of acting on your customer data',
    lede: 'Each pillar reads and writes to the same record, so a conversation started on one channel continues correctly on the next.',
    showNumbers: true,
    cards: [
      { id: 'p1', title: 'CRM', text: 'A customer record built for B2C operations, holding multiple concurrent prospects and transactions per customer.', imageAlt: 'Customer data dashboard' },
      { id: 'p2', title: 'Omnichannel CX', text: 'WhatsApp, voice and web chat handled by the same conversational layer, each writing back to the one record.', imageAlt: 'Support agent on a call' },
      { id: 'p3', title: 'Marketing automation', text: 'Segments, consent and campaign timing driven from live customer data, not a separate export that goes stale.', imageAlt: 'Marketing analytics on screen' },
      { id: 'p4', title: 'Call quality & agent skills', text: 'Every call assessed against your own quality rubric, surfacing coaching points instead of a manually sampled few.', imageAlt: 'Team reviewing call quality scores' },
    ],
  },
  {
    id: 'b4',
    blockType: 'companyApproachRows',
    eyebrow: 'How we work',
    heading: 'Three decisions that shape every deployment',
    rows: [
      { id: 'r1', index: '01 Grounded', title: 'Grounded in your operating model', text: 'We map your services, locations and rules into a structured model specific to your business, so agents act with real authority instead of a generic script.', imageAlt: 'Structured data and architecture on screen' },
      { id: 'r2', index: '02 Unified', title: 'One record, every channel', text: "A customer's history, consent and open transactions follow them across WhatsApp, voice, web chat and your own team's screens, with no channel holding its own separate truth.", imageAlt: 'Customer messaging on a phone' },
      { id: 'r3', index: '03 Beyond SaaS', title: 'Start on SaaS, extend into your own cloud', text: 'Go live quickly on our platform, then move custom workflows and your data layer into your own private cloud as your requirements grow, under your own security and data rules.', imageAlt: 'Private cloud server infrastructure' },
    ],
  },
  {
    id: 'b5',
    blockType: 'companyIndustryBanner',
    eyebrow: 'Who we work with',
    heading: 'Built for B2C operations with high enquiry volume',
    imageAlt: 'Front desk team assisting customers',
    chips: [
      { id: 'i1', label: 'Diagnostics & healthcare' },
      { id: 'i2', label: 'Higher education' },
      { id: 'i3', label: 'Hospitality' },
      { id: 'i4', label: 'Wellness & specialty clinics' },
      { id: 'i5', label: 'Multi-location B2C services' },
    ],
  },
  {
    id: 'b6',
    blockType: 'companyCaseCards',
    eyebrow: 'Case studies',
    heading: 'Deployments across diagnostics, education and hospitality',
    challengeLabel: 'Challenge',
    outcomeLabel: 'Outcome',
    disclosure: 'Client names withheld pending publication clearance; outcomes described reflect deployed capability.',
    footerLink: { label: 'View all case studies', url: '/case-studies' },
    cards: [
      { id: 'k1', tag: 'Diagnostics', title: 'A multi-centre diagnostic chain', challenge: 'Appointment enquiries arriving across WhatsApp, phone and walk-in, each handled separately.', outcome: 'One record per patient across every channel, with call quality scored on every call. Full metrics pending client clearance for publication.', imageAlt: 'Diagnostic chain front desk', link: { label: 'Read the case study', url: '/case-studies/diagnostic-chain' } },
      { id: 'k2', tag: 'Higher education', title: "A private university's admissions office", challenge: 'Admissions enquiries spread across a call centre, email and a campus visit desk.', outcome: 'A single applicant record from first enquiry to enrolment, with campaign follow-up driven by live status. Full metrics pending client clearance for publication.', imageAlt: 'University campus admissions', link: { label: 'Read the case study', url: '/case-studies/university-admissions' } },
      { id: 'k3', tag: 'Hospitality', title: 'A multi-property hospitality group', challenge: 'Booking enquiries and guest requests split across properties with no shared guest history.', outcome: 'A shared guest record across properties, with concierge requests routed and tracked centrally. Full metrics pending client clearance for publication.', imageAlt: 'Hotel front desk hospitality', link: { label: 'Read the case study', url: '/case-studies/hospitality-group' } },
    ],
  },
  {
    id: 'b7',
    blockType: 'companyFounderCard',
    eyebrow: 'Leadership',
    heading: 'Founder-led, and close to every deployment',
    photoAlt: 'James Prince, founder of NeuronCx',
    badge: 'Founder',
    name: 'James Prince',
    role: 'Founder, NeuronCx',
    quickFacts: [
      { id: 'q1', label: 'Founded 2018' },
      { id: 'q2', label: 'Bengaluru, India' },
      { id: 'q3', label: 'Founder-led' },
    ],
    bio: 'James founded NeuronCx in 2018 to bring CRM, customer engagement and marketing automation onto a single customer record for B2C operations. He stays directly involved in deployment design across the client roster.',
    quote: {
      text: 'Most platforms stitch three tools together after the sale. We started from one customer record and built outward, so every channel finally agrees on the same facts.',
      attribution: 'James Prince, Founder',
    },
    links: [
      { id: 'l1', label: 'LinkedIn', url: 'https://linkedin.com/in/james-neuroncx', icon: 'link' },
      { id: 'l2', label: 'Email', url: 'mailto:support@neuroncx.in', icon: 'email' },
    ],
  },
  {
    id: 'b8',
    blockType: 'companyCareersSplit',
    eyebrow: 'Careers',
    heading: 'Build the layer every channel runs on',
    text: 'We are a small team working close to real deployments, across prompt engineering, platform architecture, and client-facing solution design. If you would rather build the system of record than bolt another tool onto one, we would like to hear from you.',
    button: { label: 'See open roles', url: '/contact' },
    imageAlt: 'Team collaborating in the office',
    imageSide: 'right',
  },
  {
    id: 'b9',
    blockType: 'agenticClosing',
    heading: 'See NeuronCx on your own customer data',
    ctaLabel: 'Book a demo',
    ctaUrl: '/contact',
  },
]

/** Which uploaded photo belongs in which field, by the name it was given. */
const PHOTOS: { key: string; block: string; field: string; array?: string; index?: number }[] = [
  { key: 'about-hero-team', block: 'companyRecordHero', field: 'image' },
  { key: 'about-statement-team', block: 'companyStatementPanel', field: 'image' },
  { key: 'about-pillar-crm', block: 'companyPillarCards', array: 'cards', index: 0, field: 'image' },
  { key: 'about-pillar-cx', block: 'companyPillarCards', array: 'cards', index: 1, field: 'image' },
  { key: 'about-pillar-marketing', block: 'companyPillarCards', array: 'cards', index: 2, field: 'image' },
  { key: 'about-pillar-quality', block: 'companyPillarCards', array: 'cards', index: 3, field: 'image' },
  { key: 'about-approach-grounded', block: 'companyApproachRows', array: 'rows', index: 0, field: 'image' },
  { key: 'about-approach-unified', block: 'companyApproachRows', array: 'rows', index: 1, field: 'image' },
  { key: 'about-approach-cloud', block: 'companyApproachRows', array: 'rows', index: 2, field: 'image' },
  { key: 'about-industries-banner', block: 'companyIndustryBanner', field: 'image' },
  { key: 'about-case-diagnostics', block: 'companyCaseCards', array: 'cards', index: 0, field: 'image' },
  { key: 'about-case-university', block: 'companyCaseCards', array: 'cards', index: 1, field: 'image' },
  { key: 'about-case-hospitality', block: 'companyCaseCards', array: 'cards', index: 2, field: 'image' },
  { key: 'about-founder-placeholder', block: 'companyFounderCard', field: 'photo' },
  { key: 'about-careers-team', block: 'companyCareersSplit', field: 'image' },
]

/**
 * Reads the company photos out of the CMS and drops each into its field, so
 * this preview shows the page as it stands rather than with empty photo
 * areas. Returns the layout untouched when the CMS is not reachable.
 */
const withPhotos = async () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const copy: any[] = JSON.parse(JSON.stringify(layout))
  try {
    const res = await fetch(`${getPayloadURL()}/api/media?limit=300&depth=0`, { cache: 'no-store' })
    if (!res.ok) return copy
    const docs: { filename?: string }[] = (await res.json())?.docs ?? []
    for (const spot of PHOTOS) {
      const doc = docs.find((d) => (d.filename ?? '').includes(spot.key))
      if (!doc) continue
      const block = copy.find((b) => b.blockType === spot.block)
      const holder = spot.array ? block?.[spot.array]?.[spot.index!] : block
      if (holder) holder[spot.field] = doc
    }
  } catch {
    // Preview still draws without photos.
  }
  return copy
}

type Props = { searchParams: Promise<{ motion?: string }> }

export default async function CompanyBlocksPreview({ searchParams }: Props) {
  if (process.env.NODE_ENV === 'production') notFound()
  const { motion } = await searchParams
  const level = motion === 'reduced' || motion === 'off' ? motion : 'on'
  const blocks = await withPhotos()

  return (
    <MotionPage page={level}>
      <article>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <RenderBlocks blocks={blocks as any} pageId="dev-company-blocks" />
      </article>
    </MotionPage>
  )
}
