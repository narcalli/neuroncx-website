'use client'

import Link from 'next/link'
import React, { useRef, useState } from 'react'
import { SplitHeading } from '@/motion/SplitHeading'
import { Reveal } from '@/motion/Reveal'

import { Turnstile, TURNSTILE_SITE_KEY } from './Turnstile'

const SEND_FAILED = 'Something went wrong. Please email team@neuroncx.in instead.'
const ROBOT_CHECK_PENDING = "We're still checking you're not a robot. Please try again in a moment."

// Move to a CMS field later (contact-form-fix-prompts.md, prompt 3).
const CONSENT_NOTICE = {
  before:
    'By submitting this form, you agree that NeuronCx may use your details to reply to your enquiry, as described in our ',
  linkLabel: 'Privacy Policy',
  linkHref: '/privacy-policy',
  after: '.',
}

type Props = {
  label?: string | null
  heading?: string | null
  intro?: string | null
  buttonLabel?: string | null
  successMessage?: string | null
  showMessageField?: boolean | null
  /** Split: the copy on a navy panel, the form on grey beside it, edge to edge (contactSplitCss). */
  layout?: 'standard' | 'split' | null
  /** The page's breadcrumbs, when a split form opens the page (PageView). */
  leading?: React.ReactNode
  /** h1 when the form is the page's first block and the page has no hero (PageView). */
  headingLevel?: 'h1' | 'h2'
}

