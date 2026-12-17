import type { Metadata } from 'next'
import { ArrowRight } from 'lucide-react'
import { notFound } from 'next/navigation'
import React from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { AdjustableHero } from './AdjustableHero'

/**
 * The real ovum hero (customers/[slug]/page.tsx), copy and CSS taken
 * verbatim, with the photo slot swapped for an uploaded infographic, shown
 * three ways: boxed like a photo (today), mix-blend-mode: multiply on the
 * original white-canvas file, and the same artwork with its background
 * actually removed (sharp), needing no blend-mode trick at all. Three full
 * heroes stacked so each reads in context, not as an isolated tile.
 *
 * Development only. The file ends in .dev.tsx, and next.config.ts treats
 * .dev.tsx as a page only while developing, so a production build never
 * includes this route. The notFound() below is a second guard. Never indexed.
 */

export const metadata: Metadata = {
  title: 'Customer hero infographic (development)',
  robots: { index: false, follow: false },
}

const INFOGRAPHIC = '/dev-temp/hero-illustration.png'
// Same artwork, background keyed out to real alpha transparency (sharp,
// threshold + feathered edge on near-white pixels) — not a CSS trick.
const INFOGRAPHIC_TRANSPARENT = '/dev-temp/hero-illustration-transparent.png'

const FACTS = [
  { id: '1', value: '1,200', label: 'Contacts a day, from 300' },
  { id: '2', value: '93%', label: 'Calls answered, up from 70%' },
  { id: '3', value: '159,000+', label: 'Bookings recorded in a year' },
]

type Variant = 'today' | 'multiply' | 'transparent'

const Hero = ({ variant, caption }: { variant: Variant; caption: string }) => (
  <div style={{ marginBottom: 20 }}>
    <header className="ncx-cust__hero">
      <div className="inner ncx-container">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Customers', href: '/customers' }, { label: 'Women and child specialty hospital group' }]} />

        <div className="ncx-cust__grid">
          <div>
            <p className="ncx-cust__eyebrow-row">
              <span className="ncx-cust__who mono">Women and child specialty hospital group</span>
            </p>
            <h1>Scaling Patient Engagement Across Ten Hospital Branches on One CRM</h1>
            <p className="sub">
              How a women and child specialty hospital group uses NeuronCx to record every enquiry with its
              source, assign an owner, take payments and follow maternity patients through each milestone.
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

          <figure className={`ncx-cust__photo ncx-cust__photo--${variant}`}>
            <img src={variant === 'transparent' ? INFOGRAPHIC_TRANSPARENT : INFOGRAPHIC} alt="" />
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
    <p className="ncx-hid-caption">{caption}</p>
  </div>
)

