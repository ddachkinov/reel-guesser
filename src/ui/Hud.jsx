import { useEffect, useRef } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import { Dots } from './icons'

export function Hud({ state, open, onToggle, onAuto }) {
  return (
    <div className="hud">
      <Total value={state.total} />
      <button className="menu-button" onClick={onToggle} aria-expanded={open} aria-label="Settings and stats"><Dots /></button>
      {open && (
        <div className="menu">
          <label>
            <span>Continue automatically<small>{state.auto ? 'The next country comes up by itself' : 'Swipe up when you’re ready'}</small></span>
            <input id="auto" type="checkbox" role="switch" checked={state.auto} onChange={onAuto} />
          </label>
          <dl>
            <div><dt>Rounds played</dt><dd>{state.games.toLocaleString()}</dd></div>
            <div><dt>Streak within 1,000 km</dt><dd>{state.streak}</dd></div>
            <div><dt>Best streak</dt><dd>{state.best}</dd></div>
          </dl>
        </div>
      )}
    </div>
  )
}

function Total({ value }) {
  const el = useRef(null)
  const shown = useRef(value)
  const reduced = useReducedMotion()
  useEffect(() => {
    const controls = animate(shown.current, value, {
      duration: reduced ? 0 : 0.9,
      delay: shown.current === value || reduced ? 0 : 0.8,
      ease: 'easeOut',
      onUpdate: (v) => {
        shown.current = v
        el.current.textContent = Math.round(v).toLocaleString()
      },
    })
    return () => controls.stop()
  }, [value, reduced])
  return <output className="total" aria-label={`Total score ${value}`} ref={el} />
}
