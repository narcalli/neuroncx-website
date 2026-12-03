import { execFileSync } from 'child_process'
import path from 'path'
import { expect, test, type Locator, type Page } from '@playwright/test'

/**
 * Screens in a comparison table, in a real browser: opening the gallery on
 * the right image, walking it with the keyboard, and what the browser does
 * and does not fetch. None of this is visible to a unit test, which renders
 * the server HTML and stops there.
 *
 * The page is /dev/comparison-fixture, which exists only under next dev
 * (see that route). Its screens come from the media library, seeded by
 * scripts/seed-comparison-images-fixture.ts in the CMS; if they are not
 * there yet this file runs that script once. Needs the site and the CMS
 * running.
 */

const BASE = process.env.E2E_BASE_URL || 'http://localhost:3000'
const FIXTURE = `${BASE}/dev/comparison-fixture`

/** Shot 0 is the row name screen, 1 to 3 the three in one cell, 6 the last. */
const TOTAL = 7
const THREE_IMAGE_CELL = [1, 2, 3]

test.beforeAll(async () => {
  const res = await fetch(FIXTURE)
  const html = await res.text()
  if (!html.includes('data-fixture-error')) return

  const repo = process.env.CMS_REPO || path.resolve(__dirname, '../../../neuroncx-cms')
  // eslint-disable-next-line no-console
  console.log(`Seeding the comparison table fixture from ${repo}`)
  execFileSync(
    'npx',
    ['cross-env', 'NODE_OPTIONS=--no-deprecation --import=tsx/esm', 'node', '--env-file=.env', 'scripts/seed-comparison-images-fixture.ts'],
    { cwd: repo, stdio: 'inherit', shell: process.platform === 'win32', timeout: 300_000 },
  )
  const again = await (await fetch(FIXTURE)).text()
  if (again.includes('data-fixture-error')) throw new Error('The fixture is still not seeded after running the seed script.')
})

const table = (page: Page): Locator => page.locator('[data-fixture-table="with-screens"]')
const shots = (page: Page): Locator => table(page).locator('button.cmp-shot')
const gallery = (page: Page): Locator => page.locator('.cmp-lb')
const counter = (page: Page): Locator => page.locator('.yarl__counter')
/**
 * The library keeps the neighbouring slides built and off to the side, so
 * every caption exists several times over. Only the one on the current
 * slide is the one being looked at.
 */
const current = (page: Page): Locator => page.locator('.yarl__slide_current')

/** Opens the fixture and waits for the table to be interactive. */
const openFixture = async (page: Page, query = '') => {
  await page.goto(`${FIXTURE}${query}`, { waitUntil: 'networkidle' })
  await expect(shots(page)).toHaveCount(TOTAL)
}

const closeGallery = async (page: Page) => {
  await page.keyboard.press('Escape')
  await expect(gallery(page)).toBeHidden()
}

