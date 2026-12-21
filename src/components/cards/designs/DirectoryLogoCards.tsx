'use client'

import Image from 'next/image'
import React, { useId, useMemo, useState } from 'react'

import { CardMotion } from '../CardMotion'
import type { CardDesignProps, CardItem } from '../types'

/**
 * The directory design with logo cards: category filters with counts and an
 * optional search above cards that show the logo (or a monogram in the
 * category's colour), the category, the name, one line and, when the entry
 * has its own page, a link. Chosen with Card style: Logo cards
 * (neuroncx-cms src/fields/cardDesign.ts). The design was picked from
 * src/app/(frontend)/dev/integrations-designs (design A).
 */

type Category = { name: string; count: number }

/** The categories in the order they first appear, with how many each has. */
export const categoriesOf = (items: CardItem[]): Category[] => {
  const map = new Map<string, number>()
  for (const it of items) if (it.badge) map.set(it.badge, (map.get(it.badge) ?? 0) + 1)
  return [...map].map(([name, count]) => ({ name, count }))
}

/** The items in a category (null for all) whose text includes the search. */
export const filterItems = (items: CardItem[], category: string | null, query: string): CardItem[] => {
  const q = query.trim().toLowerCase()
  return items.filter(
    (it) =>
      (!category || it.badge === category) &&
      (!q || [it.title, it.badge, it.text, it.tagline].filter(Boolean).join(' ').toLowerCase().includes(q)),
  )
}

