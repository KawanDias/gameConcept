import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { storyData } from '../../data/storyData'

type GameStatus = 'ready' | 'playing' | 'won' | 'lost'
interface FallingItem {
  x: number
  y: number
  speed: number
  icon: string
  good: boolean
}

interface CatchGameProps {
  onComplete: () => void
}

const WIDTH = 600
const HEIGHT = 340

function drawHeart(context: CanvasRenderingContext2D): void {
  context.beginPath()
  context.moveTo(0, 10)
  context.bezierCurveTo(-3, 7, -12, 1, -12, -5)
  context.bezierCurveTo(-12, -13, -2, -13, 0, -6)
  context.bezierCurveTo(3, -13, 12, -13, 12, -5)
  context.bezierCurveTo(12, 1, 3, 7, 0, 10)
  context.fillStyle = '#ff7899'
  context.fill()
  context.fillStyle = '#ffd7df'
  context.fillRect(-6, -8, 3, 3)
}

function drawStar(context: CanvasRenderingContext2D): void {
  context.beginPath()
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + point * Math.PI / 5
    const radius = point % 2 === 0 ? 13 : 6
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (point === 0) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.closePath()
  context.fillStyle = '#ffe27f'
  context.fill()
  context.strokeStyle = '#fff6cb'
  context.lineWidth = 1.5
  context.stroke()
}

function drawCoffee(context: CanvasRenderingContext2D): void {
  context.strokeStyle = '#f5e1b4'
  context.lineWidth = 2.5
  context.beginPath()
  context.arc(7, 1, 6, -Math.PI / 2, Math.PI / 2)
  context.stroke()
  context.fillStyle = '#fff0d1'
  context.fillRect(-9, -7, 15, 15)
  context.fillStyle = '#855944'
  context.fillRect(-7, -5, 11, 5)
  context.fillStyle = '#d6a86a'
  context.fillRect(-11, 9, 20, 3)
  context.strokeStyle = '#f7dca9'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(-4, -10)
  context.quadraticCurveTo(-8, -15, -3, -17)
  context.moveTo(3, -10)
  context.quadraticCurveTo(0, -14, 4, -17)
  context.stroke()
}

function drawBerry(context: CanvasRenderingContext2D): void {
  context.beginPath()
  context.moveTo(0, 12)
  context.bezierCurveTo(-4, 8, -12, 0, -9, -7)
  context.bezierCurveTo(-6, -13, 6, -13, 9, -7)
  context.bezierCurveTo(12, 0, 4, 8, 0, 12)
  context.fillStyle = '#ef7180'
  context.fill()
  context.fillStyle = '#86b777'
  context.beginPath()
  context.moveTo(-9, -8)
  context.lineTo(-4, -13)
  context.lineTo(0, -9)
  context.lineTo(4, -13)
  context.lineTo(9, -8)
  context.lineTo(3, -6)
  context.lineTo(0, -9)
  context.lineTo(-3, -6)
  context.closePath()
  context.fill()
  context.fillStyle = '#ffe8a0'
  const seeds: [number, number][] = [[-4, -3], [4, -2], [0, 3], [-3, 7], [5, 5]]
  for (const [x, y] of seeds) context.fillRect(x, y, 2, 2)
}

function drawSleepyFace(context: CanvasRenderingContext2D): void {
  context.fillStyle = '#f4c98e'
  context.beginPath()
  context.arc(0, 1, 11, 0, Math.PI * 2)
  context.fill()
  context.strokeStyle = '#72545a'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(-6, 0)
  context.lineTo(-3, 2)
  context.moveTo(3, 2)
  context.lineTo(6, 0)
  context.stroke()
  context.fillStyle = '#a35778'
  context.beginPath()
  context.arc(0, 6, 2, 0, Math.PI * 2)
  context.fill()
}

function drawCalendar(context: CanvasRenderingContext2D): void {
  context.fillStyle = '#fff0d5'
  context.fillRect(-10, -10, 20, 21)
  context.fillStyle = '#eb7e87'
  context.fillRect(-10, -10, 20, 7)
  context.fillStyle = '#fff8df'
  context.fillRect(-6, -12, 3, 6)
  context.fillRect(3, -12, 3, 6)
  context.fillStyle = '#bd7180'
  context.fillRect(-6, 1, 3, 3)
  context.fillRect(0, 1, 3, 3)
  context.fillRect(6, 1, 3, 3)
  context.fillRect(-6, 6, 3, 3)
}

