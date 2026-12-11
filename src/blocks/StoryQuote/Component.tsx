import Image from 'next/image'
import React from 'react'

import type { StoryQuoteBlock as StoryQuoteProps } from '@/payload-types'
import { pickMedia, type MediaValue } from '@/utilities/media'

/**
 * A pull quote inside a customer story. Only the quote is required: with no
 * person the role stands alone, and the photo is shown only when there is one.
 */
export const StoryQuoteBlock: React.FC<StoryQuoteProps> = ({ quote, person, role, photo }) => {
  const picture = pickMedia(photo as MediaValue)
  const who = [person?.trim(), role?.trim()].filter(Boolean)
  return (
    <figure className="ncx-story-quote not-prose">
      <style>{`
        .ncx-story-quote{margin:48px 0;padding:2px 0 2px 24px;border-left:2px solid var(--ncx-crimson)}
        .ncx-story-quote blockquote{margin:0;padding:0;border:0;font-style:normal}
        .ncx-story-quote blockquote p{margin:0;font-family:var(--font-display),Arial,sans-serif;font-weight:500;
          font-size:clamp(20px,2.1vw,24px);line-height:1.45;letter-spacing:-.01em;color:var(--ncx-ink)}
        .ncx-story-quote blockquote p::before,.ncx-story-quote blockquote p::after{content:none}
        .ncx-story-quote figcaption{display:flex;align-items:center;gap:12px;margin-top:16px;font-size:14px;color:var(--ncx-muted)}
        .ncx-story-quote figcaption img{width:40px;height:40px;border-radius:50%;object-fit:cover;margin:0;flex:none}
        .ncx-story-quote figcaption b{color:var(--ncx-ink);font-weight:600}
      `}</style>
      <blockquote>
        <p>&ldquo;{quote}&rdquo;</p>
      </blockquote>
      {who.length || picture ? (
        <figcaption>
          {picture ? (
            <Image
              src={picture.src}
              alt=""
              width={80}
              height={80}
              sizes="40px"
              unoptimized={picture.unoptimized}
            />
          ) : null}
          <span>
            {person?.trim() ? <b>{person.trim()}</b> : null}
            {person?.trim() && role?.trim() ? ', ' : null}
            {role?.trim() || null}
          </span>
        </figcaption>
      ) : null}
    </figure>
  )
}
