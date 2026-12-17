'use client'

import { ArrowRight } from 'lucide-react'
import React, { useState } from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'

/**
 * The same real ovum hero, with the three adjustment fields proposed for the
 * CMS (scale, x offset, y offset) wired to live number inputs instead of
 * Payload fields, so the effect can be felt before building the real fields.
 * Client-only: the rest of this dev page stays a server component.
 */

const FACTS = [
  { id: '1', value: '1,200', label: 'Contacts a day, from 300' },
  { id: '2', value: '93%', label: 'Calls answered, up from 70%' },
  { id: '3', value: '159,000+', label: 'Bookings recorded in a year' },
]

const Field = ({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  suffix: string
  onChange: (v: number) => void
}) => (
  <label className="adj-field">
    <span className="adj-label">
      {label} <b>{value}{suffix}</b>
    </span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  </label>
)

export const AdjustableHero = () => {
  const [scale, setScale] = useState(100)
  const [x, setX] = useState(0)
  const [y, setY] = useState(0)

  return (
    <div style={{ marginBottom: 20 }}>
      <header className="ncx-cust__hero">
        <div className="inner ncx-container">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Customers', href: '/customers' },
              { label: 'Women and child specialty hospital group' },
            ]}
          />

          <div className="ncx-cust__grid">
            <div>
              <p className="ncx-cust__eyebrow-row">
                <span className="ncx-cust__who mono">Women and child specialty hospital group</span>
              </p>
              <h1>Scaling Patient Engagement Across Ten Hospital Branches on One CRM</h1>
              <p className="sub">
                How a women and child specialty hospital group uses NeuronCx to record every enquiry with
                its source, assign an owner, take payments and follow maternity patients through each
                milestone.
              </p>
              <div className="cta">
                <a className="btn" href="#">
                  Book a demo
                  <ArrowRight size={18} aria-hidden="true" />
                </a>
                <a className="read" href="#">
                  Read the story
                </a>
              </div>
            </div>

            <figure className="ncx-cust__photo ncx-cust__photo--transparent">
              <img
                src="/dev-temp/hero-illustration-2.png"
                alt=""
                style={{ transform: `translate(${x}%, ${y}%) scale(${scale / 100})` }}
              />
            </figure>
          </div>

          <ul className="ncx-cust__facts" style={{ '--facts': 3 } as React.CSSProperties}>
            {FACTS.map((f) => (
              <li key={f.id}>
                <div className="ncx-cust__fact-value">{f.value}</div>
                <p className="ncx-cust__fact-label">{f.label}</p>
              </li>
            ))}
          </ul>
        </div>
      </header>

      <div className="adj-panel">
        <Field label="Scale" value={scale} min={50} max={150} step={1} suffix="%" onChange={setScale} />
        <Field label="Horizontal offset" value={x} min={-40} max={40} step={1} suffix="%" onChange={setX} />
        <Field label="Vertical offset" value={y} min={-40} max={40} step={1} suffix="%" onChange={setY} />
        <button
          type="button"
          className="adj-reset"
          onClick={() => {
            setScale(100)
            setX(0)
            setY(0)
          }}
        >
          Reset
        </button>
      </div>
    </div>
  )
}
