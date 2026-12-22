'use client'

import { useEffect } from 'react'

import { captureVisitSource } from '@/utilities/visitSource'

/**
 * Records where the visit came from (utilities/visitSource.ts). In the root
 * layout, which stays mounted while the visitor moves around the site, so this
 * runs once per full page load and never on in-site navigation.
 */
export const VisitSource = () => {
  useEffect(() => {
    captureVisitSource()
  }, [])
  return null
}
