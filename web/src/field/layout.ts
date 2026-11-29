import { PITCH } from './shapes/util'

// Viewport layout and the UOMi screen box. Kept out of chapterShapes so the chapter DOM can read the same numbers the
// field is built from without pulling every shape generator into the entry chunk.

export type View = { width: number; height: number }
/** halfH: half the visible height in world units, the vertical room a portrait layout may use. ppu: CSS px per world unit. */
export type Layout = { portrait: boolean; layoutWidth: number; spread: number; halfH: number; ppu: number }

const DOT_PX = 2.7 // target dot pitch in CSS px on small screens; finer than this aliases into moiré

/**
 * Layout from the viewport, never from the point count. Portrait screens get a 9-unit-wide layout (FieldPoints fits
 * that width instead of 16, so shapes are ~1.8x larger); the spread keeps the dot pitch near DOT_PX on small screens
 * and is 1 on desktop, so a degraded 60k desktop keeps its desktop detail.
 */
export function layoutFor({ width, height }: View): Layout {
  const portrait = height > width
  const layoutWidth = portrait ? 9 : 16
  const ppu = Math.min((0.9 * width) / layoutWidth, height / 10) // mirrors FieldPoints' fit (10 units tall)
  const spread = Math.min(2.8, Math.max(1, DOT_PX / (PITCH * ppu)))
  return { portrait, layoutWidth, spread, halfH: height / 2 / ppu, ppu }
}

/** What the canvas is drawn at: the layout viewport, narrower than innerWidth by the scrollbar gutter that html keeps reserved. */
export const viewSize = (): View => ({ width: document.body.clientWidth || window.innerWidth, height: window.innerHeight })

export const NAV_PX = 64

/** The recording is 780x1688; the plane keeps exactly that ratio, so nothing is cropped. */
export const SCREEN_ASPECT = 780 / 1688
/** Corner radius as a share of the plane's width: small enough that the app's corner content (back arrow, header) stays inside. */
export const SCREEN_RADIUS = 0.065

/** chapters.css's two-column pinned card (same numbers there); below it the title card is a poster, its text under the screen. */
const WIDE_MIN = { width: 1024, height: 600 }
export const WIDE = `(min-width: ${WIDE_MIN.width}px) and (min-height: ${WIDE_MIN.height}px)`
export const wideFor = ({ width, height }: View) => width >= WIDE_MIN.width && height >= WIDE_MIN.height

const WIDE_HEIGHT = 0.74 // wide: the plane's share of the viewport height
const COLUMN_X = 0.275 // wide: its centre as a share of the width, the middle of the free column left of the text
const COLUMN_W = 0.36 // wide: at most this share of the width, so it never reaches the text column
const NARROW_W = 0.6 // narrow: at most this share of the width, if the band above the text allows
const TOP_PX = 60 // narrow: the plane starts just under the nav strip, which is 60 tall
const GAP_PX = 10 // narrow: clear space between the plane and the text
const MIN_PX = 40

/** All in world units (1 unit = `ppu` px, see layoutFor): size, centre offset (right, up), corner radius, layout width. */
export type ScreenBox = { w: number; h: number; x: number; y: number; r: number; lw: number }
/** wide: the WIDE query matches. textTop: where the card's text starts, px from the top (narrow layouts put the plane above it). */
export type ScreenCtx = { wide: boolean; textTop?: number }

/**
 * Where the UOMi screen is, for both the field (its dotted plane) and the DOM (the recording on top of it).
 * shortcut: the text column is modelled as a share of the width (wide) and a measured text top (narrow); the e2e check
 * measures both against the real layout, 375 to 1920 wide.
 */
export function uomiScreen(view: View, { wide, textTop = view.height * 0.55 }: ScreenCtx): ScreenBox {
  const { layoutWidth, ppu } = layoutFor(view)
  let hPx: number
  let cx = 0 // px from the centre of the viewport, right
  let cy = 0 // px from the centre of the viewport, down
  if (wide) {
    hPx = Math.min(WIDE_HEIGHT * view.height, (COLUMN_W * view.width) / SCREEN_ASPECT)
    cx = (COLUMN_X - 0.5) * view.width
  } else {
    hPx = Math.max(MIN_PX, Math.min((NARROW_W * view.width) / SCREEN_ASPECT, textTop - GAP_PX - TOP_PX))
    cy = TOP_PX + hPx / 2 - view.height / 2
  }
  const w = (hPx * SCREEN_ASPECT) / ppu
  return { w, h: hPx / ppu, x: cx / ppu, y: -cy / ppu, r: SCREEN_RADIUS * w, lw: layoutWidth }
}

/** The screen box for this page right now: the viewport, the layout query and the card's text as laid out. */
export function screenNow(): ScreenBox {
  const text = document.querySelector<HTMLElement>('#uomi .card__body')
  return uomiScreen(viewSize(), { wide: matchMedia(WIDE).matches, textTop: text?.offsetTop || undefined })
}
