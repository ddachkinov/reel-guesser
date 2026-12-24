import { useCallback, useEffect, useState } from 'react'
import { MotionConfig } from 'motion/react'
import detailedUrl from 'world-atlas/countries-50m.json?url'
import coarseUrl from 'world-atlas/countries-110m.json?url'
import { buildAtlas } from './game/atlas'
import { Feed } from './ui/Feed'

const load = async (url) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Atlas request failed: ${response.status}`)
  return buildAtlas(await response.json())
}

export default function App() {
  const [atlas, setAtlas] = useState(null)
  const [coarse, setCoarse] = useState(null)
  const [failed, setFailed] = useState(false)

  const fetchAtlas = useCallback(() => {
    load(coarseUrl).then(setCoarse, () => {}) // only decorates the cover
    load(detailedUrl).then(setAtlas, () => setFailed(true))
  }, [])
  useEffect(fetchAtlas, [fetchAtlas])

  return (
    <MotionConfig reducedMotion="user">
      <main className="phone">
        <Feed atlas={atlas} coarse={coarse} />
        {failed && (
          <div className="failure" role="alert">
            <p>The world map didn’t load. Check your connection.</p>
            <button onClick={() => { setFailed(false); fetchAtlas() }}>Try again</button>
          </div>
        )}
      </main>
    </MotionConfig>
  )
}
