// The plate that hovers over the English box row (a tap lifts it; the demo drags it there) never covers the row.
import { describe, expect, it } from 'vitest'
import { PLATE_ASPECT } from '../Orb'
import { leadLegs } from '../DemoHand'
import { hoverPlate, ladderView, nextRungY, plateTop, plateYs, PLATE_W, LADDER_BOX_W, LADDER_PLATE_X, SLOT_L, BOX_ROW_W } from './Ladder'

describe('the hovering plate and the box row', () => {
  it('the hovering plate, and the demo plate on its way to it, are clear of the row, at every rung and size', () => {
    const ph = PLATE_W * PLATE_ASPECT
    for (const [w, h] of [[740, 360], [780, 360], [915, 412], [844, 390], [1024, 768], [1280, 800]] as const) {
      for (let rungs = 4; rungs <= 6; rungs++) for (let built = 1; built < rungs; built++) {
        const view = ladderView({ w, h })
        const hp = hoverPlate(view, built, rungs)
        const rowTop = nextRungY(built, rungs) - LADDER_BOX_W / 2
        const rowBottom = nextRungY(built, rungs) + LADDER_BOX_W / 2
        const at = `${w}x${h} ${built}/${rungs}`
        const fixY = plateYs(built, rungs, plateTop(view))[1]
        const top = hp.y - (hp.s * ph) / 2, bottom = hp.y + (hp.s * ph) / 2
        expect(bottom <= rowTop || top >= rowBottom, `${at}: plate ${top.toFixed(0)}..${bottom.toFixed(0)} on row ${rowTop}..${rowBottom}`).toBe(true)
        // on its way (the demo moves first in y, then in x) the plate never goes over the row
        const endX = SLOT_L + PLATE_W / 2
        for (let t = 0; t <= 1.0001; t += 0.02) {
          const l = leadLegs(t)
          const sc = 1 + (hp.s - 1) * t
          const cx = LADDER_PLATE_X + (endX - LADDER_PLATE_X) * l.x, cy = fixY + (hp.y - fixY) * l.y
          const overX = cx - (sc * PLATE_W) / 2 < SLOT_L + BOX_ROW_W
          const overY = cy + (sc * ph) / 2 > rowTop && cy - (sc * ph) / 2 < rowBottom
          expect(overX && overY, `${at} t=${t.toFixed(2)}: the plate is over the row on its way`).toBe(false)
        }
      }
    }
  })
})