export default function CustomerHeroInfographicDemoPage() {
  if (process.env.NODE_ENV !== 'development') notFound()

  return (
    <main style={{ background: 'var(--ncx-paper)', minHeight: '100vh' }} className="ncx-cust">
      <style>{`
        /* Copied verbatim from customers/[slug]/page.tsx */
        .ncx-cust{--font-display:var(--font-body);--font-label:var(--font-body);
          font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
        .ncx-cust .mono{font-family:var(--font-label),monospace;font-weight:400;
          font-size:13px;line-height:1.4;letter-spacing:.06em;text-transform:uppercase}
        .ncx-cust__hero{position:relative;overflow:hidden;isolation:isolate;
          background:var(--wash);padding:0 0 clamp(48px,6vw,64px)}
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
        .ncx-cust__hero .inner{position:relative;z-index:1;padding-block:48px 0}
        .ncx-cust__grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:56px;align-items:center}
        .ncx-cust__eyebrow-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 24px}
        .ncx-cust__who{color:var(--ncx-muted)}
        .ncx-cust h1{font-family:var(--font-display),Arial,sans-serif;font-weight:700;
          font-size:clamp(32px,4.4vw,56px);line-height:1.1;letter-spacing:-.025em;
          margin:0;text-wrap:balance;color:var(--ncx-ink)}
        .ncx-cust .sub{margin:28px 0 0;max-width:52ch;font-size:clamp(16px,1.4vw,18px);line-height:1.6;color:var(--ncx-muted)}
        .ncx-cust .cta{margin-top:40px;display:flex;align-items:center;gap:12px 32px;flex-wrap:wrap}
        .ncx-cust .btn{display:inline-flex;align-items:center;gap:10px;font-family:var(--font-display),Arial,sans-serif;
          font-size:16px;font-weight:600;padding:18px 28px;border-radius:6px;text-decoration:none;
          background:var(--ncx-crimson);color:var(--ncx-on-navy)}
        .ncx-cust .read{font-family:var(--font-display),Arial,sans-serif;font-size:16px;font-weight:600;
          color:var(--ncx-ink);text-decoration:none}

        /* Photo slot: three ways to put the infographic in the same spot */
        .ncx-cust__photo{margin:0;aspect-ratio:3/2;border-radius:var(--ncx-r-card);overflow:hidden;background:var(--ncx-rule-soft)}
        .ncx-cust__photo img{width:100%;height:100%;object-fit:contain;display:block;padding:10%;box-sizing:border-box}
        /* multiply: same white-canvas file, math drops the white into the wash */
        .ncx-cust__photo--multiply{background:transparent;border-radius:0}
        .ncx-cust__photo--multiply img{mix-blend-mode:multiply;padding:4%}
        /* transparent: the background-removed file, no blend-mode needed at all */
        .ncx-cust__photo--transparent{background:transparent;border-radius:0}
        .ncx-cust__photo--transparent img{padding:2%}

        .ncx-cust__facts{list-style:none;margin:clamp(40px,5vw,56px) 0 0;padding:0;display:grid;
          grid-template-columns:repeat(var(--facts),minmax(0,1fr));gap:40px;position:relative;z-index:1}
        .ncx-cust__facts li{margin:0;padding:24px 0 0;border-top:2px solid var(--ncx-rule-strong)}
        .ncx-cust__facts li:nth-child(1){border-top-color:var(--ncx-crimson)}
        .ncx-cust__facts li:nth-child(2){border-top-color:var(--ncx-teal)}
        .ncx-cust__fact-value{font-family:var(--font-display),Arial,sans-serif;font-weight:700;
          font-size:clamp(26px,3vw,38px);line-height:1.1;letter-spacing:-.02em;color:var(--ncx-ink)}
        .ncx-cust__fact-label{margin:12px 0 0;font-size:15px;line-height:1.45;color:var(--ncx-muted)}

        .ncx-hid-caption{text-align:center;font-family:var(--font-label,monospace);font-size:12.5px;
          color:var(--ncx-muted);letter-spacing:.04em;text-transform:uppercase;padding:14px 0;margin:0;
          background:var(--ncx-white)}

        /* The proposed scale/x/y fields, as live controls */
        .adj-panel{display:flex;flex-wrap:wrap;gap:28px;align-items:flex-end;padding:18px 24px;
          background:var(--ncx-white);border-top:1px solid var(--ncx-rule)}
        .adj-field{display:flex;flex-direction:column;gap:8px;min-width:200px;flex:1}
        .adj-label{font-family:var(--font-label,monospace);font-size:12px;letter-spacing:.04em;
          text-transform:uppercase;color:var(--ncx-muted)}
        .adj-label b{color:var(--ncx-ink);font-weight:600}
        .adj-field input[type="range"]{width:100%;accent-color:var(--ncx-crimson)}
        .adj-reset{font-family:var(--font-label,monospace);font-size:12px;letter-spacing:.04em;
          text-transform:uppercase;color:var(--ncx-link);background:none;border:1px solid var(--ncx-rule);
          border-radius:6px;padding:9px 16px;cursor:pointer;height:fit-content}
        .adj-reset:hover{border-color:var(--ncx-hover-line)}
      `}</style>

      <Hero variant="today" caption="Today — infographic dropped into the real photo slot, boxed like a photograph" />
      <Hero
        variant="multiply"
        caption="Multiply — same white-canvas file, mix-blend-mode math drops the white into the wash"
      />
      <Hero
        variant="transparent"
        caption="True transparency — background removed with sharp, no blend-mode trick, just sits on the wash"
      />

      <p className="ncx-hid-caption">
        Adjust it yourself — a real transparent upload, scale/x/y wired to the sliders below
      </p>
      <AdjustableHero />
    </main>
  )
}
