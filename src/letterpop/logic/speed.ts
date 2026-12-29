// How fast the balls drift, in screen heights per second. The child never sees the change: a letter that is hard for him
// (a high predicted mistake rate) drifts slower, a letter that he knows drifts faster (rule: adapt the speed, hide it).
export const SPEED_MIN = 0.045
export const SPEED_MAX = 0.095
/** the draw modes drift slowly: he needs time to write */
export const DRAW_SPEED = 0.03

export function ballSpeed(predictedRate: number, writing = false): number {
  if (writing) return DRAW_SPEED
  const easy = 1 - Math.min(1, Math.max(0, predictedRate / 0.5))
  return SPEED_MIN + (SPEED_MAX - SPEED_MIN) * easy
}
