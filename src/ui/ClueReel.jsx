import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { animate, AnimatePresence, motion, useMotionValue } from 'motion/react'
import { LAND, outlinePath } from '../game/atlas'
import { stakeFor } from '../game/rules'
import { ChevronUp } from './icons'

const SLIDE = { type: 'spring', stiffness: 420, damping: 42 }

export function ClueReel({ round, country, atlas, state, photoBroken, onPhotoError, register, onAnswer }) {
  const frame = useRef(null)
  const x = useMotionValue(0)
  // A photo that can't load is dropped, so nobody pays points to get past it.
  const clues = photoBroken ? ['fact', 'outline'] : ['photo', 'fact', 'outline']
  const count = clues.length
  const { clue } = state

  const settle = useCallback(() => animate(x, -clue * frame.current.clientWidth, SLIDE), [x, clue])
  useLayoutEffect(() => {
    const motionControls = settle()
    return () => motionControls.stop()
  }, [settle])

  useEffect(() => {
    register(round, {
      count,
      settle,
      drag(dx) {
        const outside = (clue === 0 && dx > 0) || (clue === count - 1 && dx < 0)
        x.stop()
        x.set(-clue * frame.current.clientWidth + (outside ? dx * 0.2 : dx))
      },
    })
    return () => register(round, null)
  }, [register, round, count, clue, settle, x])

  const outline = useMemo(() => {
    const shape = atlas?.find(country.atlasId)
    return shape && outlinePath(shape, 320)
  }, [atlas, country.atlasId])

  const stake = stakeFor(state.seen)

  return (
    <div className="clues" ref={frame} style={{ '--card': LAND[round % 5], '--card-2': LAND[(round + 2) % 5] }}>
      <motion.div className="track" style={{ x }}>
        {clues.map((kind, i) => (
          <div key={kind} className={`clue ${kind}`} style={{ left: `${i * 100}%` }} aria-hidden={i !== clue}>
            {kind === 'photo' && (
              <>
                <img src={country.photo.src} alt="Photo clue of the mystery country" draggable="false" onError={onPhotoError} />
                <p className="credit">Photo: {country.photo.by} / Unsplash</p>
              </>
            )}
            {kind === 'fact' && <p className="statement">{country.fact}</p>}
            {kind === 'outline' && (
              <svg viewBox="0 0 320 320" role="img" aria-label="Outline of the mystery country">
                <path d={outline ?? ''} />
              </svg>
            )}
          </div>
        ))}
      </motion.div>

      <div className="segments" role="img" aria-label={`Clue ${clue + 1} of ${count}`}>
        {clues.map((kind, i) => <i key={kind} className={i <= clue ? 'on' : ''} />)}
      </div>

      <div className={`clue-foot on-${clues[clue]}`}>
        <div className="stake" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.strong key={stake} initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -26, opacity: 0 }}>
              {stake.toLocaleString()}
            </motion.strong>
          </AnimatePresence>
          <span>{state.seen < count ? 'points up for grabs. The next clue costs 150.' : 'points up for grabs'}</span>
        </div>
        <button className="swipe" onClick={onAnswer}>
          <ChevronUp /> Swipe up to answer
        </button>
      </div>
    </div>
  )
}