export const ContactFormBlock: React.FC<Props> = ({
  label,
  heading,
  intro,
  buttonLabel,
  successMessage,
  showMessageField,
  layout,
  leading,
  headingLevel = 'h2',
}) => {
  const split = layout === 'split'
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')
  // Which required fields were empty on the last submit, for aria-invalid.
  const [missing, setMissing] = useState<{ name: boolean; email: boolean }>({
    name: false,
    email: false,
  })
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState({
    name: '',
    company: '',
    email: '',
    mobile: '',
    message: '',
    website: '', // honeypot — real people never fill this
  })

  // The Turnstile answer, and a count that asks the widget for a fresh one.
  const [token, setToken] = useState('')
  const [round, setRound] = useState(0)

  const set = (k: string, v: string) => setValues((prev) => ({ ...prev, [k]: v }))

  const submit = async () => {
    if (status === 'sending') return

    const empty = { name: !values.name.trim(), email: !values.email.trim() }
    setMissing(empty)
    if (empty.name || empty.email) {
      setError('Name and business email are required.')
      setStatus('error')
      // To the first empty field, which names the error through aria-describedby.
      ;(empty.name ? nameRef : emailRef).current?.focus()
      return
    }

    // A filled honeypot means a bot. Show success, save nothing.
    if (values.website) {
      setStatus('done')
      return
    }

    // Turnstile (./Turnstile.tsx) answers on its own within a moment of the page loading.
    if (TURNSTILE_SITE_KEY && !token) {
      setError(ROBOT_CHECK_PENDING)
      setStatus('error')
      return
    }

    setStatus('sending')
    setError('')

    try {
      const res = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name,
          company: values.company,
          email: values.email,
          mobile: values.mobile,
          message: values.message,
          sourcePage: typeof window !== 'undefined' ? window.location.pathname : '',
          ...(TURNSTILE_SITE_KEY ? { turnstileToken: token } : {}),
        }),
      })

      if (!res.ok) {
        // The robot check's own message (403, 503); anything else gets the general one.
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        const own = res.status === 403 || res.status === 503 ? data?.error : null
        setError(own || SEND_FAILED)
        setStatus('error')
        return
      }
      setStatus('done')
    } catch {
      setError(SEND_FAILED)
      setStatus('error')
    } finally {
      // A Turnstile answer is good for one enquiry: ask for a new one.
      if (TURNSTILE_SITE_KEY) {
        setToken('')
        setRound((r) => r + 1)
      }
    }
  }

  const copy = (
    <>
      {label ? (
        <Reveal as="p" from="left" className="label">
          {label}
        </Reveal>
      ) : null}
      {/* As the page's H1 it is plain: an H1 is never hidden or split (it can be the LCP). */}
      {heading ? (
        headingLevel === 'h1' ? (
          <h1>{heading}</h1>
        ) : (
          <SplitHeading as="h2">{heading}</SplitHeading>
        )
      ) : null}
      {intro ? (
        <Reveal as="p" className="intro">
          {intro}
        </Reveal>
      ) : null}
    </>
  )

  const body =
    status === 'done' ? (
      <p className="done" role="status">
        {successMessage || "Thanks, we've got your enquiry and will be in touch shortly."}
      </p>
    ) : (
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="field half">
          <label htmlFor="ncx-name">
            Your name{' '}
            <span className="req" aria-hidden="true">
              *
            </span>
          </label>
          <input
            ref={nameRef}
            id="ncx-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            aria-invalid={missing.name || undefined}
            aria-describedby={missing.name && error ? 'ncx-contact-error' : undefined}
            value={values.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </div>

        <div className="field half">
          <label htmlFor="ncx-company">Company name</label>
          <input
            id="ncx-company"
            name="company"
            type="text"
            autoComplete="organization"
            value={values.company}
            onChange={(e) => set('company', e.target.value)}
          />
        </div>

        <div className="field half">
          <label htmlFor="ncx-email">
            Business email{' '}
            <span className="req" aria-hidden="true">
              *
            </span>
          </label>
          <input
            ref={emailRef}
            id="ncx-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={missing.email || undefined}
            aria-describedby={missing.email && error ? 'ncx-contact-error' : undefined}
            value={values.email}
            onChange={(e) => set('email', e.target.value)}
          />
        </div>

        <div className="field half">
          <label htmlFor="ncx-mobile">Mobile number with country code</label>
          <input
            id="ncx-mobile"
            name="mobile"
            type="tel"
            autoComplete="tel"
            value={values.mobile}
            onChange={(e) => set('mobile', e.target.value)}
          />
        </div>

        {showMessageField !== false ? (
          <div className="field">
            <label htmlFor="ncx-message">What would you like to automate?</label>
            <textarea
              id="ncx-message"
              name="message"
              value={values.message}
              onChange={(e) => set('message', e.target.value)}
            />
          </div>
        ) : null}

        <div className="hp" aria-hidden="true">
          <label htmlFor="ncx-website">Website</label>
          <input
            id="ncx-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(e) => set('website', e.target.value)}
          />
        </div>

        {TURNSTILE_SITE_KEY ? <Turnstile onToken={setToken} round={round} /> : null}

        <button
          type="submit"
          disabled={status === 'sending'}
          aria-describedby="ncx-contact-consent"
        >
          {status === 'sending' ? 'Sending…' : buttonLabel || 'Submit enquiry'}
        </button>

        <p id="ncx-contact-consent" className="consent">
          {CONSENT_NOTICE.before}
          <Link href={CONSENT_NOTICE.linkHref}>{CONSENT_NOTICE.linkLabel}</Link>
          {CONSENT_NOTICE.after}
        </p>

        {/* Always in the page, so the alert is announced when its text arrives. */}
        <p id="ncx-contact-error" className="err" role="alert">
          {error}
        </p>
      </form>
    )

  if (split)
    return (
      <section className="ncx-contact ncx-contact--split">
        <style>{contactCss + contactSplitCss}</style>
        <div className="cs-left">
          <div className="cs-dots" aria-hidden="true" />
          <div className="cs-rings" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={`cs-ring cs-ring-${n}`} data-loop="" />
            ))}
          </div>
          <div className="cs-copy">
            {leading ? <div className="cs-lead">{leading}</div> : null}
            {copy}
          </div>
        </div>
        <div className="cs-right">
          <div className="card">
            <div className="in">{body}</div>
          </div>
        </div>
      </section>
    )

  return (
    <section className="ncx-contact ncx-container">
      <style>{contactCss}</style>
      <div className="cols">
        <div>{copy}</div>
        <div className="card">
          <div className="in">{body}</div>
        </div>
      </div>
    </section>
  )
}