/** Up to two initials, for an entry with no logo. */
export const monogramOf = (title: string): string =>
  title
    .replace(/[^A-Za-z0-9 ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?'

export const DirectoryLogoCards: React.FC<
  CardDesignProps & { showFilters: boolean; showSearch: boolean; filterLabel?: string }
> = ({ items, columns, motion, showFilters, showSearch, filterLabel = 'Filter by category' }) => {
  const [active, setActive] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const searchId = useId()
  const categories = useMemo(() => categoriesOf(items), [items])
  const filters = showFilters && categories.length > 1
  const shown = filterItems(items, active, query)
  const tint = (name?: string | null) => `tint-${Math.max(0, categories.findIndex((c) => c.name === name)) % 5}`

  return (
    <div className="ncx-dlc" style={columns ? ({ '--dlc-cols': columns } as React.CSSProperties) : undefined}>
      <style>{css}</style>
      {filters || showSearch ? (
        <div className="dlc-bar">
          {filters ? (
            <div className="dlc-pills" role="group" aria-label={filterLabel}>
              {[{ name: 'All', count: items.length, value: null as string | null }, ...categories.map((c) => ({ ...c, value: c.name }))].map((c) => (
                <button key={c.name} type="button" aria-pressed={active === c.value} onClick={() => setActive(c.value)}>
                  {c.name}
                  <span className="dlc-n">{c.count}</span>
                </button>
              ))}
            </div>
          ) : null}
          {showSearch ? (
            <div className="dlc-search">
              <label htmlFor={searchId} className="dlc-sr">
                Search
              </label>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="9" cy="9" r="6" />
                <path d="m14 14 4 4" />
              </svg>
              <input id={searchId} type="search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          ) : null}
        </div>
      ) : null}
      {filters || showSearch ? (
        <p className="dlc-count" aria-live="polite">
          {shown.length === items.length ? `${items.length} shown` : `Showing ${shown.length} of ${items.length}`}
        </p>
      ) : null}
      {shown.length ? (
        <ul className="dlc-grid">
          {shown.map((it, i) => {
            const body = (
              <>
                <div className="dlc-top">
                  {it.logo ? (
                    <span className="dlc-logo">
                      <Image src={it.logo.src} alt={it.logo.alt || it.title} width={44} height={44} unoptimized />
                    </span>
                  ) : (
                    <span className={`dlc-logo dlc-mono ${tint(it.badge)}`} aria-hidden="true">
                      {monogramOf(it.title)}
                    </span>
                  )}
                  {it.badge ? <span className="dlc-cat">{it.badge}</span> : null}
                </div>
                <h3>{it.title}</h3>
                {it.text || it.tagline ? <p>{it.text || it.tagline}</p> : null}
                {it.href ? (
                  <span className="dlc-more">
                    See how it works<span aria-hidden="true"> →</span>
                  </span>
                ) : null}
              </>
            )
            return (
              <li key={it.id}>
                <CardMotion index={i} motion={motion} tilt={false}>
                  {it.href ? (
                    <a className="dlc-card is-link" href={it.href}>
                      {body}
                    </a>
                  ) : (
                    <div className="dlc-card">{body}</div>
                  )}
                </CardMotion>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="dlc-empty">
          <p>Nothing matches {query.trim() ? `"${query.trim()}"` : 'this category'} yet.</p>
          <button
            type="button"
            onClick={() => {
              setActive(null)
              setQuery('')
            }}
          >
            Show all
          </button>
        </div>
      )}
    </div>
  )
}

const css = `
  .ncx-dlc{font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
  .ncx-dlc .dlc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .ncx-dlc .dlc-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px}
  .ncx-dlc .dlc-pills{display:flex;flex-wrap:wrap;gap:8px}
  .ncx-dlc .dlc-pills button{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px 0 16px;border-radius:999px;
    border:1px solid var(--ncx-rule);background:var(--ncx-white);color:var(--ncx-ink);font:500 14px var(--font-body),Arial,sans-serif;cursor:pointer;transition:border-color .15s,background .15s}
  .ncx-dlc .dlc-pills button:hover{border-color:var(--ncx-rule-strong)}
  .ncx-dlc .dlc-pills button[aria-pressed="true"]{background:var(--ncx-navy);border-color:var(--ncx-navy);color:var(--ncx-on-navy)}
  .ncx-dlc .dlc-n{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--ncx-rule-soft);color:var(--ncx-muted);font-size:12px;font-weight:600}
  .ncx-dlc button[aria-pressed="true"] .dlc-n{background:var(--ncx-on-navy-rule);color:inherit}
  .ncx-dlc button:focus-visible,.ncx-dlc a:focus-visible,.ncx-dlc input:focus-visible{outline:2px solid var(--ncx-crimson);outline-offset:2px}
  .ncx-dlc .dlc-search{position:relative;flex:0 1 280px;min-width:200px}
  .ncx-dlc .dlc-search svg{position:absolute;left:14px;top:50%;width:16px;height:16px;transform:translateY(-50%);fill:none;stroke:var(--ncx-faint);stroke-width:2;stroke-linecap:round}
  .ncx-dlc .dlc-search input{width:100%;min-height:42px;padding:0 14px 0 40px;border:1px solid var(--ncx-rule);border-radius:999px;background:var(--ncx-white);font:400 14px var(--font-body),Arial,sans-serif;color:var(--ncx-ink)}
  .ncx-dlc .dlc-count{margin:16px 0 18px;font-size:13px;color:var(--ncx-muted)}
  .ncx-dlc ul{list-style:none;margin:0;padding:0}
  .ncx-dlc .dlc-grid{display:grid;grid-template-columns:repeat(var(--dlc-cols,3),minmax(0,1fr));gap:16px}
  .ncx-dlc .dlc-card{display:flex;flex-direction:column;height:100%;padding:22px;border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-card);background:var(--ncx-white);
    color:inherit;text-decoration:none;transition:border-color .15s,box-shadow .15s,transform .15s}
  .ncx-dlc .dlc-card.is-link:hover{border-color:var(--ncx-rule-strong);box-shadow:var(--ncx-lift);transform:translateY(-2px)}
  .ncx-dlc .dlc-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
  .ncx-dlc .dlc-logo{display:inline-grid;place-items:center;flex:none;width:44px;height:44px;border-radius:10px;background:var(--ncx-white);border:1px solid var(--ncx-rule);overflow:hidden}
  .ncx-dlc .dlc-logo img{width:80%;height:80%;object-fit:contain}
  .ncx-dlc .dlc-mono{border:0;font:600 15px var(--font-display),Arial,sans-serif;color:var(--ncx-on-navy)}
  .ncx-dlc .tint-0{background:var(--ncx-navy)}
  .ncx-dlc .tint-1{background:var(--ncx-crimson)}
  .ncx-dlc .tint-2{background:var(--ncx-teal)}
  .ncx-dlc .tint-3{background:var(--ncx-navy-tint)}
  .ncx-dlc .tint-4{background:var(--ncx-muted)}
  .ncx-dlc .dlc-cat{font-size:12px;font-weight:500;color:var(--ncx-muted);text-align:right}
  .ncx-dlc h3{margin:0 0 6px;font:600 18px var(--font-display),Arial,sans-serif;color:var(--ncx-ink)}
  .ncx-dlc .dlc-card p{margin:0;font-size:14px;line-height:1.55;color:var(--ncx-muted)}
  .ncx-dlc .dlc-more{margin-top:auto;padding-top:14px;font-size:14px;font-weight:600;color:var(--ncx-crimson-ink)}
  .ncx-dlc .dlc-empty{padding:40px;border:1px dashed var(--ncx-rule-strong);border-radius:var(--ncx-r-card);text-align:center;color:var(--ncx-muted)}
  .ncx-dlc .dlc-empty p{margin:0}
  .ncx-dlc .dlc-empty button{margin-top:8px;border:0;background:none;color:var(--ncx-crimson-ink);font-weight:600;cursor:pointer;text-decoration:underline}
  @media (max-width:900px){
    .ncx-dlc .dlc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    .ncx-dlc .dlc-pills{flex-wrap:nowrap;overflow-x:auto;margin:-4px -20px;padding:4px 20px;scrollbar-width:none}
    .ncx-dlc .dlc-pills button{flex:none;white-space:nowrap}
    .ncx-dlc .dlc-search{flex:1 1 100%}
  }
  @media (max-width:560px){.ncx-dlc .dlc-grid{grid-template-columns:minmax(0,1fr)}}
  @media (prefers-reduced-motion:reduce){.ncx-dlc *{transition:none!important}}
`
