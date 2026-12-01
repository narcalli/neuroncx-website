'use client'

import React, { useCallback, useState } from 'react'
import Lightbox from 'yet-another-react-lightbox'
import Captions from 'yet-another-react-lightbox/plugins/captions'
import Counter from 'yet-another-react-lightbox/plugins/counter'
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails'

import 'yet-another-react-lightbox/styles.css'
import 'yet-another-react-lightbox/plugins/captions.css'
import 'yet-another-react-lightbox/plugins/counter.css'
import 'yet-another-react-lightbox/plugins/thumbnails.css'

import { useMotionLevel } from '@/motion/useMotionLevel'

/** One screen in a comparison table, in the order the table reads. */
export type GalleryImage = {
  /** The large file, stack1600 where it exists and large otherwise. */
  src: string
  width?: number | null
  height?: number | null
  /** The thumbnail for the strip along the bottom. */
  thumb?: string | null
  alt: string
  /** The row name, shown as a small uppercase line. Empty on a row name image. */
  eyebrow: string
  /** The column name, or the row name for an image on the row name itself. */
  title: string
  /** Never empty: the caption field, then the alt text, then the labels. */
  caption: string
}

type Props = {
  images: GalleryImage[]
  children: React.ReactNode
}

/**
 * The gallery for one comparison table, and the only client code the block
 * ships. Everything visible without it - the table, the thumbnails in the
 * cells, the control in the footer - is rendered on the server and handed in
 * as children, the same split as StackComparison/Toggle.tsx.
 *
 * Those server-rendered buttons carry data-cmp-shot with the image's place
 * in the table, and one listener here reads it, so a thumbnail opens the
 * gallery on its own image without being a client component itself. A
 * button fires a click from Enter and Space as well as the mouse, so the
 * keyboard needs nothing of its own, and the browser leaves focus on the
 * button, which is where the library puts it back when the gallery closes.
 */
export const ComparisonTableGallery: React.FC<Props> = ({ images, children }) => {
  const [index, setIndex] = useState(-1)
  const level = useMotionLevel()
  // At reduced or off the gallery still works; it just arrives and moves
  // without the fade and the slide. It is never switched off.
  const still = level === 'reduced' || level === 'off'

  const onActivate = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const hit = (event.target as HTMLElement | null)?.closest?.('[data-cmp-shot]')
      if (!hit) return
      const at = Number(hit.getAttribute('data-cmp-shot'))
      if (Number.isInteger(at) && at >= 0 && at < images.length) setIndex(at)
    },
    [images.length],
  )

  const slides = images.map((image) => ({
    src: image.src,
    alt: image.alt,
    ...(image.width ? { width: image.width } : {}),
    ...(image.height ? { height: image.height } : {}),
    ...(image.thumb ? { thumbnail: image.thumb } : {}),
    description: (
      <span className="cmp-lb-cap">
        {image.eyebrow ? <span className="cmp-lb-eb">{image.eyebrow}</span> : null}
        <span className="cmp-lb-ti">{image.title}</span>
        <span className="cmp-lb-cp">{image.caption}</span>
      </span>
    ),
  }))

  return (
    <div onClick={onActivate}>
      <style>{css}</style>
      {children}
      <Lightbox
        className="cmp-lb"
        open={index >= 0}
        index={index < 0 ? 0 : index}
        close={() => setIndex(-1)}
        slides={slides}
        plugins={[Captions, Counter, Thumbnails]}
        animation={still ? { fade: 0, swipe: 0, navigation: 0 } : undefined}
        carousel={{ finite: false, padding: 0 }}
        counter={{ separator: ' / ' }}
        captions={{ descriptionTextAlign: 'center', descriptionMaxLines: 6 }}
        thumbnails={{ position: 'bottom', width: 56, height: 35, border: 2, borderRadius: 5, gap: 7, padding: 0, imageFit: 'cover', vignette: false }}
        styles={{
          // Room under the image for the caption block, which the library
          // lays over the foot of the slide.
          slide: { padding: '8px 8px 104px' },
        }}
        render={{
          // The image sits in a white framed panel rather than floating on
          // the backdrop, which a light backdrop needs to read as a picture.
          slideContainer: ({ children: slide }) => <div className="cmp-lb-frame">{slide}</div>,
        }}
      />
    </div>
  )
}

/**
 * The library ships a dark gallery. Rather than carry both looks, its own
 * variables are reset here to the brand's light ones, so only one set of
 * rules is ever served. Everything is scoped to .cmp-lb, the class on this
 * gallery's root, so no other lightbox on the site is touched.
 */
