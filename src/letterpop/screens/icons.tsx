// The game's icons, drawn as SVG (no emoji, rule).
export const Star = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 7 7 .6-5.3 4.7 1.7 7.2L12 17.8 5.6 21.5l1.7-7.2L2 9.6 9 9z" fill="#ffd54a" stroke="#8a5a00" strokeWidth="1.2" strokeLinejoin="round" /></svg>
)
export const Cup = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#ffd54a" stroke="#8a5a00" strokeWidth="1.2" strokeLinejoin="round" /><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" fill="none" stroke="#8a5a00" strokeWidth="1.4" /><path d="M12 13v4M8 21h8M9.5 17h5v4h-5z" fill="#ffd54a" stroke="#8a5a00" strokeWidth="1.2" strokeLinejoin="round" /></svg>
)
export const Speaker = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#6b4a1e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="#6b4a1e" /><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19 6a8.5 8.5 0 0 1 0 12" /></svg>
)
export const SlidersGlyph = () => (
  <g fill="none" stroke="#fff6d8" strokeWidth="3" strokeLinecap="round"><path d="M16 20h24M16 28h24M16 36h24" /><circle cx="22" cy="20" r="3.5" fill="#fff6d8" /><circle cx="34" cy="28" r="3.5" fill="#fff6d8" /><circle cx="26" cy="36" r="3.5" fill="#fff6d8" /></g>
)
/** the play triangle: always points right (rule) */
export const PlayTriangle = ({ size = 96 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" fill="#f2b632" stroke="#7a5200" strokeWidth="4" /><path d="M38 28l32 20-32 20z" fill="#fff6d8" stroke="#7a5200" strokeWidth="3" strokeLinejoin="round" /></svg>
)