test.describe('the gallery opens on the image that was clicked', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('the second screen in a three screen cell, not the first in that cell', async ({ page }) => {
    await openFixture(page)
    // The cell holds shots 1, 2 and 3; its second one is 2, so the counter
    // must read 3 of 7 and not 2 of 7.
    await shots(page).nth(THREE_IMAGE_CELL[1]).click()
    await expect(gallery(page)).toBeVisible()
    await expect(counter(page)).toHaveText(`3 / ${TOTAL}`)
    await closeGallery(page)
  })

  test('every screen in the table is reachable, in reading order', async ({ page }) => {
    await openFixture(page)
    await shots(page).first().click()
    await expect(counter(page)).toHaveText(`1 / ${TOTAL}`)
    // The row name screen comes first, then that row's cells left to right.
    await expect(current(page).locator('.cmp-lb-ti')).toHaveText('Enquiry and lead management')
    await expect(current(page).locator('.cmp-lb-eb')).toHaveCount(0)

    await page.keyboard.press('ArrowRight')
    await expect(counter(page)).toHaveText(`2 / ${TOTAL}`)
    await expect(current(page).locator('.cmp-lb-eb')).toHaveText('Enquiry and lead management')
    await expect(current(page).locator('.cmp-lb-ti')).toHaveText('NeuronCx')

    for (let i = 3; i <= TOTAL; i++) {
      await page.keyboard.press('ArrowRight')
      await expect(counter(page)).toHaveText(`${i} / ${TOTAL}`)
    }
    await closeGallery(page)
  })

  test('the way into the whole set opens at the first screen', async ({ page }) => {
    await openFixture(page)
    await table(page).locator('button.cmp-viewall').click()
    await expect(counter(page)).toHaveText(`1 / ${TOTAL}`)
    await closeGallery(page)
  })

  test('a caption with no caption field and no alt falls back to the row and column', async ({ page }) => {
    await openFixture(page)
    await shots(page).nth(5).click()
    await expect(current(page).locator('.cmp-lb-cp')).toHaveText('Bookings, carts and orders, NeuronCx')
    await closeGallery(page)
  })
})

test.describe('how the screens sit in the table', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  /**
   * A lone screen used to grow to fill its cell, up to the 96px ceiling.
   * It no longer does: it sits in the first of three fixed tracks, the same
   * width a third screen would have there, with the other two left empty.
   */
  test('a lone screen sits in one of three fixed tracks, not stretched to fill the cell', async ({ page }) => {
    await openFixture(page)
    const info = await page.evaluate(() => {
      const th = document.querySelector('[data-fixture-table="with-screens"] tbody th[scope="row"]')!
      const strip = th.querySelector('.cmp-shots') as HTMLElement
      const shots = Array.from(th.querySelectorAll('button.cmp-shot'))
      const cs = getComputedStyle(strip)
      return {
        shotCount: shots.length,
        shotWidth: Math.round(shots[0].getBoundingClientRect().width),
        // The browser's own resolved track list: proof that three equal
        // columns exist in the grid even though only one is occupied.
        columns: cs.gridTemplateColumns.split(' ').map((v) => Math.round(parseFloat(v))),
      }
    })
    expect(info.shotCount, 'this cell carries one screen').toBe(1)
    expect(info.columns, 'three equal tracks exist regardless of how many screens fill them').toHaveLength(3)
    expect(new Set(info.columns).size, 'all three tracks are the same width').toBe(1)
    // The one screen fills its track, same as a third screen would.
    expect(info.shotWidth, 'the screen matches the width of its track').toBe(info.columns[0])
    // Bounded by the same floor and ceiling as any screen, phone included.
    expect(info.shotWidth).toBeGreaterThanOrEqual(40)
    expect(info.shotWidth).toBeLessThanOrEqual(96)
  })

  /**
   * The point of the full height cell: in a row whose tallest cell is much
   * taller than the one holding the screens, the strip drops to the foot of
   * the row instead of floating straight under its own short line of text.
   */
  test('the strip falls to the foot of the row, not under the cell text', async ({ page }) => {
    await openFixture(page)
    const m = await page.evaluate(() => {
      const row = document.querySelector('[data-fixture-table="with-screens"] tbody tr')!
      const cells = Array.from(row.querySelectorAll('th,td'))
      const box = (e: Element) => e.getBoundingClientRect()
      const withStrips = cells.filter((c) => c.querySelector('.cmp-shots'))
      /** The bottom of a cell's own text, measured over the text node. */
      const textBottom = (c: Element) => {
        const node = Array.from(c.querySelector('.cmp-cell')!.childNodes).find(
          (n) => n.nodeType === 3 && (n.textContent || '').trim(),
        )!
        const r = document.createRange()
        r.selectNode(node)
        return r.getBoundingClientRect().bottom
      }
      // The cell whose text runs lowest is the one setting the row's
      // height; it needs no push. Every shorter one does.
      const tallest = withStrips.reduce((a, b) => (textBottom(a) > textBottom(b) ? a : b))
      return {
        rowBottom: box(row).bottom,
        padBottom: parseFloat(getComputedStyle(cells[0]).paddingBottom),
        stripBottoms: withStrips.map((c) => Math.round(box(c.querySelector('.cmp-shots')!).bottom)),
        // margin-top:auto resolves to the distance each strip was pushed.
        pushes: withStrips.map((c) => parseFloat(getComputedStyle(c.querySelector('.cmp-shots')!).marginTop)),
        tallestPush: parseFloat(getComputedStyle(tallest.querySelector('.cmp-shots')!).marginTop),
        count: withStrips.length,
      }
    })

    expect(m.count, 'the row has more than one cell carrying screens').toBeGreaterThan(1)
    // Every strip in the row ends on the same line as the others.
    expect(new Set(m.stripBottoms).size, 'the strips in a row line up with each other').toBe(1)
    // And that line is the foot of the row, inside its bottom padding.
    const foot = Math.round(m.rowBottom - m.padBottom)
    expect(Math.abs(m.stripBottoms[0] - foot), 'the strip sits at the row foot').toBeLessThanOrEqual(3)
    // The mechanism itself: the cell driving the row height needs no push,
    // and at least one shorter cell is pushed clear of its own text rather
    // than sitting straight under it.
    expect(m.tallestPush, 'the tallest cell needs no push').toBeLessThanOrEqual(1)
    expect(Math.max(...m.pushes), 'a shorter cell is pushed down to the row foot').toBeGreaterThan(5)
  })
})

