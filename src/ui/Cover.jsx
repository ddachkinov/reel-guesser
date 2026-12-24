import { useEffect, useRef } from 'react'
import { geoOrthographic, geoPath } from 'd3-geo'
import { ChevronUp } from './icons'

export function Cover({ atlas, active, ready, onStart }) {
  return (
    <div className="cover">
      <h1>Reel<br />Guesser</h1>
      <p>One photo. One tap on the globe. How close can you get?</p>
      <SpinningGlobe atlas={atlas} active={active} />
      <button className="swipe" onClick={onStart} disabled={!ready}>
        <ChevronUp /> {ready ? 'Swipe up to play' : 'Loading the world…'}
      </button>
    </div>
  )
}

function SpinningGlobe({ atlas, active }) {
  const canvas = useRef(null)
  useEffect(() => {
    if (!atlas || !active) return
    const el = canvas.current
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const ratio = Math.min(2, devicePixelRatio)
    const size = el.clientWidth
    el.width = el.height = size * ratio
    const ctx = el.getContext('2d')
    ctx.scale(ratio, ratio)
    const projection = geoOrthographic().translate([size / 2, size / 2]).scale(size / 2 - 1)
    const path = geoPath(projection, ctx)
    let raf
    const draw = (now) => {
      projection.rotate([now / -90 - 10, -18])
      ctx.clearRect(0, 0, size, size)
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = '#a5dcf4'; ctx.fill()
      for (const country of atlas.land.features) {
        ctx.beginPath(); path(country); ctx.fillStyle = country.properties.color; ctx.fill()
      }
      ctx.beginPath(); path(atlas.borders); ctx.strokeStyle = '#10204a99'; ctx.lineWidth = 0.7; ctx.stroke()
      if (!still) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [atlas, active])
  return <canvas ref={canvas} className="cover-globe" aria-hidden="true" />
}
