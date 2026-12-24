import { lazy, Suspense, useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { COUNTRIES } from '../data/countries'
import { countryIndex, freshRound, isMilestone, loadState, nextGlobePage, pageAt, reducer, saveState } from '../game/rules'
import { Cover } from './Cover'
import { ClueReel } from './ClueReel'
import { Recap } from './Recap'
import { Hud } from './Hud'

const GlobeStage = lazy(() => import('./GlobeStage'))

const SNAP = { type: 'spring', stiffness: 320, damping: 36, mass: 0.9 }
const HOLD_MS = 3400
const MILESTONE_HOLD_MS = 5200

export function Feed({ atlas, coarse }) {
  const [state, dispatch] = useReducer(reducer, null, loadState)
  const [seed] = useState(() => Math.floor(Math.random() * 1e9))
  const [page, setPage] = useState(0) // where the feed is heading
  const [settled, setSettled] = useState(0) // where it last came to rest
  const [brokenPhotos, setBrokenPhotos] = useState(() => new Set())
  const [menu, setMenu] = useState(false)
  const root = useRef(null)
  const tracks = useRef({})
  const gesture = useRef(null)
  const motionRef = useRef(null)
  const y = useMotionValue(0)
  const reduced = useReducedMotion()

  useEffect(() => saveState(state), [state])

  const countryOf = (round) => COUNTRIES[countryIndex(round, COUNTRIES.length, seed)]
  const current = pageAt(page)
  const round = state.rounds[current.round] ?? freshRound
  const answered = current.type === 'globe' && !!round.result
  const globePage = nextGlobePage(settled)
  const globeRound = pageAt(globePage).round

  const register = useCallback((id, track) => { tracks.current[id] = track }, [])

  const height = () => root.current.clientHeight

  const snapTo = useCallback((target, velocity = 0) => {
    motionRef.current?.stop()
    motionRef.current = animate(y, -target * root.current.clientHeight, {
      ...(reduced ? { duration: 0 } : { ...SNAP, velocity }),
      onComplete: () => setSettled(target),
    })
  }, [y, reduced])

  const canGo = useCallback((step) => {
    if (step > 0) return !!atlas && (current.type !== 'globe' || answered)
    // An answer is final, so the only way back is from an unanswered globe.
    return current.type === 'globe' && !answered
  }, [atlas, current.type, answered])

  const go = useCallback((step, velocity) => {
    const target = canGo(step) ? page + step : page
    setPage(target)
    snapTo(target, velocity)
  }, [canGo, page, snapTo])

  const goClue = useCallback((step) => {
    const count = tracks.current[current.round]?.count ?? 1
    const clue = round.clue + step
    if (clue >= count) return go(1)
    if (clue >= 0) dispatch({ type: 'clue', round: current.round, clue })
  }, [current.round, round.clue, go])

  // Keep the page in place when the phone rotates or browser bars collapse.
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      motionRef.current?.stop()
      y.set(-page * root.current.clientHeight)
      setSettled(page)
    })
    observer.observe(root.current)
    return () => observer.disconnect()
  }, [page, y])

  // After an answer: move on by itself, or nudge the feed to invite a swipe.
  const milestone = answered && isMilestone(round.result.streak)
  const atRest = settled === page
  const waiting = atRest && !menu && (answered || current.type === 'recap')
  const autoNext = waiting && answered && state.auto
  useEffect(() => {
    if (!waiting) return
    if (autoNext) {
      const timer = setTimeout(() => go(1), milestone ? MILESTONE_HOLD_MS : HOLD_MS)
      return () => clearTimeout(timer)
    }
    if (reduced) return
    const hop = () => {
      if (gesture.current) return
      const base = -page * root.current.clientHeight
      motionRef.current = animate(y, [base, base - 46, base, base - 18, base], { duration: 0.95, ease: 'easeInOut' })
    }
    const first = setTimeout(hop, 1800)
    const again = setInterval(hop, 4200)
    return () => { clearTimeout(first); clearInterval(again) }
  }, [waiting, autoNext, milestone, go, page, y, reduced])

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('button, input') && (e.key === ' ' || e.key === 'Enter')) return
      if (e.key === 'Escape') return setMenu(false)
      if (e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); go(1) }
      else if (e.key === 'ArrowUp') go(-1)
      else if (current.type === 'clues' && e.key === 'ArrowRight') goClue(1)
      else if (current.type === 'clues' && e.key === 'ArrowLeft') goClue(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, goClue, current.type])

  const wheelUntil = useRef(0)
  const onWheel = (e) => {
    if (e.target.closest('[data-owns-touch]')) return // zooms the globe
    if (e.timeStamp < wheelUntil.current || Math.max(Math.abs(e.deltaX), Math.abs(e.deltaY)) < 12) return
    wheelUntil.current = e.timeStamp + 650
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      if (current.type === 'clues') goClue(Math.sign(e.deltaX))
    } else go(Math.sign(e.deltaY))
  }

  const onPointerDown = (e) => {
    if (!e.isPrimary || e.button > 0 || e.target.closest('[data-owns-touch], .menu')) return
    if (menu) setMenu(false)
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: null, lastX: e.clientX, lastY: e.clientY, at: e.timeStamp, vx: 0, vy: 0, menu }
  }

  const onPointerMove = (e) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (!g.axis) {
      if (Math.hypot(dx, dy) < 8) return
      g.axis = Math.abs(dx) > Math.abs(dy) && current.type === 'clues' ? 'x' : 'y'
      root.current.setPointerCapture(e.pointerId)
      if (g.axis === 'y') {
        // Catch the feed mid-flight and carry on from where it is.
        motionRef.current?.stop()
        g.base = y.get()
        setSettled(page)
      }
    }
    const dt = Math.max(1, e.timeStamp - g.at)
    g.vx = 0.7 * ((e.clientX - g.lastX) / dt) * 1000 + 0.3 * g.vx
    g.vy = 0.7 * ((e.clientY - g.lastY) / dt) * 1000 + 0.3 * g.vy
    g.lastX = e.clientX
    g.lastY = e.clientY
    g.at = e.timeStamp
    if (g.axis === 'x') tracks.current[current.round]?.drag(dx)
    else y.set(g.base + (canGo(dy < 0 ? 1 : -1) ? dy : dy * 0.18))
  }

  const onPointerEnd = (e) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    gesture.current = null
    const cancelled = e.type === 'pointercancel'
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    // A pause before lifting means the finger was no longer flicking.
    const still = e.timeStamp - g.at > 90
    if (g.axis === 'y') {
      const vy = still ? 0 : g.vy
      const throwing = dy + vy * 0.18
      const step = !cancelled && Math.abs(throwing) > height() * 0.2 && Math.sign(throwing) === Math.sign(dy) ? -Math.sign(dy) : 0
      if (step) go(step, vy)
      else snapTo(page, vy)
    } else if (g.axis === 'x') {
      const track = tracks.current[current.round]
      const throwing = dx + (still ? 0 : g.vx) * 0.18
      const step = !cancelled && Math.abs(throwing) > root.current.clientWidth * 0.25 ? -Math.sign(throwing) : 0
      const clue = round.clue + step
      if (step && clue >= 0 && clue < track.count) dispatch({ type: 'clue', round: current.round, clue })
      else track.settle()
    } else if (!cancelled && !g.menu && current.type === 'clues' && !e.target.closest('button')) {
      const box = root.current.getBoundingClientRect()
      goClue((e.clientX - box.left) / box.width < 0.3 ? -1 : 1)
    }
  }

  const answer = useCallback((guess, km) => {
    navigator.vibrate?.(12)
    dispatch({ type: 'answer', round: globeRound, guess, km })
  }, [globeRound])

  const pages = []
  for (let n = Math.max(0, Math.min(page, settled) - 1); n <= Math.max(page, settled) + 2; n++) {
    const info = pageAt(n)
    if (info.type === 'globe') continue
    pages.push(
      <section key={n} className="page" style={{ top: `${n * 100}%` }} inert={n !== page}>
        {info.type === 'cover' && <Cover atlas={coarse} active={settled === 0} ready={!!atlas} onStart={() => go(1)} />}
        {info.type === 'clues' && (
          <ClueReel
            round={info.round}
            country={countryOf(info.round)}
            atlas={atlas}
            state={state.rounds[info.round] ?? freshRound}
            photoBroken={brokenPhotos.has(countryOf(info.round).id)}
            onPhotoError={() => setBrokenPhotos((old) => new Set(old).add(countryOf(info.round).id))}
            register={register}
            onAnswer={() => go(1)}
          />
        )}
        {info.type === 'recap' && <Recap block={info.block} state={state} countryOf={countryOf} />}
      </section>,
    )
  }

  return (
    <div
      ref={root}
      className="feed"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onWheel={onWheel}
    >
      <motion.div className="strip" style={{ y }}>
        {pages}
        {atlas && (
          <section className="page globe-page" style={{ top: `${globePage * 100}%` }} inert={page !== globePage}>
            <Suspense fallback={null}>
              <GlobeStage
                atlas={atlas}
                round={globeRound}
                country={countryOf(globeRound)}
                state={state.rounds[globeRound] ?? freshRound}
                milestone={milestone}
                autoNext={autoNext}
                holdMs={milestone ? MILESTONE_HOLD_MS : HOLD_MS}
                onAnswer={answer}
                onBack={() => go(-1)}
              />
            </Suspense>
          </section>
        )}
      </motion.div>
      {page > 0 && <Hud state={state} open={menu} onToggle={() => setMenu(!menu)} onAuto={() => dispatch({ type: 'auto' })} />}
    </div>
  )
}
