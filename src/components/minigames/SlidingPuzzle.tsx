import { useEffect, useState } from 'react'
import { Eye, Shuffle } from 'lucide-react'
import { storyData } from '../../data/storyData'
import { resolvePublicAsset } from '../../utils/assets'

const GRID_SIZE = 3
const TILE_COUNT = GRID_SIZE * GRID_SIZE
const solved = Array.from({ length: TILE_COUNT }, (_, index) => index + 1)

function getTileBackgroundPosition(tile: number): string {
  const column = (tile - 1) % GRID_SIZE
  const row = Math.floor((tile - 1) / GRID_SIZE)
  const position = (index: number) => `${(index / (GRID_SIZE - 1)) * 100}%`
  return `${position(column)} ${position(row)}`
}

function shuffledBoard(): number[] {
  const board = [...solved]
  for (let index = TILE_COUNT - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const tile = board[index]
    board[index] = board[swapIndex]
    board[swapIndex] = tile
  }
  if (board.every((tile, index) => tile === solved[index])) [board[0], board[1]] = [board[1], board[0]]
  return board
}

interface SlidingPuzzleProps {
  onComplete: () => void
}

export default function SlidingPuzzle({ onComplete }: SlidingPuzzleProps) {
  const [tiles, setTiles] = useState<number[]>(shuffledBoard)
  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [imageAspectRatio, setImageAspectRatio] = useState(1.3)
  const [imageError, setImageError] = useState(false)
  const complete = tiles.every((tile, index) => tile === solved[index])
  const image = resolvePublicAsset(storyData.puzzle.imageUrl)

  useEffect(() => {
    if (!image) return
    let active = true
    setImageError(false)
    const photo = new Image()
    photo.onload = () => {
      if (active) setImageAspectRatio(photo.naturalWidth / photo.naturalHeight)
    }
    photo.onerror = () => {
      if (active) setImageError(true)
    }
    photo.src = image
    return () => { active = false }
  }, [image])

  const shuffle = () => {
    setTiles(shuffledBoard())
    setSelectedTileIndex(null)
    setMoves(0)
  }

  const moveTile = (index: number) => {
    if (complete) return
    if (selectedTileIndex === null) {
      setSelectedTileIndex(index)
      return
    }
    if (selectedTileIndex === index) {
      setSelectedTileIndex(null)
      return
    }

    const next = [...tiles]
    const tile = next[selectedTileIndex]
    next[selectedTileIndex] = next[index]
    next[index] = tile
    setTiles(next)
    setMoves((count) => count + 1)
    setSelectedTileIndex(null)
  }

  return (
    <div className="puzzle-layout">
      <div className="puzzle-board" aria-label={storyData.puzzle.boardLabel} style={{ aspectRatio: image && !imageError ? imageAspectRatio : 1 }}>
        {tiles.map((tile, index) => (
          <button
            type="button"
            key={tile}
            className={`puzzle-tile ${selectedTileIndex === index ? 'tile-selected' : ''} ${complete ? 'tile-solved' : ''}`}
            onClick={() => moveTile(index)}
            aria-label={storyData.puzzle.moveTileLabel.replace('{number}', String(tile))}
            aria-pressed={selectedTileIndex === index}
            style={{
              backgroundImage: image && !imageError
                ? `url("${image}")`
                : 'linear-gradient(180deg, transparent 52%, rgba(16,28,47,.38) 52%), radial-gradient(ellipse at 70% 22%, #ffe6aa 0 8%, transparent 9%), linear-gradient(155deg, #a8bcc2 0%, #708b99 43%, #c1a17f 44%, #7a6578 100%)',
              backgroundSize: `${GRID_SIZE * 100}% ${GRID_SIZE * 100}%`,
              backgroundPosition: getTileBackgroundPosition(tile),
            }}
          >
            {(!image || imageError) && <><span className="tile-glint">✦</span><span className="tile-number">{tile}</span></>}
          </button>
        ))}
        {showHint && (
          <div className="puzzle-hint">
            {image && !imageError
              ? <img src={image} alt={storyData.ui.placeholderImageAlt} />
              : imageError
                ? <div className="hint-placeholder puzzle-image-error">{storyData.puzzle.imageLoadError}</div>
                : <div className="hint-placeholder">{storyData.puzzle.placeholderEmoji}<span>{storyData.puzzle.placeholderLabel}</span></div>}
            <button type="button" aria-label={storyData.puzzle.closeHint} onClick={() => setShowHint(false)}>×</button>
          </div>
        )}
      </div>
      <div className="puzzle-controls">
        <div className="puzzle-stat"><span className="eyebrow">{storyData.puzzle.progressEyebrow}</span><strong>{moves.toString().padStart(2, '0')} <small>{storyData.puzzle.movesLabel}</small></strong></div>
        <p>{storyData.puzzle.instructions}</p>
        <div className="puzzle-buttons">
          <button className="button button-quiet" type="button" onClick={() => setShowHint(true)}><Eye size={16} /> {storyData.puzzle.hintLabel}</button>
          <button className="button button-quiet" type="button" onClick={shuffle}><Shuffle size={16} /> {storyData.puzzle.shuffleLabel}</button>
        </div>
        {imageError && <p className="puzzle-image-error" role="alert">{storyData.puzzle.imageLoadError}</p>}
        {complete && <div className="puzzle-success"><span>✦</span><div><b>{storyData.puzzle.successTitle}</b><small>{storyData.puzzle.successCaption}</small></div></div>}
        {complete && <button className="button button-gold claim-button" type="button" onClick={onComplete}>{storyData.puzzle.claimLabel} <span>↗</span></button>}
      </div>
    </div>
  )
}
