// The layout follows the screen's shape (rule: Screen shape): a phone on its side gets the wide layout, as the tablet does;
// a phone held upright gets the portrait one. When the screen turns, the layout changes and the round stays.
import { useEffect, useState } from 'react'

export type Layout = 'wide' | 'portrait'
export const layoutFor = (w: number, h: number): Layout => (w >= h ? 'wide' : 'portrait')

export interface Viewport { w: number; h: number; layout: Layout }
const read = (): Viewport => ({ w: window.innerWidth, h: window.innerHeight, layout: layoutFor(window.innerWidth, window.innerHeight) })

export function useViewport(): Viewport {
  const [v, setV] = useState(read)
  useEffect(() => {
    const on = () => setV(read())
    window.addEventListener('resize', on)
    window.addEventListener('orientationchange', on)
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on) }
  }, [])
  return v
}
