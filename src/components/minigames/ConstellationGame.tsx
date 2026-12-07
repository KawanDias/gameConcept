import { useState } from 'react'
import { storyData } from '../../data/storyData'

interface ConstellationGameProps {
  onComplete: () => void
}

export default function ConstellationGame({ onComplete }: ConstellationGameProps) {
  const [connected, setConnected] = useState<number[]>([])
  const [error, setError] = useState(false)
  const points = storyData.constellation.points
  const complete = connected.length === points.length
  const linePoints = connected.map((index) => `${points[index].x},${points[index].y}`)
  if (complete) linePoints.push(`${points[0].x},${points[0].y}`)
  const line = linePoints.join(' ')

  const connectStar = (index: number) => {
    if (complete || connected.includes(index)) return
    const expected = connected.length
    if (index !== expected) {
      setError(true)
      window.setTimeout(() => setError(false), 900)
      return
    }
    setConnected((current) => [...current, index])
  }

  return (
    <div className={`constellation-game ${complete ? 'sky-complete' : ''}`}>
      <div className="star-field">
        {Array.from({ length: 28 }, (_, index) => (
          <span key={index} className={`tiny-star tiny-star-${index % 5}`} style={{ left: `${(index * 37 + 9) % 96}%`, top: `${(index * 53 + 7) % 88}%` }}>✦</span>
        ))}
        <svg className="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {line && <polyline points={line} />}
          {complete && <path className="heart-glow" d="M50 82 C44 76 18 58 18 39 C18 23 37 17 50 34 C63 17 82 23 82 39 C82 58 56 76 50 82Z" />}
        </svg>
        {points.map((point, index) => (
          <button
            type="button"
            key={index}
            className={`constellation-star ${connected.includes(index) ? 'star-connected' : ''} ${connected.length === index ? 'star-next' : ''}`}
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            onClick={() => connectStar(index)}
            aria-label={storyData.constellation.starLabel.replace('{number}', String(index + 1))}
            disabled={complete}
          >
            {connected.includes(index) ? '✦' : '·'}
            <span>{index + 1}</span>
          </button>
        ))}
      </div>
      <div className="constellation-footer">
        <p className={error ? 'wrong-order' : ''}>{complete ? storyData.constellation.done : error ? storyData.constellation.wrongOrder : storyData.constellation.instruction}</p>
        <div className="star-progress"><span style={{ width: `${(connected.length / points.length) * 100}%` }} /></div>
        {complete && <button className="button button-gold" type="button" onClick={onComplete}>{storyData.constellation.claimLabel} <span>↗</span></button>}
      </div>
    </div>
  )
}