const contactCss = `
        /* The site's own faces (layout.tsx), not a Google Fonts @import, which held up drawing the page. */
        .ncx-contact{padding-block:56px;
          font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-ink)}
        .ncx-contact .cols{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:start}
        .ncx-contact .label{font-family:var(--font-display),Arial,sans-serif;font-size:14px;
          margin:0 0 12px;color:var(--ncx-crimson-ink)}
        .ncx-contact h1,.ncx-contact h2{font-family:var(--font-display),Arial,sans-serif;font-weight:500;
          font-size:clamp(28px,3.4vw,38px);letter-spacing:-.03em;margin:0;max-width:var(--ncx-heading-max)}
        .ncx-contact .intro{color:var(--ncx-muted);margin:14px 0 0;max-width:46ch;font-size:18px;line-height:1.6}
        /* Was a violet-to-cyan gradient rim showing through a 1px pad. Both
           hues are gone, and inside a highlight the inner surface is
           translucent, so the rim bled across the whole card. A hairline. */
        .ncx-contact .card{border-radius:16px;padding:1px;background:var(--ncx-rule)}
        .ncx-contact .in{background:var(--ncx-white);border-radius:15px;padding:28px 26px}
        .ncx-contact .field{margin-bottom:16px}
        .ncx-contact label{display:block;font-family:var(--font-display),Arial,sans-serif;
          font-size:13px;color:var(--ncx-muted);margin-bottom:6px}
        .ncx-contact input,.ncx-contact textarea{width:100%;font-family:var(--font-body),Arial,sans-serif;
          font-size:16px;color:var(--ncx-ink);background:var(--ncx-paper);
          border:1px solid var(--ncx-rule);border-radius:8px;padding:11px 13px}
        .ncx-contact textarea{min-height:96px;resize:vertical}
        .ncx-contact input:focus,.ncx-contact textarea:focus{outline:2px solid var(--ncx-focus);
          outline-offset:1px;background:var(--ncx-white)}
        .ncx-contact .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
        .ncx-contact .turnstile:not(:empty){margin-bottom:16px}
        .ncx-contact button{font-family:var(--font-display),Arial,sans-serif;font-size:15px;
          font-weight:500;padding:13px 24px;border-radius:8px;border:0;cursor:pointer;
          background:var(--ncx-navy);color:var(--ncx-on-navy);margin-top:4px}
        .ncx-contact button[disabled]{opacity:.6;cursor:default}
        .ncx-contact .consent{color:var(--ncx-muted);font-size:13px;line-height:1.5;margin:12px 0 0}
        .ncx-contact .consent a{color:var(--ncx-link);text-decoration:underline}
        .ncx-contact .consent a:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}
        .ncx-contact .err{color:var(--ncx-crimson-ink);font-size:15px;margin:12px 0 0}
        .ncx-contact .err:empty{margin:0}
        .ncx-contact .done{font-family:var(--font-display),Arial,sans-serif;font-size:17px;
          line-height:1.6;color:var(--ncx-ink);margin:0}
        .ncx-contact .req{color:var(--ncx-crimson-ink)}
        @media(max-width:860px){.ncx-contact{padding-block:40px}
          .ncx-contact .cols{grid-template-columns:1fr;gap:28px}}
`

/**
 * The split layout: the copy on a navy panel to the left, the form on grey to
 * the right, edge to edge under the header like a hero (flush in RenderBlocks,
 * PageView). The copy keeps to the site container's left edge. The rings pulse
 * as a loop, so they stop for visitors who ask for less motion and rest while
 * off screen (globals.css, data-loop).
 */
