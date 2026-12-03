import Image from 'next/image'
import React from 'react'

import type { ComparisonTableBlock as BlockProps, Media } from '@/payload-types'
import { SplitHeading } from '@/motion/SplitHeading'
import { Reveal } from '@/motion/Reveal'
import { ComparisonTableGallery } from '@/components/lazyClient'
import { ctaHref } from '@/utilities/ctaHref'
import { isPopulatedMedia, pickMedia } from '@/utilities/media'
import type { GalleryImage } from './Gallery'

type Props = BlockProps & {
  /**
   * h1 when this block opens a page that has no hero, so the page still has
   * its one main heading. Set by PageView, not by the editor.
   */
  headingLevel?: 'h1' | 'h2'
}

/**
 * The four corner strokes, so a thumbnail says it opens into something
 * rather than looking like a picture that happens to be there.
 */
const ExpandIcon = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
    <path
      d="M1 4V1h3M8 1h3v3M11 8v3H8M4 11H1V8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

type ImageRow = NonNullable<NonNullable<BlockProps['rows'][number]['labelImages']>[number]>

/** One thumbnail: where it sits in the table, and what to draw. */
type Shot = {
  /** Its place in the whole table, which is the gallery's index. */
  at: number
  src: string
  width: number
  height: number
  alt: string
  unoptimized: boolean
  /** "Bookings, carts and orders, NeuronCx", or just the row name. */
  where: string
}

/**
 * The large file to open in the gallery. The CMS refuses anything under
 * 1200px wide and the media library caps an original at 1600px, so almost
 * every image lands in that band: stack1600 where it was made, large
 * (1400) otherwise. xlarge and hero are both above the cap and so usually
 * do not exist, which is why neither is asked for.
 */
const bigSize = (media: Media): string =>
  media.sizes?.stack1600?.url ? 'stack1600' : 'large'

/**
 * Walks the table in reading order - each row's row name images first, then
 * that row's cells left to right - and builds the thumbnails to draw and
 * the gallery to open. The two share one index, so a thumbnail opens the
 * gallery on its own image rather than on the first in its cell.
 */
const readImages = (
  rows: BlockProps['rows'],
  columnLabels: string[],
): { shots: Map<string, Shot[]>; images: GalleryImage[] } => {
  const shots = new Map<string, Shot[]>()
  const images: GalleryImage[] = []

  const take = (entries: ImageRow[] | null | undefined, key: string, rowLabel: string, columnLabel: string | null) => {
    for (const entry of entries || []) {
      const media = entry?.media
      if (!isPopulatedMedia(media)) continue
      const thumb = pickMedia(media, 'thumbnail')
      const big = pickMedia(media, bigSize(media as Media))
      if (!thumb || !big) continue

      const where = columnLabel ? `${rowLabel}, ${columnLabel}` : rowLabel
      const at = images.length
      images.push({
        src: big.src,
        width: big.width,
        height: big.height,
        thumb: thumb.src,
        alt: thumb.alt,
        // A row name image has no column to name above its title.
        eyebrow: columnLabel ? rowLabel : '',
        title: columnLabel || rowLabel,
        // Never an empty caption area: the field, then the alt text, then
        // the labels the image was filed under.
        caption: entry.caption?.trim() || thumb.alt.trim() || where,
      })
      const list = shots.get(key) || []
      list.push({
        at,
        src: thumb.src,
        width: thumb.width || 300,
        height: thumb.height || 188,
        alt: thumb.alt,
        unoptimized: thumb.unoptimized,
        where,
      })
      shots.set(key, list)
    }
  }

  rows.forEach((row, ri) => {
    const rowLabel = row.label || ''
    take(row.labelImages, `r${ri}`, rowLabel, null)
    ;(row.cells || []).forEach((cell, ci) => {
      take(cell?.images, `r${ri}c${ci}`, rowLabel, columnLabels[ci] ?? '')
    })
  })

  return { shots, images }
}

