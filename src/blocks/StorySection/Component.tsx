import React from 'react'

import type { StorySectionBlock as StorySectionProps } from '@/payload-types'

/**
 * A section heading with an eyebrow, inside a customer story: the eyebrow,
 * then an H2. The anchor comes from the page (utilities/storyArticle.ts), so
 * the heading can be listed in "On this page".
 */
export const StorySectionBlock: React.FC<StorySectionProps & { anchorId?: string }> = ({
  eyebrow,
  heading,
  anchorId,
}) => (
  <div className="ncx-story-section">
    <style>{`
      .ncx-story-section__eyebrow{margin:0 0 14px;font-family:var(--font-label),monospace;font-size:13px;
        font-weight:400;line-height:1.4;letter-spacing:.06em;text-transform:uppercase;color:var(--ncx-crimson-ink)}
      .ncx-story-section h2{margin-top:0}
    `}</style>
    {eyebrow ? <p className="ncx-story-section__eyebrow">{eyebrow}</p> : null}
    <h2 id={anchorId}>{heading}</h2>
  </div>
)
