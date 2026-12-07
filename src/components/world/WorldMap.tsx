import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, KeyRound, Sparkles } from 'lucide-react'
import { places, storyData, type PoiId } from '../../data/storyData'
import { sound } from '../../utils/sound'

interface WorldMapProps {
  fragments: number[]
  onInteract: (id: PoiId | 'chest' | 'cabin') => void
  enabled: boolean
  preview?: boolean
}

interface Point {
  x: number
  y: number
}

type Facing = 'up' | 'down' | 'left' | 'right'
type Direction = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'w' | 'a' | 's' | 'd'
type Interactable = PoiId | 'chest' | 'cabin'

interface Player {
  x: number
  y: number
  facing: Facing
  moving: boolean
}

const TILE = 32
const COLUMNS = 64
const ROWS = 48
const WORLD_WIDTH = COLUMNS * TILE
const WORLD_HEIGHT = ROWS * TILE
const INTERACT_DISTANCE = 52
const farm = { x: 54, y: 39, width: 7, height: 5 }
const cabin = { x: 53, y: 6, width: 6, height: 4 }
const cabinPoint = { x: (cabin.x + 3) * TILE, y: (cabin.y + cabin.height + 0.5) * TILE }
const chestPoint = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 }
const initialPlayer: Player = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT * 0.87, facing: 'down', moving: false }
const directionVectors: Record<Direction, Point> = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 },
}

const poiPoints = places.map((place) => ({
  ...place,
  x: (place.mapPosition.x / 100) * WORLD_WIDTH,
  y: (place.mapPosition.y / 100) * WORLD_HEIGHT,
}))

function hash(x: number, y: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return value - Math.floor(value)
}

function tileKey(x: number, y: number): string {
  return `${x},${y}`
}

function isWaterTile(x: number, y: number): boolean {
  const lakes = [
    { x: 31, y: 7, radiusX: 5.2, radiusY: 3.1 },
    { x: 8, y: 39, radiusX: 3.8, radiusY: 2.7 },
  ]
  return lakes.some((lake) => {
    const dx = (x + 0.5 - lake.x) / lake.radiusX
    const dy = (y + 0.5 - lake.y) / lake.radiusY
    return dx * dx + dy * dy < 1
  })
}

function createRoadTiles(): Set<string> {
  const road = new Set<string>()
  const keyPoint = (point: Point) => ({ x: Math.floor(point.x / TILE), y: Math.floor(point.y / TILE) })
  const destinations = [
    ...poiPoints.map(keyPoint),
    keyPoint(initialPlayer),
    { x: farm.x + 3, y: farm.y - 1 },
    { x: cabin.x + 3, y: cabin.y + cabin.height + 1 },
  ]
  for (const destination of destinations) {
    let x = Math.floor(chestPoint.x / TILE)
    let y = Math.floor(chestPoint.y / TILE)
    const add = (tileX: number, tileY: number) => {
      road.add(tileKey(tileX, tileY))
      road.add(tileKey(tileX, tileY + 1))
    }
    while (x !== destination.x) {
      add(x, y)
      x += Math.sign(destination.x - x)
    }
    while (y !== destination.y) {
      add(x, y)
      y += Math.sign(destination.y - y)
    }
    add(destination.x, destination.y)
  }
  return road
}

const roadTiles = createRoadTiles()
const treeTiles: Point[] = []
for (let y = 2; y < ROWS - 2; y += 1) {
  for (let x = 2; x < COLUMNS - 2; x += 1) {
    const nearPoi = poiPoints.some((point) => Math.hypot(point.x / TILE - x, point.y / TILE - y) < 2.2)
    const nearChest = Math.hypot(chestPoint.x / TILE - x, chestPoint.y / TILE - y) < 2.8
    const nearFarm = x >= farm.x - 1 && x <= farm.x + farm.width && y >= farm.y - 1 && y <= farm.y + farm.height
    const nearCabin = x >= cabin.x - 1 && x <= cabin.x + cabin.width && y >= cabin.y - 1 && y <= cabin.y + cabin.height + 1
    if (
      hash(x, y) > 0.84 &&
      !roadTiles.has(tileKey(x, y)) &&
      !isWaterTile(x, y) &&
      !nearPoi &&
      !nearChest &&
      !nearFarm &&
      !nearCabin
    ) treeTiles.push({ x, y })
  }
}

