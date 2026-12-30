// The helper cat: five poses (idle, happy, pounce, oops, drawing) in one common frame, so a swap needs no move. The cat
// faces left, so it stands at the right of the screen, as the balls drift on its left.
import { CAT_ASPECT, CATS, type Pose } from '../assets/images'

export function Cat({ pose, height, className = '', style }: { pose: Pose; height: number; className?: string; style?: React.CSSProperties }) {
  return (
    <img className={`lp-cat ${className}`.trim()} data-pose={pose} src={CATS[pose]} alt="" draggable={false}
      style={{ height, width: Math.round(height * CAT_ASPECT), ...style }} />
  )
}
