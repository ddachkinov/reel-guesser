import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Map as MapLibre, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { geoDistance, geoInterpolate } from 'd3-geo'
import { frameOf, measure } from '../game/atlas'
import { stakeFor } from '../game/rules'
import { ChevronDown, ChevronUp } from './icons'

setWorkerUrl(workerUrl)

const EMPTY = { type: 'FeatureCollection', features: [] }
const START = [12, 18] // same neutral view every round, so it gives nothing away
const OCEAN = '#a5dcf4'
const INK = '#10204a'
const ANSWER = '#e8262d'

// MapLibre's globe grows with latitude at a fixed zoom; this undoes that.
const zoomFor = (radiusPx, lat) =>
  Math.log2((radiusPx * 2 * Math.PI * Math.cos((lat * Math.PI) / 180)) / 512)

const homeRadius = (map) => {
  const { clientWidth: w, clientHeight: h } = map.getContainer()
  return Math.min(w * 0.47, h * 0.36)
}

const home = (map) => ({ center: START, zoom: zoomFor(homeRadius(map), START[1]), padding: { top: 0, bottom: 0, left: 0, right: 0 } })

function createMap(container, atlas) {
  return new MapLibre({
    container,
    attributionControl: false, // Natural Earth data is public domain
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    doubleClickZoom: false,
    boxZoom: false,
    keyboard: false,
    clickTolerance: 9, // a tap is final, so a small drag must not count
    center: START,
    zoom: 1,
    maxZoom: 6,
    canvasContextAttributes: { antialias: true },
    style: {
      version: 8,
      projection: { type: 'globe' },
      sources: {
        land: { type: 'geojson', data: atlas.drawable, tolerance: 0.2 },
        borders: { type: 'geojson', data: atlas.borders, tolerance: 0.2 },
        line: { type: 'geojson', data: EMPTY },
        pins: { type: 'geojson', data: EMPTY },
      },
      layers: [
        { id: 'ocean', type: 'background', paint: { 'background-color': OCEAN } },
        { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': ['get', 'color'], 'fill-antialias': true } },
        { id: 'borders', type: 'line', source: 'borders', paint: { 'line-color': INK, 'line-opacity': 0.55, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 5, 1.4] } },
        { id: 'line', type: 'line', source: 'line', layout: { 'line-cap': 'round' }, paint: { 'line-color': INK, 'line-width': 3.5 } },
        { id: 'pins', type: 'circle', source: 'pins', paint: { 'circle-radius': 8, 'circle-color': INK, 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } },
      ],
    },
  })
}

const pointFeature = (coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates } })

function clear(map) {
  map.stop()
  map.getSource('line').setData(EMPTY)
  map.getSource('pins').setData(EMPTY)
  map.setPaintProperty('land', 'fill-color', ['get', 'color'])
  map.setPaintProperty('land', 'fill-opacity', 1)
  map.jumpTo(home(map))
}

// Shows the answer, flies to frame it with the guess, and draws the gap.
function reveal(map, shape, result) {
  const isAnswer = ['==', ['id'], shape.id]
  map.setPaintProperty('land', 'fill-color', ['case', isAnswer, ANSWER, ['get', 'color']])
  map.setPaintProperty('land', 'fill-opacity', ['case', isAnswer, 1, 0.5])

  const frame = frameOf(shape)
  let center = frame.center
  let spread = frame.radius
  let nearest = null
  if (result.guess) {
    nearest = measure(shape, result.guess).nearest
    map.getSource('pins').setData(pointFeature(result.guess))
    const gap = geoDistance(result.guess, frame.center)
    center = geoInterpolate(result.guess, frame.center)(0.5)
    spread = Math.max(gap / 2 + 0.05, gap / 2 + frame.radius * 0.5, frame.radius)
  }
  const { clientWidth: w, clientHeight: h } = map.getContainer()
  const room = Math.min(w * 0.4, h * 0.24)
  const radius = Math.max(homeRadius(map) * 0.9, room / Math.sin(Math.min(spread, Math.PI / 2)))
  map.flyTo({
    center,
    zoom: Math.min(5, zoomFor(radius, center[1])),
    padding: { top: 40, bottom: h * 0.3, left: 0, right: 0 },
    duration: 1300,
    curve: 1.2,
  })

  if (!nearest || result.km === 0) return () => {}
  const at = geoInterpolate(result.guess, nearest)
  const begin = performance.now() + 350
  let raf
  const draw = (now) => {
    const t = Math.min(1, Math.max(0, (now - begin) / 850))
    const end = 1 - (1 - t) ** 3
    if (end > 0) {
      const coordinates = Array.from({ length: 65 }, (_, i) => at((i / 64) * end))
      // Keep longitudes continuous so the line can cross the date line.
      for (let i = 1; i < coordinates.length; i++) {
        while (coordinates[i][0] - coordinates[i - 1][0] > 180) coordinates[i][0] -= 360
        while (coordinates[i][0] - coordinates[i - 1][0] < -180) coordinates[i][0] += 360
      }
      map.getSource('line').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } })
    }
    if (t < 1) raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw)
  return () => cancelAnimationFrame(raf)
}