test.describe('the keyboard', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  /** Puts keyboard focus on one thumbnail, however many tabs that takes. */
  const focusShot = async (page: Page, index: number) => {
    await shots(page).nth(index).focus()
    await expect(shots(page).nth(index)).toBeFocused()
  }

  test('Enter opens the gallery, and Space does too', async ({ page }) => {
    await openFixture(page)

    await focusShot(page, 2)
    await page.keyboard.press('Enter')
    await expect(gallery(page)).toBeVisible()
    await expect(counter(page)).toHaveText(`3 / ${TOTAL}`)
    await closeGallery(page)

    await focusShot(page, 2)
    await page.keyboard.press(' ')
    await expect(gallery(page)).toBeVisible()
    await expect(counter(page)).toHaveText(`3 / ${TOTAL}`)
    await closeGallery(page)
  })

  test('arrows move, Escape closes, and focus comes back to the thumbnail that opened it', async ({ page }) => {
    await openFixture(page)
    await focusShot(page, 2)
    await page.keyboard.press('Enter')
    await expect(counter(page)).toHaveText(`3 / ${TOTAL}`)

    await page.keyboard.press('ArrowRight')
    await expect(counter(page)).toHaveText(`4 / ${TOTAL}`)
    // One slide at a time: a second press mid animation is swallowed, so
    // each one waits for the slide it asked for.
    await page.keyboard.press('ArrowLeft')
    await expect(counter(page)).toHaveText(`3 / ${TOTAL}`)
    await page.keyboard.press('ArrowLeft')
    await expect(counter(page)).toHaveText(`2 / ${TOTAL}`)

    await page.keyboard.press('Escape')
    await expect(gallery(page)).toBeHidden()
    await expect(shots(page).nth(2)).toBeFocused()
  })
})