function drawCar(context: CanvasRenderingContext2D): void {
  context.fillStyle = '#f18b76'
  context.fillRect(-13, -4, 26, 11)
  context.fillRect(-8, -10, 15, 8)
  context.fillStyle = '#b7d7da'
  context.fillRect(-5, -8, 6, 5)
  context.fillRect(3, -8, 4, 5)
  context.fillStyle = '#493e4a'
  context.beginPath()
  context.arc(-7, 7, 4, 0, Math.PI * 2)
  context.arc(8, 7, 4, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = '#f8df9b'
  context.fillRect(10, -1, 3, 3)
}

function drawFallingItem(context: CanvasRenderingContext2D, item: FallingItem): void {
  context.save()
  context.translate(item.x, item.y)
  context.shadowColor = item.good ? '#f5cb70' : '#f1849b'
  context.shadowBlur = 12
  context.fillStyle = item.good ? 'rgba(80,65,47,.96)' : 'rgba(74,43,56,.96)'
  context.strokeStyle = item.good ? '#ffe19a' : '#ffabb5'
  context.lineWidth = 2
  context.beginPath()
  context.arc(0, 0, 18, 0, Math.PI * 2)
  context.fill()
  context.stroke()
  context.shadowBlur = 0

  if (item.icon === '💖') drawHeart(context)
  else if (item.icon === '⭐') drawStar(context)
  else if (item.icon === '☕') drawCoffee(context)
  else if (item.icon === '🍓') drawBerry(context)
  else if (item.icon === '😴') drawSleepyFace(context)
  else if (item.icon === '📅') drawCalendar(context)
  else if (item.icon === '🚗') drawCar(context)
  else {
    context.font = 'bold 19px sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.lineWidth = 3
    context.strokeStyle = '#382f45'
    context.fillStyle = '#fff2bf'
    context.strokeText(item.icon, 0, 1)
    context.fillText(item.icon, 0, 1)
  }
  context.restore()
}

function drawCatcher(context: CanvasRenderingContext2D, x: number): void {
  const y = HEIGHT - 23
  context.save()
  context.translate(x, y)
  context.fillStyle = 'rgba(12,15,30,.38)'
  context.beginPath()
  context.ellipse(0, 13, 26, 6, 0, 0, Math.PI * 2)
  context.fill()

  context.fillStyle = '#6d4c43'
  context.fillRect(-10, -39, 20, 17)
  context.fillStyle = '#e9bb91'
  context.fillRect(-8, -38, 16, 15)
  context.fillStyle = '#62463d'
  context.fillRect(-10, -41, 20, 6)
  context.fillRect(-12, -36, 4, 9)
  context.fillRect(8, -36, 4, 9)
  context.fillStyle = '#473b3a'
  context.fillRect(-5, -31, 2, 2)
  context.fillRect(3, -31, 2, 2)
  context.fillStyle = '#e88f9d'
  context.fillRect(-1, -27, 3, 2)

  context.fillStyle = '#a47eb9'
  context.fillRect(-12, -22, 24, 14)
  context.fillStyle = '#d5b77c'
  context.fillRect(-18, -20, 5, 13)
  context.fillRect(13, -20, 5, 13)

  context.shadowColor = '#f2cb77'
  context.shadowBlur = 13
  context.fillStyle = '#d99b58'
  context.strokeStyle = '#ffe2a0'
  context.lineWidth = 3
  context.beginPath()
  context.moveTo(-19, -7)
  context.lineTo(19, -7)
  context.lineTo(15, 11)
  context.lineTo(-15, 11)
  context.closePath()
  context.fill()
  context.stroke()
  context.shadowBlur = 0
  context.strokeStyle = '#8a5a3d'
  context.lineWidth = 2
  for (const slatX of [-9, 0, 9]) {
    context.beginPath()
    context.moveTo(slatX, -5)
    context.lineTo(slatX * 0.8, 9)
    context.stroke()
  }
  context.strokeStyle = '#ffe8b3'
  context.lineWidth = 2
  context.beginPath()
  context.arc(0, -7, 14, Math.PI, 0)
  context.stroke()
  context.restore()
}

export default function CatchGame({ onComplete }: CatchGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const basketRef = useRef(WIDTH / 2)
  const pointerRef = useRef<number | null>(null)
  const keysRef = useRef({ left: false, right: false })
  const itemsRef = useRef<FallingItem[]>([])
  const lastFrameRef = useRef(0)
  const spawnRef = useRef(0)
  const startedAtRef = useRef(0)
  const displayedSecondsRef = useRef<number>(storyData.arcade.durationSeconds)
  const [status, setStatus] = useState<GameStatus>('ready')
  const [score, setScore] = useState(0)
  const [seconds, setSeconds] = useState<number>(storyData.arcade.durationSeconds)

  const start = () => {
    itemsRef.current = []
    basketRef.current = WIDTH / 2
    spawnRef.current = 0
    startedAtRef.current = Date.now()
    lastFrameRef.current = 0
    setScore(0)
    setSeconds(storyData.arcade.durationSeconds)
    displayedSecondsRef.current = storyData.arcade.durationSeconds
    setStatus('playing')
    canvasRef.current?.focus()
  }

  useEffect(() => {
    if (status !== 'playing') return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') keysRef.current.left = true
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') keysRef.current.right = true
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') keysRef.current.left = false
      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') keysRef.current.right = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    let frame = 0

    const draw = (time: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr)
        canvas.height = Math.round(rect.height * dpr)
      }
      context.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0)
      const delta = lastFrameRef.current ? Math.min((time - lastFrameRef.current) / 1000, 0.04) : 0
      lastFrameRef.current = time
      const elapsed = (Date.now() - startedAtRef.current) / 1000
      const remaining = Math.max(0, storyData.arcade.durationSeconds - Math.floor(elapsed))
      if (remaining !== displayedSecondsRef.current) {
        displayedSecondsRef.current = remaining
        setSeconds(remaining)
      }

      context.clearRect(0, 0, WIDTH, HEIGHT)
      const sky = context.createLinearGradient(0, 0, 0, HEIGHT)
      sky.addColorStop(0, '#232748')
      sky.addColorStop(0.7, '#1d203b')
      sky.addColorStop(1, '#25253a')
      context.fillStyle = sky
      context.fillRect(0, 0, WIDTH, HEIGHT)
      const aurora = context.createRadialGradient(WIDTH * 0.48, HEIGHT * 0.38, 8, WIDTH * 0.48, HEIGHT * 0.38, WIDTH * 0.7)
      aurora.addColorStop(0, 'rgba(143,111,174,.14)')
      aurora.addColorStop(1, 'rgba(143,111,174,0)')
      context.fillStyle = aurora
      context.fillRect(0, 0, WIDTH, HEIGHT)
      for (let i = 0; i < 44; i += 1) {
        const x = (i * 83 + 17) % WIDTH
        const y = (i * 47 + 13) % (HEIGHT - 52)
        const twinkle = 0.42 + (Math.sin(time / 330 + i) + 1) * 0.22
        context.globalAlpha = twinkle
        context.fillStyle = i % 5 === 0 ? '#ffe19a' : '#dfe9ff'
        context.fillRect(x, y, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2)
        if (i % 7 === 0) {
          context.fillRect(x - 3, y + 1, 8, 1)
          context.fillRect(x, y - 3, 1, 8)
        }
      }
      context.globalAlpha = 1
      context.fillStyle = 'rgba(15,18,33,.52)'
      context.fillRect(0, HEIGHT - 38, WIDTH, 38)
      context.fillStyle = 'rgba(242,211,143,.55)'
      context.fillRect(0, HEIGHT - 39, WIDTH, 2)
      context.fillStyle = 'rgba(242,211,143,.12)'
      for (let x = 0; x < WIDTH; x += 24) context.fillRect(x, HEIGHT - 37, 1, 36)

      if (pointerRef.current !== null) basketRef.current = pointerRef.current
      if (keysRef.current.left) basketRef.current -= 330 * delta
      if (keysRef.current.right) basketRef.current += 330 * delta
      basketRef.current = Math.max(30, Math.min(WIDTH - 30, basketRef.current))

      spawnRef.current += delta
      if (spawnRef.current > 0.5) {
        spawnRef.current = 0
        const isGood = Math.random() > 0.28
        const options = isGood ? storyData.arcade.goodItems : storyData.arcade.obstacles
        itemsRef.current.push({
          x: 24 + Math.random() * (WIDTH - 48),
          y: -16,
          speed: 105 + Math.random() * 75,
          icon: options[Math.floor(Math.random() * options.length)],
          good: isGood,
        })
      }

      itemsRef.current = itemsRef.current.filter((item) => {
        item.y += item.speed * delta
        if (item.y > HEIGHT - 48 && item.y < HEIGHT - 10 && Math.abs(item.x - basketRef.current) < 38) {
          if (item.good) setScore((old) => {
            const next = Math.min(storyData.arcade.targetScore, old + 1)
            if (next >= storyData.arcade.targetScore) setStatus('won')
            return next
          })
          else setScore((old) => Math.max(0, old - 1))
          return false
        }
        return item.y < HEIGHT + 20
      })

      itemsRef.current.forEach((item) => drawFallingItem(context, item))
      drawCatcher(context, basketRef.current)

      if (remaining === 0) setStatus((current) => current === 'playing' ? 'lost' : current)
      else frame = requestAnimationFrame(draw)
    }

    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      keysRef.current = { left: false, right: false }
    }
  }, [status])

  const setPointer = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    pointerRef.current = ((event.clientX - rect.left) / rect.width) * WIDTH
  }
  const hold = (side: 'left' | 'right', down: boolean) => {
    keysRef.current[side] = down
  }

  return (
    <div className="arcade-game">
      <div className="arcade-hud">
        <div><span className="eyebrow">{storyData.arcade.scoreLabel}</span><strong>{score.toString().padStart(2, '0')}<small> / {storyData.arcade.targetScore}</small></strong></div>
        <div className="arcade-timer"><span className="eyebrow">{storyData.arcade.timeLabel}</span><strong>00:{seconds.toString().padStart(2, '0')}</strong></div>
      </div>
      <canvas
        ref={canvasRef}
        className="arcade-canvas"
        width={WIDTH}
        height={HEIGHT}
        tabIndex={0}
        aria-label={storyData.ui.arcadeCanvasLabel}
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setPointer(event) }}
        onPointerMove={(event) => { if (event.buttons > 0) setPointer(event) }}
        onPointerUp={() => { pointerRef.current = null }}
        onPointerCancel={() => { pointerRef.current = null }}
      />
      {status === 'ready' && <div className="arcade-overlay"><span>✦</span><p>{storyData.arcade.instruction}</p><button className="button button-gold" type="button" onClick={start}>{storyData.ui.start} <span>↗</span></button></div>}
      {(status === 'won' || status === 'lost') && (
        <div className="arcade-overlay result-overlay">
          <span>{status === 'won' ? '🎉' : '🌱'}</span>
          <p>{status === 'won' ? storyData.arcade.winMessage : storyData.arcade.loseMessage}</p>
          {status === 'won'
            ? <button className="button button-gold" type="button" onClick={onComplete}>{storyData.arcade.claimLabel} <span>↗</span></button>
            : <button className="button button-quiet" type="button" onClick={start}>{storyData.arcade.retryLabel} ↻</button>}
        </div>
      )}
      <div className="arcade-controls">
        <button type="button" aria-label={storyData.ui.basketLeft} onPointerDown={() => hold('left', true)} onPointerUp={() => hold('left', false)} onPointerLeave={() => hold('left', false)}><ArrowLeft /></button>
        <span>{storyData.arcade.controlsHint}</span>
        <button type="button" aria-label={storyData.ui.basketRight} onPointerDown={() => hold('right', true)} onPointerUp={() => hold('right', false)} onPointerLeave={() => hold('right', false)}><ArrowRight /></button>
      </div>
    </div>
  )
}