/**
 * Comparison table: NeuronCx beside other types of system. A real table for
 * screen readers (a caption from the heading, column and row headers). One
 * column can be highlighted: a navy header over pale cells.
 *
 * Up to 24 rows, so above 720px the header row sticks under the site header
 * while the page scrolls past it. Below 720px the table scrolls sideways
 * instead, inside a labelled, focusable region, with the row label column
 * pinned on the left; a row label can wrap onto a second line there, same
 * as at full width. The two cannot both be on: the sideways scroll makes
 * the box a scroll container, and a sticky header inside a box that never
 * scrolls does not follow the page. See the stylesheet below.
 *
 * Any cell can carry up to three screens, and so can the row name itself.
 * They draw here as real images in the server HTML; the gallery that opens
 * them is the one piece of client code, and it is only rendered, and so
 * only fetched, when the table actually holds an image.
 *
 * The top-left corner is empty unless rowHeading is set, in which case it
 * becomes a proper column header (e.g. "Capability") instead of a blank cell.
 *
 * Opening a page with no hero, the heading is the page's h1 and is written
 * plainly rather than through SplitHeading, which holds a heading at opacity
 * 0 until it is scrolled to: right for a section heading, wrong for the one
 * heading the page is about. Same split as ContactForm.
 */
export const ComparisonTableBlock: React.FC<Props> = ({
  eyebrow,
  heading,
  intro,
  columns,
  rows,
  footnote,
  rowHeading,
  headingLevel = 'h2',
  cta,
}) => {
  const cols = (columns || []).filter((c) => c && c.label)
  const body = (rows || []).filter((r) => r && r.label)
  if (!cols.length || !body.length) return null
  // One highlighted column at most (the CMS refuses more); the first wins.
  const lit = cols.findIndex((c) => c.highlight)
  // Both halves or nothing: a label with no target, or a target the query
  // did not populate, is a button that goes nowhere.
  const ctaTo = ctaHref(cta)
  const ctaLabel = cta?.label?.trim()
  const ctaSolid = cta?.appearance === 'solid'

  const { shots, images } = readImages(
    body,
    cols.map((c) => c.label || ''),
  )

  /** The thumbnails for one cell, or nothing at all when it has none. */
  const drawShots = (key: string) => {
    const list = shots.get(key)
    if (!list?.length) return null
    return (
      <span className="cmp-shots">
        {list.map((shot) => (
          <button
            key={shot.at}
            type="button"
            className="cmp-shot"
            data-cmp-shot={shot.at}
            aria-label={`View screen ${shot.at + 1} of ${images.length}: ${shot.where}`}
          >
            <Image
              src={shot.src}
              width={shot.width}
              height={shot.height}
              alt={shot.alt}
              quality={100}
              unoptimized={shot.unoptimized}
            />
            <span className="cmp-shot-zoom">
              <ExpandIcon />
            </span>
          </button>
        ))}
      </span>
    )
  }

  /**
   * A cell's contents in a table that carries screens: a full height column
   * so the strip can be pushed to the foot of the row. A table with no
   * screens is left exactly as it was, down to the markup.
   */
  const cell = (children: React.ReactNode) =>
    images.length ? <div className="cmp-cell">{children}</div> : <>{children}</>

  const table = (
    <div className="cmp-scroll" role="region" aria-label={`${heading}: comparison table`} tabIndex={0}>
      <table {...(images.length ? { 'data-has-screens': 'true' } : {})}>
        <caption className="cmp-caption">{heading}</caption>
        <thead>
          <tr>
            {rowHeading ? (
              <th scope="col" className="cmp-corner">{rowHeading}</th>
            ) : (
              <td className="cmp-corner" />
            )}
            {cols.map((c, i) => (
              <th key={c.id || i} scope="col" className={i === lit ? 'is-lit' : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((r, ri) => (
            <tr key={r.id || ri}>
              <th scope="row">
                {cell(
                  <>
                    {r.label}
                    {drawShots(`r${ri}`)}
                  </>,
                )}
              </th>
              {cols.map((c, i) => {
                const text = r.cells?.[i]?.text || ''
                // A lone hyphen stands for nothing to report, not an
                // answer, so it reads better centered than hugging the
                // left edge the way a real sentence does.
                const isPlaceholder = text.trim() === '-'
                const className = [i === lit ? 'is-lit' : null, isPlaceholder ? 'is-placeholder' : null]
                  .filter(Boolean)
                  .join(' ') || undefined
                return (
                  <td key={c.id || i} className={className}>
                    {cell(
                      <>
                        {text}
                        {drawShots(`r${ri}c${i}`)}
                      </>,
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  // With no images the footer is the footnote on its own, exactly as it has
  // always been. The way out to the whole set only appears once there is
  // more than one screen to walk through.
  const viewAll = images.length > 1
  const footer =
    viewAll ? (
      <p className="cmp-foot">
        {footnote ? <span className="cmp-note">{footnote}</span> : null}
        <button type="button" className="cmp-viewall" data-cmp-shot={0}>
          View all {images.length} screens
        </button>
      </p>
    ) : footnote ? (
      <p className="cmp-note">{footnote}</p>
    ) : null

  const figure = (
    <>
      {table}
      {footer}
    </>
  )

  return (
    <section
      className={headingLevel === 'h1' ? 'ncx-cmp opens-page' : 'ncx-cmp'}
      style={{ '--cmp-cols': cols.length } as React.CSSProperties}
    >
      <style>{images.length ? css + screensCss : css}</style>
      <div className="ncx-container">
        {eyebrow ? <Reveal as="p" from="left" className="cmp-eyebrow">{eyebrow}</Reveal> : null}
        {headingLevel === 'h1' ? <h1>{heading}</h1> : <SplitHeading as="h2">{heading}</SplitHeading>}
        {intro ? <Reveal as="p" className="cmp-intro">{intro}</Reveal> : null}

        {ctaTo && ctaLabel ? (
          <Reveal as="p" className="cmp-cta-row">
            <a
              className={ctaSolid ? 'cmp-cta is-solid' : 'cmp-cta'}
              href={ctaTo}
              {...(cta?.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {ctaLabel}
            </a>
          </Reveal>
        ) : null}

        {images.length ? (
          <ComparisonTableGallery images={images}>{figure}</ComparisonTableGallery>
        ) : (
          figure
        )}
      </div>
    </section>
  )
}

const css = `
  .ncx-cmp{padding:clamp(56px,7vw,88px) 0;font-family:var(--font-body),Arial,sans-serif;color:var(--ncx-body)}
  /* Opening the page, there is nothing above to be separated from: the
     breadcrumbs already leave 44px under themselves, and the padding meant
     to hold this section off the one before it stacks on top of that as
     dead space. Trimmed to sit where a hero block would. */
  .ncx-cmp.opens-page{padding-top:clamp(16px,2vw,24px)}
  .ncx-cmp .cmp-eyebrow{font-family:var(--font-display),Arial,sans-serif;font-size:14px;color:var(--ncx-crimson-ink);margin:0 0 12px}
  /* h1 as well as h2: opening a page with no hero, this heading is the
     page's h1 and has to look exactly the same (see headingLevel above). */
  .ncx-cmp h2,.ncx-cmp h1{font-family:var(--font-display),Arial,sans-serif;font-weight:500;font-size:clamp(28px,3.4vw,38px);
    letter-spacing:-.03em;line-height:1.15;margin:0;max-width:var(--ncx-heading-max);color:var(--ncx-ink)}
  .ncx-cmp .cmp-intro{color:var(--ncx-muted);margin:14px 0 0;max-width:64ch;font-size:18px;line-height:1.6}
  /* overflow-x here also makes overflow-y compute to auto, which turns this
     box into a scroll container. That is what the sideways scroll below
     720px needs, but it also becomes the scrollport the sticky header
     resolves against, so the header is switched off it at wider widths. */
  /* The button under the intro, in either of the two looks the editor can
     pick. Outline is the quieter one, so it does not compete with the
     page's own call to action; solid is the same crimson as that one.
     44px tall either way, the size a finger can hit. */
  .ncx-cmp .cmp-cta-row{margin:24px 0 0}
  .ncx-cmp .cmp-cta{display:inline-flex;align-items:center;min-height:44px;padding:0 22px;border-radius:999px;
    font-family:var(--font-display),Arial,sans-serif;font-weight:500;font-size:15px;text-decoration:none;
    background:var(--ncx-white);color:var(--ncx-ink);border:1px solid var(--ncx-rule);
    transition:border-color .15s ease,background .15s ease}
  .ncx-cmp .cmp-cta:hover{border-color:var(--ncx-rule-strong);background:var(--ncx-paper)}
  .ncx-cmp .cmp-cta.is-solid{background:var(--ncx-crimson);color:var(--ncx-on-navy);border-color:var(--ncx-crimson)}
  .ncx-cmp .cmp-cta.is-solid:hover{background:var(--ncx-crimson-hover);border-color:var(--ncx-crimson-hover)}
  .ncx-cmp .cmp-cta:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}
  @media(prefers-reduced-motion:reduce){ .ncx-cmp .cmp-cta{transition:none} }

  .ncx-cmp .cmp-scroll{margin-top:40px;border:1px solid var(--ncx-rule);border-radius:var(--ncx-r-panel);
    background:var(--ncx-white);overflow-x:auto}
  .ncx-cmp .cmp-scroll:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}
  .ncx-cmp table{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed}
  .ncx-cmp .cmp-caption{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
  .ncx-cmp th,.ncx-cmp td{padding:16px 20px;text-align:left;vertical-align:top;border-bottom:1px solid var(--ncx-rule-soft)}
  .ncx-cmp tbody tr:last-child th,.ncx-cmp tbody tr:last-child td{border-bottom:0}
  /* The row label column: a quarter of the table, a little more with two columns. */
  .ncx-cmp .cmp-corner,.ncx-cmp th[scope="row"]{width:24%;background:var(--ncx-white)}
  .ncx-cmp thead th,.ncx-cmp .cmp-corner{border-bottom:1px solid var(--ncx-rule)}
  .ncx-cmp thead th,.ncx-cmp th.cmp-corner{font-family:var(--font-display),Arial,sans-serif;font-weight:600;font-size:15px;line-height:1.35;
    color:var(--ncx-ink);background:var(--ncx-white)}
  .ncx-cmp thead th.is-lit{background:var(--ncx-navy);color:var(--ncx-on-navy);border-bottom-color:var(--ncx-navy)}
  .ncx-cmp th[scope="row"]{font-family:var(--font-display),Arial,sans-serif;font-weight:500;font-size:15px;line-height:1.4;color:var(--ncx-ink)}
  .ncx-cmp td{font-size:15px;line-height:1.55;color:var(--ncx-body);background:var(--ncx-white)}
  .ncx-cmp td.is-lit{background:var(--ncx-paper)}
  /* A lone hyphen for nothing to report reads better centered than left
     aligned, which is right for a real sentence but leaves a single
     character looking stranded against the edge of the cell. Matched on
     the cell's own text, not its length, so a short real answer such as
     "Yes" or "$10" keeps the same alignment as every other cell. */
  .ncx-cmp td.is-placeholder{text-align:center}
  .ncx-cmp .cmp-note{margin:14px 0 0;font-size:14px;line-height:1.55;color:var(--ncx-muted);max-width:80ch}
  /* At 720px and up: the header row stays in view while the page scrolls
     past a table that can run to 24 rows.

     The scroll box gives up being a scroll container at this width, which
     it only needs below 720px. While it is one, it is also the scrollport
     the header sticks to, and because its height always equals its content
     it never scrolls: the header would just sit a fixed distance down the
     table, on top of the first rows, instead of following the page.

     top follows --ncx-nav-offset, which is how far down the window the site
     bar reaches at that moment (globals.css, Header/Component.client.tsx).
     The bar hides on the way down the page, so a fixed 64px would leave the
     row floating with a strip of table scrolling past above it; tracking the
     bar keeps the row against the top of the content either way.
     The corner cells round themselves because the box no longer clips
     them to its own rounded edge. */
  @media (min-width:720px){
    .ncx-cmp .cmp-scroll{overflow-x:visible}
    .ncx-cmp thead th,.ncx-cmp .cmp-corner{position:sticky;top:var(--ncx-nav-offset,64px);z-index:2}
    .ncx-cmp thead tr:first-child > :first-child{border-top-left-radius:var(--ncx-r-panel)}
    .ncx-cmp thead tr:first-child > :last-child{border-top-right-radius:var(--ncx-r-panel)}
    .ncx-cmp tbody tr:last-child > :first-child{border-bottom-left-radius:var(--ncx-r-panel)}
    .ncx-cmp tbody tr:last-child > :last-child{border-bottom-right-radius:var(--ncx-r-panel)}
  }
  /* Below 720px: the table keeps readable columns and scrolls sideways; the
     row labels stay pinned on the left, with a hairline to show the edge.
     A row label wraps rather than truncates, so a longer one runs to a
     second line instead of being cut off. */
  @media (max-width:719.98px){
    .ncx-cmp table{table-layout:auto;min-width:calc(150px + var(--cmp-cols) * 190px)}
    .ncx-cmp .cmp-corner,.ncx-cmp th[scope="row"]{position:sticky;left:0;z-index:1;width:150px;min-width:150px;
      box-shadow:1px 0 0 var(--ncx-rule)}
    .ncx-cmp th,.ncx-cmp td{padding:14px 16px}
  }
`

/**
 * Everything the screens bring with them, served only by a table that has
 * at least one. A table with no screens emits the stylesheet above and
 * nothing else, so it is byte for byte the CSS it had before any of this,
 * and it scrolls no further on a phone than it used to.
 */
const screensCss = `
  /* The footer once the table holds screens: the note on the left, the way
     into the whole set on the right, wrapping on a narrow screen. */
  .ncx-cmp .cmp-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:14px 0 0}
  .ncx-cmp .cmp-foot .cmp-note{margin:0}
  .ncx-cmp .cmp-viewall{font-family:var(--font-display),Arial,sans-serif;font-weight:500;font-size:14px;cursor:pointer;
    display:inline-flex;align-items:center;min-height:36px;padding:0 15px;border-radius:999px;white-space:nowrap;
    background:var(--ncx-white);color:var(--ncx-teal-ink);border:1px solid var(--ncx-rule);
    transition:border-color .15s ease,background .15s ease}
  .ncx-cmp .cmp-viewall:hover{border-color:var(--ncx-rule-strong);background:var(--ncx-paper)}
  .ncx-cmp .cmp-viewall:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:3px}

  /* The strip sits at the foot of the row, not straight under the cell's
     own text, so in a tall row every cell's screens line up with each other
     and with the last line of the tallest cell.

     height:1px on the cell is the standard way to make a table cell's
     height resolvable: a cell always grows to the row, so the 1px is only
     ever a floor, and it gives the wrapper inside something to take 100% of.
     The wrapper is then a column and the strip is pushed down by auto.

     Absolute positioning would do the same thing to the eye and be wrong:
     the cell would stop reserving height for the screens, and in a short
     row the text of the row below would run over them. */
  .ncx-cmp table[data-has-screens] tbody th,.ncx-cmp table[data-has-screens] tbody td{height:1px}
  /* A cell with no screens of its own still gets this column (every cell in
     a table that carries any screens does), and centering it vertically is
     what keeps a short answer, or a bare "-" for nothing to report, from
     reading as pinned to the top of a row that is tall because of other
     cells' screens or longer text.

     This is safe alongside the screens strip below: a flex item with its
     own margin-top:auto (.cmp-shots) always claims the row's free space
     before justify-content gets a say, so a cell that does carry screens
     keeps them at the foot of the row exactly as before. Only a cell with
     no strip, just text, is actually affected by the centering. */
  .ncx-cmp .cmp-cell{display:flex;flex-direction:column;justify-content:center;height:100%}

  /* Screens inside a cell: up to three, under the cell's own text. A cell
     with none draws nothing here and keeps the row's height. Each is its
     own button, so it opens the gallery on its own image.

     Three fixed tracks, always, however many screens a given cell actually
     has: the field itself caps a cell at three (cellImages, maxRows: 3), so
     one screen or two sit at the same size three would, in the first third
     of the row, rather than stretching to fill the space the way a flexed
     row would. A wide first column still gives every screen more room than
     a narrow value column does, since the tracks divide that cell's own
     width; what no longer varies is a screen's size within one cell merely
     because its neighbours are fewer. The floor stops a narrow column's
     third becoming unreadable, the ceiling stops a wide column's third
     blowing up past a sensible screen size. padding-top rather than margin
     so the gap above survives margin-top:auto. */
  .ncx-cmp .cmp-shots{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:auto;padding-top:10px}
  .ncx-cmp .cmp-shot{position:relative;display:block;justify-self:start;width:100%;min-width:40px;max-width:96px;
    aspect-ratio:16/10;padding:0;cursor:pointer;overflow:hidden;
    background:var(--ncx-cloud);border:1px solid var(--ncx-rule);border-radius:7px;box-shadow:var(--ncx-shadow);
    transition:transform .14s ease,box-shadow .14s ease,border-color .14s ease}
  .ncx-cmp .cmp-shot img{display:block;width:100%;height:100%;object-fit:cover}
  /* The corner chip that says a thumbnail opens. --ncx-ink at 72% is the
     same colour as rgba(23,28,46,.72), kept as a token so the stylesheet
     stays free of written-out colours. */
  .ncx-cmp .cmp-shot-zoom{position:absolute;right:3px;bottom:3px;width:17px;height:17px;border-radius:5px;
    display:flex;align-items:center;justify-content:center;pointer-events:none;
    background:color-mix(in srgb, var(--ncx-ink) 72%, transparent);color:var(--ncx-on-navy)}
  .ncx-cmp .cmp-shot-zoom svg{display:block;width:9px;height:9px}
  /* Crimson is the interactive state here: the table is teal and grey, so
     teal would read as one more label rather than as something to press. */
  .ncx-cmp .cmp-shot:hover,.ncx-cmp .cmp-shot:focus-visible{transform:translateY(-2px);box-shadow:var(--ncx-lift);
    border-color:var(--ncx-crimson)}
  .ncx-cmp .cmp-shot:focus-visible{outline:2px solid var(--ncx-crimson);outline-offset:2px}
  @media(prefers-reduced-motion:reduce){
    .ncx-cmp .cmp-shot,.ncx-cmp .cmp-viewall{transition:none}
    .ncx-cmp .cmp-shot:hover,.ncx-cmp .cmp-shot:focus-visible{transform:none}
  }
  /* Three 44px screens and their gaps need about 170px of room on a phone
     before they crowd the text they sit under, so a table carrying them is
     a little wider than one that is all words. */
  @media (max-width:719.98px){
    .ncx-cmp table[data-has-screens]{min-width:calc(170px + var(--cmp-cols) * 200px)}
    .ncx-cmp table[data-has-screens] .cmp-corner,.ncx-cmp table[data-has-screens] th[scope="row"]{width:170px;min-width:170px}
    .ncx-cmp .cmp-shot{max-width:72px}
  }
`
