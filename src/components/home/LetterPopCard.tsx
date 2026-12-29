// The Letter Pop card, in Space Cat's card layout: the sky, the happy wizard cat, three orbs with letters (A, b, Sh) and the gold
// play button pointing right. Then what is learned. It reads no save: creating Letter Pop's store would write one.
import cat from '../../letterpop/assets/img/cat-happy.webp'
import orb from '../../spellquest/english/assets/img/s-orb.webp'
import bg from '../../spellquest/english/assets/img/bg-sky.webp'
import { PlayButton } from './PlayButton'

const LETTERPOP_HREF = () => `${import.meta.env.BASE_URL}letterpop/`
const LETTERPOP_LEARN = 'שמות האותיות באנגלית, אות גדולה ואות קטנה, וצירופים כמו SH ו-CH. המשחק מסדר את האותיות מהקלה לקשה ומתאים את עצמו לילד.'
/** the orbs, right to left (the card reads right to left): text, scale, lift (px) */
const ORBS: [string, number, number][] = [['A', 1, -12], ['b', 0.82, 12], ['Sh', 0.7, -2]]

export function LetterPopCard() {
  return (
    <div data-home-part="letterpop">
      <a className="home-sc home-lp" href={LETTERPOP_HREF()} aria-label="letter pop" data-card="letterpop"
        style={{ backgroundImage: `linear-gradient(90deg, #06231a99, #0b3a2c44 55%, #06231a99), url(${bg})` }}>
        <div className="home-sc-art" aria-hidden>
          <img className="home-sc-ship" style={{ transform: 'none' }} src={cat} alt="" draggable={false} />
        </div>
        <div className="home-sc-planets" aria-hidden>
          {ORBS.map(([t, z, y]) => (
            <div key={t} className="home-sc-planet" data-orb={t}
              style={{ width: `calc(${Math.round(z * 54)}px * var(--k))`, transform: `translateY(calc(${y}px * var(--k)))`, backgroundImage: `url(${orb})`, backgroundSize: '100% 100%', backgroundPosition: 'center' }}>
              <span data-num style={{ background: 'none', width: '100%', fontWeight: 700 }}>{t}</span>
            </div>
          ))}
        </div>
        <div className="home-pcol"><PlayButton theme="letterpop" /></div>
      </a>
      <p className="home-learn" data-learn="letterpop"><b>מה לומדים:</b> {LETTERPOP_LEARN}</p>
    </div>
  )
}