test.describe('the caption box at its longest', () => {
  for (const [width, height] of [
    [900, 600],
    [390, 700],
  ] as const) {
    test(`a 120 character caption neither clips nor covers the image at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await openFixture(page)
      // The last screen carries the 120 character caption.
      await shots(page).nth(6).click()
      await expect(gallery(page)).toBeVisible()

      const caption = current(page).locator('.cmp-lb-cp')
      await expect(caption).toHaveText(/^A caption at the full hundred and twenty characters/)
      expect(await caption.innerText()).toHaveLength(120)

      const frameBox = (await current(page).locator('.cmp-lb-frame').boundingBox())!
      // The written block, which is what a reader sees. The library's own
      // caption container is bigger than its text and has no background of
      // its own here, so it is the text block that must clear the image.
      const capBox = (await current(page).locator('.cmp-lb-cap').boundingBox())!

      // Below the image, not over it.
      expect(capBox.y, 'the caption block starts below the image panel').toBeGreaterThanOrEqual(frameBox.y + frameBox.height - 1)
      // Both fully on screen.
      expect(frameBox.y, 'the image panel starts inside the viewport').toBeGreaterThanOrEqual(0)
      expect(frameBox.y + frameBox.height).toBeLessThanOrEqual(height + 1)
      expect(capBox.y + capBox.height, 'the caption ends inside the viewport').toBeLessThanOrEqual(height + 1)
      // Nothing cut off: the box is as tall as the text inside it.
      const clipped = await caption.evaluate((el) => el.scrollHeight > el.clientHeight + 1)
      expect(clipped, 'the caption text is not clipped').toBe(false)

      await closeGallery(page)
    })
  }
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 700 } })

  test('three screens divide the cell, the table scrolls sideways and the row names stay pinned', async ({ page }) => {
    await openFixture(page)

    // The screens size themselves to the column now, so there is no fixed
    // width to assert. What has to hold is that three of them fit inside
    // their cell, stay readable, and come out the same as each other.
    const cell = await page.evaluate(() => {
      const td = Array.from(document.querySelectorAll('[data-fixture-table="with-screens"] tbody td')).find(
        (el) => el.querySelectorAll('button.cmp-shot').length === 3,
      )!
      const strip = td.querySelector('.cmp-shots') as HTMLElement
      return {
        widths: Array.from(td.querySelectorAll('button.cmp-shot')).map((s) => Math.round(s.getBoundingClientRect().width)),
        cellInner: Math.round(td.getBoundingClientRect().width) - 32, // 16px padding each side
        stripScrolls: strip.scrollWidth > strip.clientWidth + 1,
        rows: new Set(Array.from(td.querySelectorAll('button.cmp-shot')).map((s) => Math.round(s.getBoundingClientRect().y))).size,
      }
    })

    expect(cell.widths).toHaveLength(3)
    for (const w of cell.widths) {
      expect(w, 'a screen stays above the 40px floor').toBeGreaterThanOrEqual(40)
      expect(w, 'a screen stays under the 72px ceiling on a phone').toBeLessThanOrEqual(72)
    }
    expect(new Set(cell.widths).size, 'all three come out the same width').toBe(1)
    expect(cell.stripScrolls, 'the three fit inside the cell without overflowing').toBe(false)
    expect(cell.rows, 'the three sit on one line').toBe(1)

    const scroller = table(page).locator('.cmp-scroll')
    const sideways = await scroller.evaluate((el) => el.scrollWidth > el.clientWidth)
    expect(sideways, 'the table scrolls sideways at 390px').toBe(true)

    // The row name column holds its place while the rest moves under it.
    const label = table(page).locator('th[scope="row"]').first()
    const before = (await label.boundingBox())!.x
    await scroller.evaluate((el) => el.scrollTo({ left: 220, behavior: 'instant' }))
    await page.waitForTimeout(100)
    const after = (await label.boundingBox())!.x
    expect(Math.round(after), 'the pinned column does not move').toBe(Math.round(before))
  })

  test('a thumbnail in the pinned column still opens the gallery once the table is scrolled', async ({ page }) => {
    await openFixture(page)
    const scroller = table(page).locator('.cmp-scroll')
    await scroller.evaluate((el) => el.scrollTo({ left: 260, behavior: 'instant' }))
    await page.waitForTimeout(100)

    // Shot 0 lives in the row name cell, which is pinned on the left.
    await shots(page).first().click()
    await expect(gallery(page)).toBeVisible()
    await expect(counter(page)).toHaveText(`1 / ${TOTAL}`)
    await closeGallery(page)
  })

  /**
   * The strip does not scroll in the browser's sense. The library's own
   * container is overflow:hidden and it builds only a window of thumbnails
   * around the current one, sliding the track itself as the gallery moves.
   * What matters at this width is that the strip stays on screen, marks the
   * screen being looked at, and carries the gallery when one is picked.
   */
  test('the strip stays on screen, marks the current screen and moves the gallery', async ({ page }) => {
    await openFixture(page)
    await shots(page).first().click()
    await expect(gallery(page)).toBeVisible()

    const strip = page.locator('.yarl__thumbnails_track button.yarl__thumbnails_thumbnail')
    const shown = await strip.count()
    expect(shown, 'the strip builds a window of thumbnails around the current one').toBeGreaterThan(1)

    // The window wraps around, so which position holds the current screen
    // moves. Each thumbnail says which screen it is, so go by that.
    const active = page.locator('.yarl__thumbnails_track button.yarl__thumbnails_thumbnail_active')
    await expect(active).toHaveCount(1)
    await expect(active).toHaveAttribute('aria-label', `1 of ${TOTAL}`)

    // The strip stays inside the window rather than running off the side.
    const track = (await page.locator('.yarl__thumbnails_track').boundingBox())!
    expect(track.x).toBeGreaterThanOrEqual(0)
    expect(track.x + track.width).toBeLessThanOrEqual(390 + 1)

    // Picking another one from the strip moves the gallery, and the mark
    // follows rather than being left behind.
    await page.locator(`.yarl__thumbnails_track button[aria-label="2 of ${TOTAL}"]`).click()
    await expect(counter(page)).toHaveText(`2 / ${TOTAL}`)
    await expect(active).toHaveCount(1)
    await expect(active).toHaveAttribute('aria-label', `2 of ${TOTAL}`)
    await closeGallery(page)
  })
})

test.describe('the backdrop blur', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('blurs the page behind the gallery, and the veil is translucent not opaque', async ({ page }) => {
    await openFixture(page)
    await shots(page).first().click()
    await expect(gallery(page)).toBeVisible()

    const backdrop = await page.evaluate(() => {
      // .cmp-lb is the root: the one element here that is actually
      // position:fixed with inset:0 against the real viewport. See the
      // comment above the rule in Gallery.tsx for why the blur lives there
      // and not on .yarl__container.
      const el = document.querySelector('.cmp-lb') as HTMLElement
      const cs = getComputedStyle(el)
      const bg = cs.backgroundColor
      // backgroundColor can come back as rgb(), rgba() or the newer
      // color(srgb r g b / a) syntax depending on how it was mixed; read
      // the alpha out of whichever form the browser gives.
      const alphaMatch = bg.match(/\/\s*([\d.]+)\s*\)/) || bg.match(/,\s*([\d.]+)\s*\)$/)
      const alpha = alphaMatch ? parseFloat(alphaMatch[1]) : 1
      return {
        backdropFilter: cs.backdropFilter || (cs as unknown as { webkitBackdropFilter?: string }).webkitBackdropFilter || '',
        background: bg,
        alpha,
      }
    })

    expect(backdrop.backdropFilter, 'the root carries a blur filter').toContain('blur')
    expect(backdrop.alpha, 'the veil lets the blurred page show through, so it is not fully opaque').toBeLessThan(0.95)
    await closeGallery(page)
  })

  /**
   * Regression test for a real bug: the blur used to be painted on
   * .yarl__container, which the Thumbnails plugin (position:'bottom')
   * shrinks in a flex column to make room for the strip below it. That left
   * a gap at the foot of the viewport, exactly the height of the strip,
   * where the gallery drew no background and no blur at all, and the live
   * page showed through completely sharp. Confirmed live on
   * neuroncx.in/agent-console-vs-care-counselor-workspace before the fix.
   */
  test('the blurred backdrop covers the full viewport, leaving no sharp gap at the foot', async ({ page }) => {
    await openFixture(page)
    await shots(page).first().click()
    await expect(gallery(page)).toBeVisible()

    const coverage = await page.evaluate(() => {
      const portal = document.querySelector('.cmp-lb') as HTMLElement
      const rect = portal.getBoundingClientRect()
      return {
        gapAtBottom: window.innerHeight - rect.bottom,
        gapAtRight: window.innerWidth - rect.right,
        portalHeight: rect.height,
        viewportHeight: window.innerHeight,
      }
    })

    expect(coverage.portalHeight, 'the backdrop element spans the full viewport height').toBe(coverage.viewportHeight)
    expect(coverage.gapAtBottom, 'no gap at the foot where the thumbnail strip sits').toBe(0)
    expect(coverage.gapAtRight, 'no gap on the trailing edge either').toBe(0)
    await closeGallery(page)
  })

  test('deepens the image panel shadow with a second, wider layer', async ({ page }) => {
    await openFixture(page)
    await shots(page).first().click()
    await expect(gallery(page)).toBeVisible()

    const layers = await page.evaluate(() => {
      const shadow = getComputedStyle(document.querySelector('.cmp-lb-frame')!).boxShadow
      // Each layer is comma separated; a spread value appears as a fourth
      // number before the colour starts, so split on commas that are not
      // inside a colour function's own parentheses.
      return shadow.split(/,(?![^(]*\))/).map((s) => s.trim())
    })
    expect(layers.length, 'the lift and the new wide soft layer are both present').toBeGreaterThanOrEqual(2)
    const wide = layers.find((l) => /\b70px\b/.test(l))
    expect(wide, 'one layer carries the wider, softer spread over the blurred field').toBeTruthy()
  })

  /**
   * The spec asks the blur to be at full strength the instant the gallery
   * opens, with only opacity fading in. There is no transition or animation
   * property on backdrop-filter to assert zero on, since none was ever
   * added; what is checkable is that a freshly opened gallery already shows
   * the fully blurred state rather than ramping up to it.
   */
  test('the blur is immediate, not animated in', async ({ page }) => {
    await openFixture(page)
    await shots(page).first().click()
    // Read the filter as soon as the backdrop exists in the DOM, before any
    // fade transition would have finished, and confirm it is already at
    // full strength rather than mid ramp.
    await page.waitForSelector('.cmp-lb')
    const filterAtOpen = await page.evaluate(
      () => getComputedStyle(document.querySelector('.cmp-lb')!).backdropFilter,
    )
    expect(filterAtOpen).toContain('blur(16px)')
    await expect(gallery(page)).toBeVisible()
    await closeGallery(page)
  })
})

test.describe('the backdrop blur on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('still carries the blur, and opens and closes cleanly', async ({ page }) => {
    await openFixture(page)
    await shots(page).first().click()
    await expect(gallery(page)).toBeVisible()

    const check = await page.evaluate(() => {
      const portal = document.querySelector('.cmp-lb') as HTMLElement
      const rect = portal.getBoundingClientRect()
      return {
        backdropFilter: getComputedStyle(portal).backdropFilter,
        gapAtBottom: window.innerHeight - rect.bottom,
      }
    })
    expect(check.backdropFilter, 'the blur is not skipped at a phone width').toContain('blur')
    // The thumbnail strip this bug hid behind is tallest relative to the
    // viewport on a phone, so this is the width where a regression here
    // would show up first.
    expect(check.gapAtBottom, 'no sharp gap at the foot on a phone either').toBe(0)
    await closeGallery(page)

    // Visual judgement, not an assertion: opening and closing a few times at
    // this viewport, in this environment (Chromium via Playwright, no
    // throttling), showed no visible stutter or frame drop on either edge.
    // A real device, especially an older one, may render the 16px blur more
    // expensively; that cost is not something this test can measure.
    for (let i = 0; i < 3; i++) {
      await shots(page).nth(i % 2).click()
      await expect(gallery(page)).toBeVisible()
      await closeGallery(page)
    }
  })
})

test.describe('with motion off', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('the gallery still opens, and nothing fades or slides', async ({ page }) => {
    await openFixture(page, '?motion=off')
    await shots(page).first().click()
    await expect(gallery(page)).toBeVisible()
    await expect(counter(page)).toHaveText(`1 / ${TOTAL}`)

    const durations = await page.locator('.yarl__portal').evaluate((el) => {
      const style = getComputedStyle(el)
      return {
        fade: style.getPropertyValue('--yarl__fade_animation_duration').trim(),
        transition: style.transitionDuration,
      }
    })
    expect(durations.fade === '0ms' || durations.fade === '0s', `fade was ${durations.fade}`).toBe(true)
    expect(durations.transition).toBe('0s')

    // It still works: the arrows still move through the set.
    await page.keyboard.press('ArrowRight')
    await expect(counter(page)).toHaveText(`2 / ${TOTAL}`)
    await closeGallery(page)
  })
})

test.describe('what the browser fetches', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  /**
   * The large screens are the weight worth watching, and nothing fetches
   * one until the gallery is opened.
   *
   * The gallery's own script is a separate matter. Under next dev every
   * chunk the page can reach is served with it, so this cannot be seen
   * here; the build is where it shows, and there neither the gallery chunk
   * nor its stylesheet appears in any route manifest, so no route loads
   * either until the dynamic import runs. What is checkable in both is
   * that the gallery is not even built until the first click.
   */
  test('no gallery and no large screen until the first click, both after it', async ({ page }) => {
    const urls: string[] = []
    page.on('request', (r) => urls.push(r.url()))

    await openFixture(page)
    // Let anything the page wanted on its own settle first.
    await page.waitForTimeout(1500)

    const isLarge = (u: string) => /-(1400|1600)x\d+\./.test(u)

    expect(urls.filter(isLarge), 'no large screen before the first click').toEqual([])
    await expect(page.locator('.yarl__portal'), 'no gallery in the page before the first click').toHaveCount(0)

    await shots(page).nth(1).click()
    await expect(gallery(page)).toBeVisible()
    await expect(current(page).locator('.yarl__slide_image')).toBeVisible()
    await page.waitForTimeout(1000)

    expect(urls.filter(isLarge).length, 'a large screen is fetched once the gallery opens').toBeGreaterThan(0)
    // The one that was clicked, at the size the block asks for.
    expect(urls.some((u) => /cmp-fixture-two-1600x\d+\.webp/.test(u)), 'the clicked screen is fetched at stack1600').toBe(true)

    await closeGallery(page)
  })
})

test.describe('a table with no screens', () => {
  test.use({ viewport: { width: 390, height: 700 } })

  test('draws no thumbnails, no footer control, and keeps its old width', async ({ page }) => {
    await openFixture(page)
    const plain = page.locator('[data-fixture-table="no-screens"]')
    await expect(plain.locator('button.cmp-shot')).toHaveCount(0)
    await expect(plain.locator('button.cmp-viewall')).toHaveCount(0)
    await expect(plain.locator('table')).not.toHaveAttribute('data-has-screens', /.*/)

    // 150px + 3 columns * 190px, the width it had before screens existed.
    const minWidth = await plain.locator('table').evaluate((el) => getComputedStyle(el).minWidth)
    expect(minWidth).toBe('720px')
    const labelWidth = await plain
      .locator('th[scope="row"]')
      .first()
      .evaluate((el) => Math.round(el.getBoundingClientRect().width))
    expect(labelWidth).toBe(150)
  })
})