const farmFenceSegments: { x: number; y: number; horizontal: boolean }[] = []
const farmFenceTiles = new Set<string>()
for (let x = farm.x; x < farm.x + farm.width; x += 1) {
  if (x !== farm.x + 3) {
    farmFenceSegments.push({ x, y: farm.y, horizontal: true })
    farmFenceTiles.add(tileKey(x, farm.y))
  }
  farmFenceSegments.push({ x, y: farm.y + farm.height - 1, horizontal: true })
  farmFenceTiles.add(tileKey(x, farm.y + farm.height - 1))
}
for (let y = farm.y + 1; y < farm.y + farm.height - 1; y += 1) {
  if (y !== farm.y + 2) {
    farmFenceSegments.push({ x: farm.x, y, horizontal: false })
    farmFenceTiles.add(tileKey(farm.x, y))
  }
  farmFenceSegments.push({ x: farm.x + farm.width - 1, y, horizontal: false })
  farmFenceTiles.add(tileKey(farm.x + farm.width - 1, y))
}

function nearbyTarget(point: Point): Interactable | null {
  let closest: { id: Interactable; distance: number } | null = null
  for (const place of poiPoints) {
    const distance = Math.hypot(point.x - place.x, point.y - place.y)
    if (distance < INTERACT_DISTANCE && (!closest || distance < closest.distance)) {
      closest = { id: place.id, distance }
    }
  }
  const chestDistance = Math.hypot(point.x - chestPoint.x, point.y - chestPoint.y)
  if (chestDistance < INTERACT_DISTANCE && (!closest || chestDistance < closest.distance)) {
    closest = { id: 'chest', distance: chestDistance }
  }
  const cabinDistance = Math.hypot(point.x - cabinPoint.x, point.y - cabinPoint.y)
  if (cabinDistance < INTERACT_DISTANCE && (!closest || cabinDistance < closest.distance)) {
    closest = { id: 'cabin', distance: cabinDistance }
  }
  return closest?.id ?? null
}

function drawGrass(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const road = roadTiles.has(tileKey(x, y))
  const shade = hash(x, y)
  if (road) {
    ctx.fillStyle = shade > 0.5 ? '#a98158' : '#9d7850'
    ctx.fillRect(x * TILE, y * TILE, TILE, TILE)
    ctx.fillStyle = 'rgba(230,194,139,.18)'
    ctx.fillRect(x * TILE + 5 + Math.floor(shade * 13), y * TILE + 8, 7, 2)
    ctx.fillRect(x * TILE + 8, y * TILE + 23 + Math.floor(shade * 4), 10, 2)
    ctx.fillStyle = 'rgba(72,58,47,.2)'
    ctx.fillRect(x * TILE + 2, y * TILE + 15, 3, 2)
    return
  }

  const flowerMeadow = x < COLUMNS / 2 && y >= ROWS / 2
  const goldenFields = x >= COLUMNS / 2 && y >= ROWS / 2
  const shadedWoods = x >= COLUMNS / 2 && y < ROWS / 2
  const grassBase = flowerMeadow
    ? (shade > 0.56 ? '#719b61' : '#789f68')
    : goldenFields
      ? (shade > 0.56 ? '#83a45f' : '#8aa866')
      : shadedWoods
        ? (shade > 0.56 ? '#5f8757' : '#668e5b')
        : (shade > 0.56 ? '#6d995c' : '#729d62')
  ctx.fillStyle = grassBase
  ctx.fillRect(x * TILE, y * TILE, TILE, TILE)
  ctx.fillStyle = shade > 0.73 ? (goldenFields ? '#9eb66a' : '#82a968') : (goldenFields ? '#78985a' : '#659253')
  ctx.fillRect(x * TILE + 3 + Math.floor(shade * 11), y * TILE + 5 + Math.floor(shade * 9), 3, 2)
  ctx.fillRect(x * TILE + 20, y * TILE + 20, 2, 3)

  const flowerThreshold = flowerMeadow ? 0.14 : 0.055
  if (shade < flowerThreshold) {
    const sway = Math.sin(time / 430 + x * 2 + y) * 1.4
    const flowerX = x * TILE + 8 + Math.floor(hash(x + 7, y) * 15) + sway
    const flowerY = y * TILE + 9 + Math.floor(hash(x, y + 3) * 13)
    const flowerColor = shade < flowerThreshold * 0.3 ? '#f2d27f' : shade < flowerThreshold * 0.65 ? '#f1b1bf' : '#f6edcc'
    ctx.fillStyle = '#426b46'
    ctx.fillRect(flowerX + 2, flowerY + 4, 2, 6)
    ctx.fillRect(flowerX - 1, flowerY + 6, 3, 2)
    ctx.fillStyle = flowerColor
    ctx.fillRect(flowerX, flowerY, 3, 3)
    ctx.fillRect(flowerX - 2, flowerY + 2, 2, 2)
    ctx.fillRect(flowerX + 3, flowerY + 2, 2, 2)
  }
}

