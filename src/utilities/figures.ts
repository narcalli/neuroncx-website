/**
 * A figure from a customer's Facts strip as it is shown: a number on its own
 * gets its commas (1200 shows as 1,200, Indian grouping as elsewhere on the
 * site); a year, and any value with words or symbols in it, stays as typed.
 * Used by the customer page and the customer directory's featured card.
 */
export const figureValue = (value?: string | null): string => {
  const v = value?.trim() || ''
  if (!/^\d+(\.\d+)?$/.test(v) || /^(19|20)\d\d$/.test(v)) return v
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number(v))
}