const contactSplitCss = `
  .ncx-contact--split{--cs-edge:max(20px,calc((100vw - clamp(1180px,75vw,1440px)) / 2 + 32px));
    display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1.15fr);
    /* The panels start under the header, on a white strip like the page's own, so the header stays plain over both halves. */
    padding:64px 0 0;background:var(--ncx-white);
    min-height:max(640px,min(100vh,900px));min-height:max(640px,min(100svh,900px))}
  .ncx-contact--split .cs-left{position:relative;overflow:hidden;isolation:isolate;background:var(--ncx-navy);color:var(--ncx-on-navy);
    padding:clamp(40px,6vw,80px) clamp(24px,5vw,72px) clamp(48px,6vw,80px) var(--cs-edge)}
  .ncx-contact--split .cs-dots{position:absolute;inset:0;z-index:-1;pointer-events:none;
    background-image:radial-gradient(var(--ncx-on-navy-rule) 1px,transparent 1px);background-size:28px 28px;
    -webkit-mask-image:linear-gradient(to bottom right,#000 10%,rgba(0,0,0,.2));mask-image:linear-gradient(to bottom right,#000 10%,rgba(0,0,0,.2))}
  .ncx-contact--split .cs-rings{position:absolute;right:-130px;bottom:-130px;width:460px;height:460px;z-index:-1;pointer-events:none}
  .ncx-contact--split .cs-ring{position:absolute;top:50%;left:50%;border-radius:50%;border:1px solid var(--ncx-on-navy-rule);
    transform:translate(-50%,-50%);animation:ncxCsPulse 8s ease-in-out infinite}
  .ncx-contact--split .cs-ring-1{width:170px;height:170px;border-color:var(--ncx-crimson-on-navy);opacity:.5}
  .ncx-contact--split .cs-ring-2{width:285px;height:285px;animation-delay:2s}
  .ncx-contact--split .cs-ring-3{width:400px;height:400px;animation-delay:4s}
  .ncx-contact--split .cs-ring-4{width:515px;height:515px;animation-delay:6s}
  @keyframes ncxCsPulse{0%,100%{transform:translate(-50%,-50%) scale(.95);opacity:.45}50%{transform:translate(-50%,-50%) scale(1.04);opacity:1}}
  .ncx-contact--split .cs-copy{max-width:520px}
  .ncx-contact--split .cs-lead{--crumb-top:0px}
  .ncx-contact--split .label{display:flex;align-items:center;gap:12px;color:var(--ncx-crimson-on-navy);font-weight:600}
  .ncx-contact--split .label::before{content:'';width:24px;height:2px;border-radius:2px;background:var(--ncx-crimson)}
  .ncx-contact--split h1,.ncx-contact--split h2{color:var(--ncx-on-navy);font-weight:600;font-size:clamp(32px,3.8vw,50px);line-height:1.12;margin-top:4px}
  .ncx-contact--split .intro{color:var(--ncx-on-navy-soft);margin-top:20px}
  .ncx-contact--split .cs-right{display:flex;align-items:center;justify-content:center;background:var(--ncx-cloud);
    padding:clamp(32px,5vw,64px) clamp(24px,5vw,72px) clamp(48px,6vw,80px)}
  .ncx-contact--split .card{width:100%;max-width:620px;box-shadow:var(--ncx-lift)}
  .ncx-contact--split .in{padding:clamp(24px,3.5vw,40px)}
  /* Pairs line up on their boxes when one label runs to two lines. */
  .ncx-contact--split form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:16px;align-items:end}
  .ncx-contact--split form > *:not(.half){grid-column:1 / -1}
  .ncx-contact--split .card{border-radius:18px}
  .ncx-contact--split .in{border-radius:17px}
  .ncx-contact--split .field{margin-bottom:18px}
  .ncx-contact--split label{font-family:var(--font-body),Arial,sans-serif;font-size:15px;font-weight:500;color:var(--ncx-ink);margin-bottom:8px}
  .ncx-contact--split input,.ncx-contact--split textarea{border-radius:10px;padding:15px 16px;border-color:var(--ncx-rule-strong)}
  .ncx-contact--split input:hover,.ncx-contact--split textarea:hover{border-color:var(--ncx-faint)}
  .ncx-contact--split textarea{min-height:140px}
  .ncx-contact--split button[type=submit]{width:100%;margin-top:6px;padding:16px 24px;border-radius:10px;font-size:17px;font-weight:600;
    background:var(--ncx-crimson);color:var(--ncx-on-navy);box-shadow:0 6px 16px rgba(198,40,40,.28);transition:background .2s,transform .2s,box-shadow .2s}
  .ncx-contact--split button[type=submit]:hover:not([disabled]){background:var(--ncx-crimson-hover);transform:translateY(-1px);box-shadow:0 10px 22px rgba(198,40,40,.36)}
  @media(max-width:960px){
    /* One column: the navy panel runs up under the header, which turns light-on-dark over it. */
    .ncx-contact--split{grid-template-columns:minmax(0,1fr);min-height:0;padding-top:0}
    .ncx-contact--split .cs-left{padding:calc(64px + 32px) 20px 44px}
    .ncx-contact--split .cs-right{padding:32px 20px 56px}
    .ncx-contact--split .cs-rings{width:320px;height:320px;right:-190px;bottom:-200px}
  }
  @media(max-width:600px){.ncx-contact--split form{grid-template-columns:minmax(0,1fr)}}
`