const css = `
  .cmp-lb{
    /* The veil over the page, as a solid first so the translucent one and
       the no-blur fallback are both mixed from the same colour. */
    --cmp-lb-veil-solid:color-mix(in srgb, var(--ncx-ink) 7%, var(--ncx-paper));
    --cmp-lb-veil:color-mix(in srgb, var(--cmp-lb-veil-solid) 87%, transparent);
    /* The library paints its backdrop through this one, and a custom
       property cannot carry a filter, so the container is given the veil
       and the blur directly below and this is emptied to stop the two
       backgrounds stacking. */
    --yarl__color_backdrop:transparent;
    --yarl__container_background_color:transparent;
    --yarl__color_button:var(--ncx-ink);
    --yarl__color_button_active:var(--ncx-crimson-ink);
    --yarl__color_button_disabled:var(--ncx-faint);
    --yarl__button_background_color:var(--ncx-white);
    --yarl__button_border:1px solid var(--ncx-rule);
    --yarl__button_filter:none;
    --yarl__button_padding:9px;
    --yarl__icon_size:16px;
    --yarl__counter_color:var(--ncx-muted);
    --yarl__counter_filter:none;
    --yarl__counter_padding:18px 20px;
    --yarl__slide_captions_container_background:transparent;
    --yarl__slide_captions_container_padding:14px 20px 20px;
    --yarl__slide_description_color:var(--ncx-muted);
    --yarl__slide_description_text_align:center;
    --yarl__thumbnails_container_background_color:transparent;
    --yarl__thumbnails_container_padding:0 20px 18px;
    --yarl__thumbnails_thumbnail_background:var(--ncx-cloud);
    --yarl__thumbnails_thumbnail_border_color:transparent;
    --yarl__thumbnails_thumbnail_active_border_color:var(--ncx-teal);
  }
  /* The backdrop itself. The page behind is blurred rather than merely
     veiled, so nothing of it stays readable under the gallery.

     This has to sit on .cmp-lb, the root element, not on .yarl__container.
     .cmp-lb is the one thing here that is actually position:fixed with
     inset:0 against the real viewport; .yarl__container is not. With the
     Thumbnails plugin set to position:'bottom' (below), the library lays
     the root out as a flex column of [.yarl__container, the thumbnail
     strip], so .yarl__container is shrunk to leave room for the strip and
     stops short of the bottom of the screen. A blur painted there left a
     strip at the foot of every gallery, exactly the height of the
     thumbnails, showing the live page behind it with no blur at all. The
     root has no such sibling to share height with, so its background
     covers the strip and the slide alike.

     The blur is not animated: it is at full strength the moment the open
     class lands, and only the portal's opacity fades. Animating a
     backdrop-filter means the compositor re-blurs the whole page on every
     frame, which is where the stutter on a phone would come from. */
  .cmp-lb{background:var(--cmp-lb-veil);
    -webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}
  /* Without backdrop-filter there is no blur to hide the page, so the veil
     goes nearly opaque instead of leaving the content legible underneath. */
  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))){
    .cmp-lb{background:color-mix(in srgb, var(--cmp-lb-veil-solid) 98%, transparent)}
  }

  /* Round controls, dark on white, the shape the rest of the site uses. */
  .cmp-lb .yarl__button{border-radius:999px;box-shadow:var(--ncx-shadow);line-height:0}
  .cmp-lb .yarl__button:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}
  .cmp-lb .yarl__counter{font-family:var(--font-label),monospace;font-size:12px;letter-spacing:.04em;margin:0}

  /* The image in a white framed panel, lifted off the light backdrop. */
  .cmp-lb .cmp-lb-frame{display:flex;align-items:center;justify-content:center;
    max-width:min(780px,80vw);max-height:100%;margin:auto;padding:0;overflow:hidden;
    background:var(--ncx-white);border:1px solid var(--ncx-rule);border-radius:14px;
    /* A second, wider, softer layer under the usual lift: over a blurred
       field the panel needs more separation than a flat page asks for.
       --ncx-ink at 22% is the same colour as rgba(23,28,46,.22), kept as a
       token so the stylesheet stays free of written-out colours. */
    box-shadow:var(--ncx-lift), 0 30px 70px color-mix(in srgb, var(--ncx-ink) 22%, transparent)}
  .cmp-lb .cmp-lb-frame .yarl__slide_image{border-radius:13px}

  /* The caption block under the image: row name, column name, then the
     caption itself. The library clamps a description to three lines in a
     flex box, which would cut a stack of three lines down to one.

     Leave this container without a background. The end to end tests measured
     it at 900x600 with a caption at the full 120 characters: the library's
     own caption container starts about 14px above the bottom of the image
     panel, while the text inside it begins just below. The overlap is
     invisible only because the container is transparent, so giving it a
     background of any kind would paint a band across the foot of the image.
     See tests/e2e/comparisonImages.e2e.spec.ts, "the caption box at its
     longest", which asserts the text block clears the panel. */
  .cmp-lb .yarl__slide_description{display:block;-webkit-line-clamp:none}
  .cmp-lb .cmp-lb-cap{display:flex;flex-direction:column;align-items:center;gap:2px}
  .cmp-lb .cmp-lb-eb{font-family:var(--font-label),monospace;font-size:10.5px;letter-spacing:.07em;
    text-transform:uppercase;color:var(--ncx-faint)}
  .cmp-lb .cmp-lb-ti{font-family:var(--font-display),Arial,sans-serif;font-weight:500;font-size:15px;color:var(--ncx-ink)}
  .cmp-lb .cmp-lb-cp{font-size:13.5px;line-height:1.55;color:var(--ncx-muted);max-width:62ch}

  .cmp-lb .yarl__thumbnails_thumbnail{box-shadow:var(--ncx-shadow)}
  .cmp-lb .yarl__thumbnails_thumbnail:focus-visible{outline:2px solid var(--ncx-focus);outline-offset:2px}

  @media (max-width:640px){
    .cmp-lb .cmp-lb-frame{max-width:88vw}
  }
`