function drawWater(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const px = x * TILE
  const py = y * TILE
  ctx.fillStyle = '#4f8990'
  ctx.fillRect(px, py, TILE, TILE)
  ctx.fillStyle = '#57969a'
  ctx.fillRect(px + 2, py + 3, TILE - 4, TILE - 6)
  const shimmer = Math.floor((time / 130 + x * 3 + y * 5) % 18)
  ctx.fillStyle = 'rgba(208,236,202,.48)'
  ctx.fillRect(px + shimmer, py + 9, 8, 2)
  ctx.fillRect(px + ((shimmer + 13) % 25), py + 22, 5, 2)
  ctx.fillStyle = 'rgba(32,90,94,.35)'
  ctx.fillRect(px + 4, py + 26, 13, 2)
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const px = x * TILE + 16
  const py = y * TILE + 21
  ctx.fillStyle = 'rgba(38,47,37,.28)'
  ctx.fillRect(px - 15, py + 3, 31, 8)
  ctx.fillStyle = '#73513a'
  ctx.fillRect(px - 4, py - 1, 8, 17)
  ctx.fillStyle = '#486744'
  ctx.fillRect(px - 15, py - 16, 30, 21)
  ctx.fillStyle = '#557d4c'
  ctx.fillRect(px - 19, py - 10, 38, 17)
  ctx.fillRect(px - 12, py - 22, 24, 10)
  ctx.fillStyle = '#6e9657'
  ctx.fillRect(px - 8, py - 19, 15, 4)
  ctx.fillRect(px - 14, py - 8, 11, 4)
  ctx.fillStyle = 'rgba(190,201,125,.42)'
  ctx.fillRect(px + 5, py - 15, 4, 3)
}

function drawCabin(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = 'rgba(38,48,36,.28)'
  ctx.fillRect(x + 16, y + 91, 163, 19)
  ctx.fillStyle = '#79563b'
  ctx.fillRect(x + 24, y + 27, 145, 71)
  ctx.fillStyle = '#b78251'
  ctx.fillRect(x + 29, y + 32, 135, 61)

  ctx.fillStyle = '#68452f'
  ctx.beginPath()
  ctx.moveTo(x + 11, y + 35)
  ctx.lineTo(x + 96, y - 10)
  ctx.lineTo(x + 181, y + 35)
  ctx.lineTo(x + 168, y + 45)
  ctx.lineTo(x + 96, y + 8)
  ctx.lineTo(x + 24, y + 45)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#9b6244'
  ctx.beginPath()
  ctx.moveTo(x + 20, y + 33)
  ctx.lineTo(x + 96, y - 6)
  ctx.lineTo(x + 172, y + 33)
  ctx.lineTo(x + 160, y + 38)
  ctx.lineTo(x + 96, y + 6)
  ctx.lineTo(x + 32, y + 38)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#e6c77e'
  ctx.fillRect(x + 42, y + 47, 27, 24)
  ctx.fillRect(x + 123, y + 47, 27, 24)
  ctx.fillStyle = '#527b77'
  ctx.fillRect(x + 46, y + 51, 19, 16)
  ctx.fillRect(x + 127, y + 51, 19, 16)
  ctx.fillStyle = '#d9bc79'
  ctx.fillRect(x + 54, y + 51, 3, 16)
  ctx.fillRect(x + 46, y + 57, 19, 3)
  ctx.fillRect(x + 135, y + 51, 3, 16)
  ctx.fillRect(x + 127, y + 57, 19, 3)

  ctx.fillStyle = '#634531'
  ctx.fillRect(x + 83, y + 61, 27, 37)
  ctx.fillStyle = '#c79a5e'
  ctx.fillRect(x + 87, y + 65, 19, 33)
  ctx.fillStyle = '#f1d78d'
  ctx.fillRect(x + 101, y + 80, 3, 3)
  ctx.fillStyle = '#74513a'
  ctx.fillRect(x + 139, y - 3, 12, 27)
  ctx.fillStyle = '#d5a267'
  ctx.fillRect(x + 136, y - 5, 18, 5)

  ctx.font = 'bold 8px "Courier New", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff0cf'
  ctx.fillText('CABANA', x + 96, y + 105)
}

function drawFarm(ctx: CanvasRenderingContext2D, time: number): void {
  const x = farm.x * TILE
  const y = farm.y * TILE
  const width = farm.width * TILE
  const height = farm.height * TILE
  ctx.fillStyle = 'rgba(48,55,35,.28)'
  ctx.fillRect(x + 9, y + 12, width - 18, height - 19)
  ctx.fillStyle = '#94724b'
  ctx.fillRect(x + TILE, y + TILE, width - TILE * 2, height - TILE * 2)

  for (let row = 0; row < 3; row += 1) {
    const rowY = y + TILE + 13 + row * 31
    ctx.fillStyle = '#755839'
    ctx.fillRect(x + TILE + 8, rowY + 9, width - TILE * 2 - 16, 5)
    for (let column = 0; column < 8; column += 1) {
      const cropX = x + TILE + 16 + column * 20
      const sway = Math.sin(time / 300 + row * 2 + column) * 1.5
      ctx.fillStyle = '#4d7545'
      ctx.fillRect(cropX, rowY + 2 + sway, 3, 9)
      ctx.fillRect(cropX - 3, rowY + 4 + sway, 4, 3)
      ctx.fillRect(cropX + 2, rowY + 1 + sway, 4, 3)
      ctx.fillStyle = column % 3 === 0 ? '#e5c777' : '#c97575'
      ctx.fillRect(cropX, rowY - 1 + sway, 3, 3)
    }
  }
}

