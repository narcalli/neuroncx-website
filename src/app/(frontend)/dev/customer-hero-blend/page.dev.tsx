import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

/**
 * Idea: let the customer page's hero photo melt into the hero's own wash
 * background instead of sitting in a hard-edged rounded box. "Today" and
 * "Blended" reuse the real hero CSS from customers/[slug]/page.tsx (the
 * --g1..g4 wash wash and the .ncx-cust__photo box), against the real ovum
 * hero photo, so this stays a faithful comparison rather than a mockup.
 *
 * Development only. The file ends in .dev.tsx, and next.config.ts treats
 * .dev.tsx as a page only while developing, so a production build never
 * includes this route. The notFound() below is a second guard. Never indexed.
 */

export const metadata: Metadata = {
  title: 'Customer hero blend (development)',
  robots: { index: false, follow: false },
}

const OVUM_PHOTO = 'https://main.duebzy83yxxuo.amplifyapp.com/api/media/file/patient-care-contact-clean-1000x563.webp'

/**
 * A stand-in for an uploaded illustration (white background), copied to
 * public/dev-temp for this page only; see .gitignore. Multiply, not a mask,
 * is the right tool for this one: it has a white canvas to drop out, which
 * an edge mask alone wouldn't remove.
 */
const ILLUSTRATION = '/dev-temp/hero-illustration.png'

