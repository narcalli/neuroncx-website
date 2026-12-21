/**
 * Whether a block is the contact form in its split layout, which draws its
 * own panels edge to edge under the header like a hero: RenderBlocks sets it
 * flush, and PageView gives it the breadcrumbs, in their on-dark look.
 */
export const isSplitContact = (
  b: { blockType?: unknown; layout?: unknown } | null | undefined,
): boolean => b?.blockType === 'contactForm' && b?.layout === 'split'