function drawStoneGarden(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const stones = [
    { x: 0, y: -17 }, { x: 19, y: -7 }, { x: 15, y: 14 },
    { x: -9, y: 18 }, { x: -22, y: 1 }, { x: -14, y: -14 },
  ]
  ctx.fillStyle = 'rgba(46,57,43,.27)'
  ctx.beginPath()
  ctx.ellipse(x, y + 12, 35, 13, 0, 0, Math.PI * 2)
  ctx.fill()
  stones.forEach((stone, index) => {
    ctx.fillStyle = index % 2 === 0 ? '#9a967d' : '#827f70'
    ctx.fillRect(x + stone.x - 6, y + stone.y - 5, 13, 11)
    ctx.fillStyle = 'rgba(226,219,182,.42)'
    ctx.fillRect(x + stone.x - 3, y + stone.y - 4, 5, 2)
  })
  ctx.fillStyle = '#f4d787'
  ctx.fillRect(x - 2, y - 2, 4, 4)
}

function drawFence(ctx: CanvasRenderingContext2D, x: number, y: number, horizontal: boolean): void {
  ctx.fillStyle = '#73513a'
  if (horizontal) {
    ctx.fillRect(x, y + 8, TILE, 4)
    ctx.fillRect(x + 4, y + 2, 4, 14)
    ctx.fillRect(x + 24, y + 2, 4, 14)
    ctx.fillStyle = '#a3784c'
    ctx.fillRect(x, y + 4, TILE, 4)
    ctx.fillRect(x, y + 11, TILE, 3)
  } else {
    ctx.fillRect(x + 8, y, 4, TILE)
    ctx.fillRect(x + 2, y + 4, 14, 4)
    ctx.fillRect(x + 2, y + 24, 14, 4)
    ctx.fillStyle = '#a3784c'
    ctx.fillRect(x + 4, y, 4, TILE)
    ctx.fillRect(x + 11, y, 3, TILE)
  }
}

function drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const flicker = 0.78 + (Math.sin(time / 94 + x) + 1) * 0.11
  ctx.save()
  ctx.globalAlpha = flicker
  ctx.fillStyle = 'rgba(255,200,101,.15)'
  ctx.beginPath()
  ctx.arc(x, y - 10, 22, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#594a39'
  ctx.fillRect(x - 2, y - 9, 4, 15)
  ctx.fillStyle = '#d4a15f'
  ctx.fillRect(x - 5, y - 15, 10, 8)
  ctx.fillStyle = '#ffe8a0'
  ctx.fillRect(x - 2, y - 13, 4, 4)
  ctx.restore()
}

function drawSign(ctx: CanvasRenderingContext2D, x: number, y: number, icon: string, label: string, complete: boolean): void {
  ctx.fillStyle = 'rgba(30,40,34,.3)'
  ctx.fillRect(x - 17, y + 7, 35, 6)
  ctx.fillStyle = '#755238'
  ctx.fillRect(x - 2, y - 2, 4, 15)
  ctx.fillStyle = '#684a37'
  ctx.fillRect(x - 17, y - 20, 34, 24)
  ctx.fillStyle = complete ? '#d4bd78' : '#b18250'
  ctx.fillRect(x - 14, y - 17, 28, 18)
  ctx.fillStyle = '#3e4037'
  ctx.fillRect(x - 12, y - 15, 24, 14)
  ctx.font = '16px "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(complete ? '✦' : icon, x, y - 8)
  ctx.font = 'bold 7px "Courier New", monospace'
  ctx.fillStyle = '#fff0cf'
  ctx.fillText(label, x, y + 10)
}