export default function GlobeStage({ atlas, round, country, state, milestone, autoNext, holdMs, onAnswer, onBack }) {
  const container = useRef(null)
  const mapRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [unsupported, setUnsupported] = useState(false)
  const { result } = state

  useEffect(() => {
    let map
    try {
      map = createMap(container.current, atlas)
    } catch {
      // Reported on the next frame, once this effect has finished.
      const raf = requestAnimationFrame(() => setUnsupported(true))
      return () => cancelAnimationFrame(raf)
    }
    map.touchZoomRotate.disableRotation()
    map.on('load', () => {
      map.setMinZoom(-1)
      map.jumpTo(home(map))
      setReady(true)
    })
    mapRef.current = map
    return () => {
      mapRef.current = null
      setReady(false)
      map.remove()
    }
  }, [atlas])

  // One globe serves the whole feed, wiped clean for every round.
  useEffect(() => {
    if (ready) clear(mapRef.current)
  }, [ready, round])

  useEffect(() => {
    if (!ready || result) return
    const map = mapRef.current
    const onClick = (e) => {
      // A tap on the sky unprojects to the horizon, so it doesn't map back.
      if (map.project(e.lngLat).dist(e.point) > 3) return
      const guess = [e.lngLat.wrap().lng, e.lngLat.lat]
      onAnswer(guess, measure(atlas.find(country.atlasId), guess).km)
    }
    map.on('click', onClick)
    return () => map.off('click', onClick)
  }, [ready, result, atlas, country.atlasId, onAnswer])

  useEffect(() => {
    if (ready && result) return reveal(mapRef.current, atlas.find(country.atlasId), result)
  }, [ready, result, atlas, country.atlasId])

  return (
    <div className="globe">
      <div className={`globe-canvas ${result ? 'done' : ''}`} data-owns-touch={result ? undefined : ''}>
        <div ref={container} />
      </div>

      {!result && (
        <>
          {/* The whole top strip belongs to the feed, so a swipe down goes back. */}
          <div className="globe-top"><button className="back" onClick={onBack}><ChevronDown /> Back to clues</button></div>
          <div className="globe-foot">
            {unsupported
              ? <p>This browser can’t draw the globe. Turn on hardware acceleration, or try another browser.</p>
              : !ready ? <p>Drawing the globe…</p>
              : <p><strong>Tap where it is</strong><br />Your first tap counts, for up to {stakeFor(state.seen).toLocaleString()} points</p>}
            <button onClick={() => onAnswer(null, null)}>No idea</button>
          </div>
        </>
      )}

      <AnimatePresence>
        {result && (
          <motion.div
            className="result"
            role="status"
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0 } }}
            transition={{ type: 'spring', stiffness: 260, damping: 28, delay: 0.55 }}
          >
            <img src={country.flag} alt="" />
            <div>
              <h2>{country.name}</h2>
              <p>{verdict(result)}</p>
            </div>
            <strong className="gain">+{result.points.toLocaleString()}</strong>
            {milestone && <p className="milestone">{result.streak} in a row within 1,000 km!</p>}
            <p className="next"><ChevronUp /> Swipe up for the next one</p>
            {autoNext && <i className="timer" style={{ animationDuration: `${holdMs}ms` }} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function verdict({ skipped, km }) {
  if (skipped) return 'Now you know'
  if (km === 0) return 'You hit it'
  return `${km.toLocaleString()} km from the border`
}
