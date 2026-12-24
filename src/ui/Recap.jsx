import { ROUNDS_PER_RECAP, TOP_STAKE } from '../game/rules'
import { ChevronUp } from './icons'

export function Recap({ block, state, countryOf }) {
  const rounds = Array.from({ length: ROUNDS_PER_RECAP }, (_, i) => block * ROUNDS_PER_RECAP + i)
  const points = rounds.map((r) => state.rounds[r]?.result?.points ?? 0)
  const sum = points.reduce((a, b) => a + b, 0)
  return (
    <div className="recap">
      <h2><strong>{sum.toLocaleString()}</strong> points from your last five</h2>
      <ol>
        {rounds.map((r, i) => {
          const country = countryOf(r)
          return (
            <li key={r}>
              <img src={country.flag} alt="" />
              <span>{country.name}</span>
              <b>{points[i].toLocaleString()}</b>
              <i><i style={{ width: `${(points[i] / TOP_STAKE) * 100}%` }} /></i>
            </li>
          )
        })}
      </ol>
      <p className="swipe"><ChevronUp /> Swipe up to keep going</p>
    </div>
  )
}