function drawChest(ctx: CanvasRenderingContext2D, x: number, y: number, unlocked: boolean, time: number): void {
  const glow = 0.08 + (Math.sin(time / 330) + 1) * 0.045
  ctx.fillStyle = `rgba(255,210,111,${unlocked ? glow + 0.12 : glow})`
  ctx.beginPath()
  ctx.arc(x, y - 6, 35, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(32,38,33,.32)'
  ctx.fillRect(x - 21, y + 7, 42, 8)
  ctx.fillStyle = '#684734'
  ctx.fillRect(x - 18, y - 9, 36, 20)
  ctx.fillStyle = '#ad7945'
  ctx.fillRect(x - 16, y - 8, 32, 16)
  ctx.fillStyle = '#d8a65d'
  ctx.fillRect(x - 15, y - 11, 30, 5)
  ctx.fillStyle = '#775337'
  ctx.fillRect(x - 3, y - 7, 6, 13)
  ctx.fillStyle = unlocked ? '#f8df91' : '#e5c773'
  ctx.fillRect(x - 1, y - 5, 2, 6)
}

function drawPlayer(ctx: CanvasRenderingContext2D, player: Player, time: number): void {
  const { x, y, facing, moving } = player
  const step = moving ? Math.floor(time / 130) % 2 : 0
  ctx.fillStyle = 'rgba(27,39,32,.32)'
  ctx.fillRect(x - 10, y + 7, 20, 5)

  const legShift = moving && step ? 3 : 0
  ctx.fillStyle = '#475477'
  ctx.fillRect(x - 7, y - 1, 5, 8 + legShift)
  ctx.fillRect(x + 2, y - 1 + legShift, 5, 8)
  ctx.fillStyle = '#62463a'
  ctx.fillRect(x - 8, y + 5 + legShift, 6, 3)
  ctx.fillRect(x + 2, y + 5, 6, 3)

  ctx.fillStyle = '#aa86bc'
  ctx.fillRect(x - 8, y - 14, 16, 14)
  ctx.fillStyle = '#c9a0d4'
  ctx.fillRect(x - 5, y - 12, 10, 4)
  ctx.fillStyle = '#e0b995'
  ctx.fillRect(x - 6, y - 25, 12, 12)
  ctx.fillStyle = '#64493b'
  ctx.fillRect(x - 7, y - 27, 14, 5)
  ctx.fillRect(x - 7, y - 23, 3, 5)
  ctx.fillRect(x + 4, y - 23, 3, 5)

  if (facing === 'up') {
    ctx.fillStyle = '#624536'
    ctx.fillRect(x - 6, y - 24, 12, 8)
    ctx.fillRect(x - 8, y - 21, 3, 5)
  } else if (facing === 'left' || facing === 'right') {
    const direction = facing === 'left' ? -1 : 1
    ctx.fillStyle = '#f2dfb6'
    ctx.fillRect(x + direction * 3, y - 20, 2, 2)
  } else {
    ctx.fillStyle = '#463a37'
    ctx.fillRect(x - 4, y - 20, 2, 2)
    ctx.fillRect(x + 2, y - 20, 2, 2)
    ctx.fillStyle = '#e68c99'
    ctx.fillRect(x - 1, y - 16, 3, 2)
  }

  ctx.fillStyle = '#dec185'
  if (facing === 'left' || facing === 'right') {
    const armX = facing === 'left' ? x - 10 : x + 7
    ctx.fillRect(armX, y - 12 + legShift, 4, 9)
  } else {
    ctx.fillRect(x - 10, y - 11 + legShift, 3, 8)
    ctx.fillRect(x + 7, y - 11 - legShift, 3, 8)
  }
}

function drawInteractionBubble(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const float = Math.sin(time / 125) * 2
  const top = y - 49 + float
  ctx.fillStyle = 'rgba(45,40,31,.45)'
  ctx.fillRect(x - 9, top + 16, 19, 3)
  ctx.fillStyle = '#f1e4c2'
  ctx.fillRect(x - 8, top, 17, 16)
  ctx.fillStyle = '#73553c'
  ctx.fillRect(x - 6, top + 2, 13, 12)
  ctx.fillStyle = '#fff3d4'
  ctx.fillRect(x - 5, top + 1, 11, 11)
  ctx.fillStyle = '#bd7650'
  ctx.fillRect(x - 1, top + 3, 3, 6)
  ctx.fillRect(x, top + 10, 2, 2)
  ctx.fillStyle = '#f1e4c2'
  ctx.fillRect(x - 2, top + 15, 4, 3)
}

function drawScene(ctx: CanvasRenderingContext2D, camera: Point, player: Player, fragments: number[], time: number, width: number, height: number, nearby: Interactable | null): void {
  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(-camera.x, -camera.y)

  const left = Math.max(0, Math.floor(camera.x / TILE) - 1)
  const right = Math.min(COLUMNS - 1, Math.ceil((camera.x + width) / TILE) + 1)
  const top = Math.max(0, Math.floor(camera.y / TILE) - 1)
  const bottom = Math.min(ROWS - 1, Math.ceil((camera.y + height) / TILE) + 1)

  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      drawGrass(ctx, x, y, time)
      if (isWaterTile(x, y)) drawWater(ctx, x, y, time)
    }
  }

  for (let x = 1; x < COLUMNS - 1; x += 1) {
    if (x % 5 !== 0) drawFence(ctx, x * TILE, TILE, true)
    if (x % 4 !== 0) drawFence(ctx, x * TILE, (ROWS - 2) * TILE, true)
  }
  for (let y = 2; y < ROWS - 2; y += 1) {
    if (y % 4 !== 0) drawFence(ctx, TILE, y * TILE, false)
    if (y % 5 !== 0) drawFence(ctx, (COLUMNS - 2) * TILE, y * TILE, false)
  }

  const torchPoints = [
    { x: chestPoint.x - 49, y: chestPoint.y + 21 }, { x: chestPoint.x + 49, y: chestPoint.y + 21 },
    ...poiPoints.map((point) => ({ x: point.x, y: point.y + 42 })),
    { x: (cabin.x + 3) * TILE, y: (cabin.y + cabin.height + 1) * TILE },
    { x: (farm.x + 3) * TILE, y: (farm.y + farm.height) * TILE },
  ]
  torchPoints.forEach((point) => {
    if (point.x > camera.x - 32 && point.x < camera.x + width + 32 && point.y > camera.y - 32 && point.y < camera.y + height + 32) drawLantern(ctx, point.x, point.y, time)
  })

  const cabinX = cabin.x * TILE
  const cabinY = cabin.y * TILE
  if (cabinX + cabin.width * TILE > camera.x - 32 && cabinX < camera.x + width + 32 && cabinY + (cabin.height + 1) * TILE > camera.y - 32 && cabinY < camera.y + height + 32) {
    drawCabin(ctx, cabinX, cabinY)
  }
  const farmX = farm.x * TILE
  const farmY = farm.y * TILE
  if (farmX + farm.width * TILE > camera.x - 32 && farmX < camera.x + width + 32 && farmY + farm.height * TILE > camera.y - 32 && farmY < camera.y + height + 32) {
    drawFarm(ctx, time)
  }
  const stoneGarden = { x: 6 * TILE + 16, y: 30 * TILE + 16 }
  if (stoneGarden.x > camera.x - 50 && stoneGarden.x < camera.x + width + 50 && stoneGarden.y > camera.y - 50 && stoneGarden.y < camera.y + height + 50) {
    drawStoneGarden(ctx, stoneGarden.x, stoneGarden.y)
  }

  farmFenceSegments.forEach(({ x, y, horizontal }) => {
    const px = x * TILE
    const py = y * TILE
    if (px > camera.x - TILE && px < camera.x + width + TILE && py > camera.y - TILE && py < camera.y + height + TILE) {
      drawFence(ctx, px, py, horizontal)
    }
  })

  treeTiles.forEach(({ x, y }) => {
    const px = x * TILE + 16
    const py = y * TILE + 21
    if (px > camera.x - 48 && px < camera.x + width + 48 && py > camera.y - 48 && py < camera.y + height + 48) drawTree(ctx, x, y)
  })

  poiPoints.forEach((point) => {
    if (point.x > camera.x - 52 && point.x < camera.x + width + 52 && point.y > camera.y - 52 && point.y < camera.y + height + 52) {
      drawSign(ctx, point.x, point.y, point.icon, point.mapLabel, fragments.includes(point.fragment))
    }
  })
  if (chestPoint.x > camera.x - 52 && chestPoint.x < camera.x + width + 52 && chestPoint.y > camera.y - 52 && chestPoint.y < camera.y + height + 52) {
    drawChest(ctx, chestPoint.x, chestPoint.y, fragments.length === 4, time)
  }

  for (let index = 0; index < 19; index += 1) {
    const x = ((index * 173 + 61) % (WORLD_WIDTH - 80)) + 40
    const y = ((index * 109 + 45) % (WORLD_HEIGHT - 100)) + 50
    const flicker = 0.35 + (Math.sin(time / 220 + index) + 1) * 0.25
    if (x < camera.x - 8 || x > camera.x + width + 8 || y < camera.y - 8 || y > camera.y + height + 8) continue
    ctx.fillStyle = `rgba(255,235,164,${flicker})`
    ctx.fillRect(x, y, 3, 3)
    ctx.fillRect(x - 2, y + 1, 2, 1)
  }

  drawPlayer(ctx, player, time)
  if (nearby === 'chest') drawInteractionBubble(ctx, chestPoint.x, chestPoint.y - 7, time)
  else if (nearby === 'cabin') drawInteractionBubble(ctx, cabinPoint.x, cabinPoint.y, time)
  else if (nearby) {
    const place = poiPoints.find((poi) => poi.id === nearby)
    if (place) drawInteractionBubble(ctx, place.x, place.y - 8, time)
  }

  ctx.restore()
  const vignette = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.24, width / 2, height / 2, Math.max(width, height) * 0.72)
  vignette.addColorStop(0, 'rgba(25,34,32,0)')
  vignette.addColorStop(1, 'rgba(22,29,30,.34)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, width, height)
}