export default function CustomerHeroBlendDemoPage() {
  if (process.env.NODE_ENV !== 'development') notFound()

  return (
    <main style={{ background: 'var(--ncx-paper)', minHeight: '100vh' }}>
      <style>{`
        .hb-wrap{max-width:1100px;margin-inline:auto;padding:48px 24px 72px}
        .hb-head{margin-bottom:40px;max-width:70ch}
        .hb-head p.eyebrow{font-family:var(--font-label,monospace);font-size:12px;letter-spacing:.08em;
          text-transform:uppercase;color:var(--ncx-crimson-ink);margin:0 0 10px}
        .hb-head h1{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:clamp(26px,3.4vw,36px);
          letter-spacing:-.02em;line-height:1.15;color:var(--ncx-ink);margin:0 0 12px}
        .hb-head p.lede{color:var(--ncx-muted);font-size:16px;line-height:1.65;margin:0;max-width:66ch}
        .hb-head code{font-family:var(--font-label,monospace);font-size:14px;background:var(--ncx-cloud);padding:1px 6px;border-radius:4px}

        .hb-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:28px;margin-top:40px}
        .hb-tile{border:1px solid var(--ncx-rule);border-radius:16px;overflow:hidden;background:var(--ncx-white)}
        .hb-stage{position:relative;aspect-ratio:3/2;overflow:hidden;isolation:isolate}
        .hb-stage::before{content:"";position:absolute;inset:-25%;z-index:0;
          background:
            radial-gradient(38% 46% at 18% 28%, var(--g1), transparent 66%),
            radial-gradient(44% 52% at 78% 16%, var(--g2), transparent 66%),
            radial-gradient(46% 54% at 62% 88%, var(--g3), transparent 66%),
            radial-gradient(42% 50% at 8% 86%, var(--g4), transparent 66%),
            var(--wash)}
        .hb-stage .pad{position:relative;z-index:1;width:100%;height:100%;padding:12%;display:flex;align-items:center;justify-content:center}

        /* Today: the real .ncx-cust__photo treatment, verbatim */
        .hb-today img{width:100%;height:100%;object-fit:cover;display:block;border-radius:var(--ncx-r-card);
          aspect-ratio:3/2;box-shadow:0 1px 2px rgba(23,28,46,.08)}

        /* Blended: same photo, same frame, edges feathered into the wash
           behind it with a radial alpha mask, no box, no border */
        .hb-blend img{width:100%;height:100%;object-fit:cover;display:block;
          -webkit-mask-image:radial-gradient(ellipse 72% 72% at 50% 50%, #000 58%, transparent 100%);
          mask-image:radial-gradient(ellipse 72% 72% at 50% 50%, #000 58%, transparent 100%)}

        /* Illustration case: the image has a white canvas to drop out, so
           multiply onto the wash, not an edge mask, is the right tool. */
        .hb-illo-today img{width:84%;height:84%;object-fit:contain;display:block;border-radius:var(--ncx-r-card);
          background:var(--ncx-white);box-shadow:0 1px 2px rgba(23,28,46,.08)}
        .hb-illo-blend img{width:100%;height:100%;object-fit:contain;display:block;mix-blend-mode:multiply}

        .hb-cap{padding:14px 18px;border-top:1px solid var(--ncx-rule)}
        .hb-cap b{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:14px;display:block;margin-bottom:3px;color:var(--ncx-ink)}
        .hb-cap span{font-size:13px;color:var(--ncx-muted);line-height:1.5;display:block}

        .hb-note{display:flex;gap:10px;align-items:flex-start;background:var(--ncx-white);border:1px solid var(--ncx-rule);
          border-radius:12px;padding:16px 18px;margin-top:28px;max-width:66ch}
        .hb-note span.mark{flex-shrink:0;width:18px;height:18px;border-radius:50%;background:var(--ncx-crimson-ink);color:#fff;
          font-family:var(--font-display),Arial,sans-serif;font-weight:700;font-size:11px;display:flex;align-items:center;justify-content:center;margin-top:1px}
        .hb-note p{margin:0;font-size:13.5px;line-height:1.65;color:var(--ncx-muted)}
        .hb-note p b{color:var(--ncx-ink);font-weight:600;font-family:var(--font-display),Arial,sans-serif}
      `}</style>

      <div className="hb-wrap">
        <div className="hb-head">
          <p className="eyebrow">Customer page hero · design idea</p>
          <h1>Let the hero photo sit in the wash, not in a box</h1>
          <p className="lede">
            The hero already paints an animated brand-gradient wash behind the headline
            (<code>.ncx-cust__hero::before</code>, the same <code>--g1..--g4</code> tokens as the Story Card&apos;s
            Wash colour). Today the photo sits in its own hard-edged, shadowed rectangle on top of that wash. A
            radial alpha mask on the photo&apos;s own edges lets the wash show through at the fringe instead, so
            the photo reads as part of the same surface rather than a box placed over it.
          </p>
        </div>

        <div className="hb-pair">
          <div className="hb-tile">
            <div className="hb-stage hb-today">
              <div className="pad">
                <img src={OVUM_PHOTO} alt="" />
              </div>
            </div>
            <div className="hb-cap">
              <b>Today</b>
              <span>.ncx-cust__photo — rounded box, hairline shadow, a hard edge against the wash.</span>
            </div>
          </div>
          <div className="hb-tile">
            <div className="hb-stage hb-blend">
              <div className="pad">
                <img src={OVUM_PHOTO} alt="" />
              </div>
            </div>
            <div className="hb-cap">
              <b>Blended</b>
              <span>Same photo, same frame — mask-image fades its edges into the wash behind it.</span>
            </div>
          </div>
        </div>

        <div className="hb-note">
          <span className="mark">!</span>
          <p>
            <b>This is the real ovum hero photo, unmodified.</b> Unlike the Story Card illustration idea,
            this uses an edge mask, not <code>mix-blend-mode</code> — a real photograph has no white
            background to drop out, so multiply would just muddy it. No new CMS field: this is a change to
            how <code>customers/[slug]/page.tsx</code> renders the existing Card photo, not something an
            editor sets per customer.
          </p>
        </div>

        <div className="hb-head" style={{ marginTop: 56 }}>
          <h1 style={{ fontSize: 22 }}>If the hero image is an illustration instead</h1>
          <p className="lede">
            Your reference for this hero is a white-background illustration, not a photograph — the same
            case as the Story Card idea. Here the fix is <code>mix-blend-mode: multiply</code>, not a mask:
            it drops the illustration&apos;s white canvas straight into the hero&apos;s wash, leaving only its
            own ink on screen.
          </p>
        </div>
        <div className="hb-pair">
          <div className="hb-tile">
            <div className="hb-stage hb-illo-today">
              <div className="pad">
                <img src={ILLUSTRATION} alt="" />
              </div>
            </div>
            <div className="hb-cap">
              <b>Today</b>
              <span>Same box treatment as a photo — a white illustration on white reads as a flat card.</span>
            </div>
          </div>
          <div className="hb-tile">
            <div className="hb-stage hb-illo-blend">
              <div className="pad">
                <img src={ILLUSTRATION} alt="" />
              </div>
            </div>
            <div className="hb-cap">
              <b>Blended</b>
              <span>mix-blend-mode: multiply — the white canvas disappears into the wash behind it.</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
