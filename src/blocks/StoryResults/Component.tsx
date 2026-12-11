import React from 'react'

import type { StoryResultsBlock as StoryResultsProps } from '@/payload-types'

/**
 * A band of up to four results inside a customer story, in the look of the
 * customer page's results band: a coloured rule over each (crimson, teal,
 * then grey), a large value, the metric, and a mono baseline line.
 *
 * The tint runs the full width of the screen. The page decides how wide the
 * content is: the customer page widens it past the article column to the
 * page container (--story-shift). Sources are numbered within this block and
 * listed under it; when every result shares one source, the line names it.
 */
export const StoryResultsBlock: React.FC<StoryResultsProps> = ({ results }) => {
  const rows = (results || []).filter((r) => r && r.metric && r.value).slice(0, 4)
  if (!rows.length) return null
  const sources = Array.from(new Set(rows.map((r) => r.source?.trim()).filter((s): s is string => Boolean(s))))
  const oneSource = sources.length === 1 && rows.every((r) => r.source?.trim() === sources[0])
  const numberOf = (r: (typeof rows)[number]) =>
    !oneSource && r.source?.trim() ? sources.indexOf(r.source.trim()) + 1 : null

  return (
    <section
      className="ncx-story-results not-prose"
      aria-label="Results"
      style={
        {
          '--cols': rows.length,
          '--cols-tablet': Math.min(rows.length, 2),
        } as React.CSSProperties
      }
    >
      <style>{`
        /* A tint the full width of the screen, without widening the page. */
        .ncx-story-results{position:relative;z-index:1;margin:56px 0;padding:clamp(48px,6vw,72px) 0;
          background:var(--wash);box-shadow:0 0 0 100vmax var(--wash);clip-path:inset(0 -100vmax)}
        .ncx-story-results ul{list-style:none;margin:0;padding:0;display:grid;
          grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:40px}
        .ncx-story-results li{margin:0;padding:28px 0 0;border-top:2px solid var(--ncx-rule-strong)}
        .ncx-story-results li::marker{content:none}
        .ncx-story-results li:nth-child(1){border-top-color:var(--ncx-crimson)}
        .ncx-story-results li:nth-child(2){border-top-color:var(--ncx-teal)}
        .ncx-story-results__value{font-family:var(--font-display),Arial,sans-serif;font-weight:700;
          font-size:clamp(36px,4vw,52px);line-height:1.08;letter-spacing:-.025em;color:var(--ncx-ink)}
        .ncx-story-results__metric{margin:20px 0 0;font-size:18px;line-height:1.5;color:var(--ncx-ink)}
        .ncx-story-results sup{font-size:12px;color:var(--ncx-crimson-ink);margin-left:2px}
        .ncx-story-results__meta,.ncx-story-results__sources{font-family:var(--font-label),monospace;font-size:13px;
          line-height:1.4;letter-spacing:.04em;color:var(--ncx-muted)}
        .ncx-story-results__meta{margin:14px 0 0}
        .ncx-story-results__sources{margin:48px 0 0;display:flex;flex-wrap:wrap;gap:4px 18px}
        @media(max-width:960px){
          .ncx-story-results ul{grid-template-columns:repeat(var(--cols-tablet),minmax(0,1fr))}
        }
        @media(max-width:600px){
          .ncx-story-results ul{grid-template-columns:minmax(0,1fr);gap:32px}
        }
      `}</style>
      <ul>
        {rows.map((r, i) => {
          const n = numberOf(r)
          return (
            <li key={r.id || i}>
              <div className="ncx-story-results__value">{r.value}</div>
              <p className="ncx-story-results__metric">
                {r.metric}
                {n ? <sup>{n}</sup> : null}
              </p>
              {r.baseline || r.period ? (
                <p className="ncx-story-results__meta">
                  {[r.baseline ? `Baseline: ${r.baseline}` : null, r.period].filter(Boolean).join(' · ')}
                </p>
              ) : null}
            </li>
          )
        })}
      </ul>
      {sources.length ? (
        <p className="ncx-story-results__sources">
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
    </section>
  )
}