function isBlocked(x: number, y: number): boolean {
  const horizontalFence = TILE * 1.6
  const fenceBottom = (ROWS - 2) * TILE - TILE * 0.35
  if (x < horizontalFence || x > WORLD_WIDTH - horizontalFence || y < horizontalFence || y > fenceBottom) return true
  const tileX = Math.floor(x / TILE)
  const tileY = Math.floor((y + 4) / TILE)
  if (isWaterTile(tileX, tileY)) return true
  if (farmFenceTiles.has(tileKey(tileX, tileY))) return true
  const cabinLeft = cabin.x * TILE + 22
  const cabinRight = cabinLeft + 145
  const cabinTop = cabin.y * TILE + 28
  const cabinBottom = cabin.y * TILE + 98
  if (x > cabinLeft && x < cabinRight && y > cabinTop && y < cabinBottom) return true
  return treeTiles.some((tree) => Math.hypot(x - (tree.x * TILE + TILE / 2), y - (tree.y * TILE + TILE / 2)) < 22)
}

export default function WorldMap({ fragments, onInteract, enabled, preview = false }: WorldMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<Player>({ ...initialPlayer })
  const cameraRef = useRef<Point>({ x: 0, y: 0 })
  const keysRef = useRef(new Set<Direction>())
  const actionRef = useRef(onInteract)
  const nearbyRef = useRef<Interactable | null>(null)
  const areaRef = useRef<string>(storyData.world.eastSouthLabel)
  const [nearby, setNearby] = useState<Interactable | null>(null)
  const [areaLabel, setAreaLabel] = useState<string>(storyData.world.eastSouthLabel)

  useEffect(() => { actionRef.current = onInteract }, [onInteract])

  const move = useCallback((direction: Direction) => {
    if (enabled) keysRef.current.add(direction)
  }, [enabled])

  const stop = useCallback((direction: Direction) => {
    keysRef.current.delete(direction)
  }, [])

  const activate = useCallback(() => {
    if (!enabled) return
    const target = nearbyTarget(playerRef.current)
    if (target) {
      sound.play('click')
      actionRef.current(target)
    }
  }, [enabled])

  useEffect(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !stage || !ctx) return

    let width = 0
    let height = 0
    let frame = 0
    let previousTime = 0
    let lastNearbyUpdate = 0
    let lastFootstep = 0
    const camera = cameraRef.current
    const onKeyDown = (event: KeyboardEvent) => {
      if (!enabled) return
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, [contenteditable="true"]')) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (key in directionVectors) {
        event.preventDefault()
        keysRef.current.add(key as Direction)
      } else if ((event.code === 'Space' || event.key === 'Enter') && !event.repeat && !target.closest('button, a')) {
        event.preventDefault()
        const interactable = nearbyTarget(playerRef.current)
        if (interactable) {
          actionRef.current(interactable)
        }
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (key in directionVectors) keysRef.current.delete(key as Direction)
    }
    const resize = () => {
      const rect = stage.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = false
    }
    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    resize()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    const tick = (time: number) => {
      const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0
      previousTime = time
      const player = playerRef.current
      let dx = 0
      let dy = 0
      if (enabled) {
        keysRef.current.forEach((key) => {
          dx += directionVectors[key].x
          dy += directionVectors[key].y
        })
      }
      const walking = Boolean(dx || dy)
      if (walking) {
        const magnitude = Math.hypot(dx, dy)
        dx /= magnitude
        dy /= magnitude
        player.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')
        const nextX = player.x + dx * 142 * delta
        const nextY = player.y + dy * 142 * delta
        if (!isBlocked(nextX, player.y)) player.x = nextX
        if (!isBlocked(player.x, nextY)) player.y = nextY
        if (time - lastFootstep > 300) {
          sound.play('step')
          lastFootstep = time
        }
      }
      player.moving = walking

      const targetCameraX = Math.max(0, Math.min(WORLD_WIDTH - width, player.x - width / 2))
      const targetCameraY = Math.max(0, Math.min(WORLD_HEIGHT - height, player.y - height / 2))
      const follow = 1 - Math.exp(-5.5 * delta)
      camera.x += (targetCameraX - camera.x) * follow
      camera.y += (targetCameraY - camera.y) * follow

      const currentNearby = nearbyTarget(player)
      if (currentNearby !== nearbyRef.current && time - lastNearbyUpdate > 80) {
        nearbyRef.current = currentNearby
        lastNearbyUpdate = time
        setNearby(currentNearby)
      }
      const currentArea = player.y < WORLD_HEIGHT / 2
        ? (player.x < WORLD_WIDTH / 2 ? storyData.world.northLabel : storyData.world.eastNorthLabel)
        : (player.x < WORLD_WIDTH / 2 ? storyData.world.westSouthLabel : storyData.world.eastSouthLabel)
      if (currentArea !== areaRef.current) {
        areaRef.current = currentArea
        setAreaLabel(currentArea)
      }
      drawScene(ctx, camera, player, fragments, time, width, height, currentNearby)
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      keysRef.current.clear()
      playerRef.current.moving = false
    }
  }, [enabled, fragments])

  const clickWorld = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!enabled) return
    const rect = event.currentTarget.getBoundingClientRect()
    const worldPoint = {
      x: event.clientX - rect.left + cameraRef.current.x,
      y: event.clientY - rect.top + cameraRef.current.y,
    }
    let closest: { id: Interactable; distance: number } | null = null
    for (const point of poiPoints) {
      const distance = Math.hypot(worldPoint.x - point.x, worldPoint.y - point.y)
      if (distance < 45 && (!closest || distance < closest.distance)) closest = { id: point.id, distance }
    }
    const distanceToChest = Math.hypot(worldPoint.x - chestPoint.x, worldPoint.y - chestPoint.y)
    if (distanceToChest < 45 && (!closest || distanceToChest < closest.distance)) closest = { id: 'chest', distance: distanceToChest }
    const cabinBounds = {
      left: cabin.x * TILE + 10,
      right: (cabin.x + cabin.width) * TILE - 10,
      top: cabin.y * TILE - 12,
      bottom: (cabin.y + cabin.height) * TILE + 40,
    }
    if (worldPoint.x >= cabinBounds.left && worldPoint.x <= cabinBounds.right && worldPoint.y >= cabinBounds.top && worldPoint.y <= cabinBounds.bottom) {
      const distance = Math.hypot(worldPoint.x - cabinPoint.x, worldPoint.y - cabinPoint.y)
      if (!closest || distance < closest.distance) closest = { id: 'cabin', distance }
    }
    if (closest) {
      onInteract(closest.id)
    }
  }

  const interactableName = nearby === 'chest'
    ? storyData.chest.name
    : nearby === 'cabin'
      ? storyData.cabin.name
    : places.find((place) => place.id === nearby)?.name

  return (
    <section className={`world-stage ${preview ? 'world-preview' : ''}`} aria-label={storyData.ui.mapAriaLabel}>
      {!preview && (
        <div className="world-topline">
          <div>
            <span className="eyebrow">{storyData.world.sectionLabel}</span>
            <h1>{storyData.world.heading} <em>{storyData.world.headingAccent}</em></h1>
          </div>
          <span className="world-coordinate"><span className="live-dot" /> {storyData.world.status}</span>
        </div>
      )}
      <div className="world-frame">
        <div className="world-canvas-wrap" ref={stageRef}>
          <canvas
            ref={canvasRef}
            className="world-canvas"
            aria-label={storyData.ui.mapAriaLabel}
            tabIndex={0}
            onClick={clickWorld}
          />
          <div className="world-location-label">{areaLabel}<span>✦</span></div>
          <div className="world-edge-vignette" />
          {preview && <div className="preview-sparkle sparkle-one">✦</div>}
          {preview && <div className="preview-sparkle sparkle-two">✧</div>}
        </div>
      </div>
      {!preview && (
        <div className="world-footer">
          <div className="world-instructions">
            <span className="key-hint"><KeyRound size={14} /> <b>WASD</b> / <b>← ↑ ↓ →</b> {storyData.ui.mobileMoveHint}</span>
            <span className="key-hint desktop-hint"><b>ESPAÇO</b> {storyData.ui.desktopInteractHint}</span>
            {nearby && <span className="nearby-hint"><b>!</b> {interactableName}</span>}
          </div>
          <div className="world-controls">
            <div className="dpad" aria-label="Controles direcionais">
              <button type="button" aria-label={storyData.ui.moveUp} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move('ArrowUp') }} onPointerUp={() => stop('ArrowUp')} onPointerCancel={() => stop('ArrowUp')}><ArrowUp /></button>
              <button type="button" aria-label={storyData.ui.moveLeft} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move('ArrowLeft') }} onPointerUp={() => stop('ArrowLeft')} onPointerCancel={() => stop('ArrowLeft')}><ArrowLeft /></button>
              <button type="button" aria-label={storyData.ui.moveDown} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move('ArrowDown') }} onPointerUp={() => stop('ArrowDown')} onPointerCancel={() => stop('ArrowDown')}><ArrowDown /></button>
              <button type="button" aria-label={storyData.ui.moveRight} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move('ArrowRight') }} onPointerUp={() => stop('ArrowRight')} onPointerCancel={() => stop('ArrowRight')}><ArrowRight /></button>
            </div>
            <button type="button" className={`action-button ${nearby ? 'action-ready' : ''}`} aria-label={`${storyData.ui.interact}${interactableName ? `: ${interactableName}` : ''}`} disabled={!nearby} onClick={activate}>
              <Sparkles size={16} /><span>{nearby ? storyData.ui.interact : 'A'}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
