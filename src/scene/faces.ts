// Everything printed: both sides of a badge, the strap and the blueprint wall. Drawn on 2D canvases.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import type { AgentState, Finding } from '../crew'
import type { Person } from '../people'

export const CARD = { w: 1.9, h: 2.9 }
const PX = 400
const W = CARD.w * PX, H = CARD.h * PX
export const LOOK: Record<AgentState, { card: string; ink: string; sign: string }> = {
  asleep: { card: '#aab3c3', ink: '#222a38', sign: '#222a38' },
  working: { card: '#ffd21f', ink: '#14181f', sign: '#14181f' },
  asking: { card: '#ff6a13', ink: '#14181f', sign: '#14181f' },
  done: { card: '#f6f7f9', ink: '#14181f', sign: '#12733c' },
  later: { card: '#f6f7f9', ink: '#14181f', sign: '#c2470a' },
  failed: { card: '#d92f3a', ink: '#ffffff', sign: '#ffffff' },
}
const MARKS: Record<Finding['level'], [string, string]> = { ok: ['✓', '#12733c'], warn: ['!', '#9a6a00'], missing: ['✕', '#c2470a'] }

export function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return { map, ctx: canvas.getContext('2d')! }
}
export type Sheet = ReturnType<typeof sheet>
/** `scale` below 1 saves memory where many small badges hang together. Drawing code always uses full-size units. */
export const cardSheet = (scale = 1) => { const s = sheet(W * scale, H * scale); s.ctx.scale(scale, scale); return s }

export const fonts = () => Promise.all(['700 80px "Barlow Condensed"', '600 40px Barlow', '400 40px Barlow'].map((f) => document.fonts.load(f)))

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number, max: number) {
  const lines: string[] = []
  let row = ''
  for (const word of text.split(' ')) {
    const next = row ? `${row} ${word}` : word
    if (row && ctx.measureText(next).width > width) { lines.push(row); row = word } else row = next
  }
  lines.push(row)
  if (lines.length > max) { lines.length = max; lines[max - 1] += '…' }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * line, width))
  return y + lines.length * line
}

export function drawFront({ ctx, map }: Sheet, who: Person, state: AgentState, sign: string, step: string) {
  const look = LOOK[state]
  ctx.fillStyle = look.card
  ctx.fillRect(0, 0, W, H)
  // The pocket the robot sits in.
  ctx.fillStyle = '#0f2557'
  ctx.beginPath(); ctx.roundRect(44, 170, 440, 440, 22); ctx.fill()
  ctx.fillStyle = look.ink
  ctx.save()
  ctx.translate(W - 34, H - 44); ctx.rotate(-Math.PI / 2)
  ctx.font = '700 318px "Barlow Condensed"'
  // Long command names get smaller letters, never squeezed ones.
  const fit = Math.min(1, (H - 210) / ctx.measureText(who.word).width)
  ctx.font = `700 ${Math.floor(318 * fit)}px "Barlow Condensed"`
  ctx.fillText(who.word, 0, -Math.round(118 * (1 - fit)) + 10 * (1 - fit))
  ctx.restore()
  ctx.font = '700 118px "Barlow Condensed"'
  ctx.fillText(who.name, 42, 726, 440)
  ctx.font = '400 38px Barlow'
  wrap(ctx, who.job, 44, 782, 420, 44, 2)
  ctx.fillStyle = look.sign
  ctx.font = '700 72px "Barlow Condensed"'
  ctx.fillText(sign, 42, 950, 440)
  ctx.fillStyle = look.ink
  ctx.font = '600 36px Barlow'
  if (state !== 'asleep') wrap(ctx, step, 44, 1004, 440, 42, 3)
  map.needsUpdate = true
}

export function drawBack({ ctx, map }: Sheet, who: Person, state: AgentState, findings: Finding[]) {
  const look = LOOK[state === 'failed' ? 'done' : state]
  ctx.fillStyle = look.card
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = look.ink
  ctx.font = '700 104px "Barlow Condensed"'
  ctx.fillText('Found', 48, 270)
  let y = 356
  if (!findings.length) { ctx.font = '400 46px Barlow'; ctx.fillText('Nothing yet.', 50, y) }
  for (const f of findings.slice(-7)) {
    if (y > H - 190) break
    const [mark, colour] = MARKS[f.level]
    ctx.font = '600 46px Barlow'
    ctx.fillStyle = state === 'working' || state === 'asking' ? look.ink : colour
    ctx.fillText(mark, 50, y)
    ctx.fillStyle = look.ink
    ctx.font = '400 44px Barlow'
    y = wrap(ctx, f.text, 104, y, W - 150, 50, 3) + 20
  }
  ctx.font = '600 38px Barlow'
  wrap(ctx, who.foot, 50, H - 100, W - 100, 44, 2)
  map.needsUpdate = true
}

export function strapMap(colour: string, plain: boolean) {
  const { ctx, map } = sheet(128, 1024)
  ctx.fillStyle = colour
  ctx.fillRect(0, 0, 128, 1024)
  ctx.fillStyle = 'rgba(0,0,0,.14)'
  ctx.fillRect(0, 0, 7, 1024); ctx.fillRect(121, 0, 7, 1024)
  ctx.fillStyle = colour === '#f4f5f7' ? '#14181f' : '#ffffff'
  ctx.translate(98, 980); ctx.rotate(-Math.PI / 2)
  ctx.font = '700 98px "Barlow Condensed"'
  if (!plain) ctx.fillText('Site crew', 0, 0)
  map.wrapT = RepeatWrapping
  return map
}

/** The wall: a building plan of a web page, because that is what this crew builds. */
export function wallMap() {
  const { ctx, map } = sheet(2048, 2048)
  ctx.fillStyle = '#1b3f91'
  ctx.fillRect(0, 0, 2048, 2048)
  for (let i = 0; i <= 2048; i += 32) {
    ctx.strokeStyle = i % 160 ? 'rgba(255,255,255,.045)' : 'rgba(255,255,255,.1)'
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 2048); ctx.moveTo(0, i); ctx.lineTo(2048, i); ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(255,255,255,.22)'
  ctx.lineWidth = 3
  const box = (x: number, y: number, w: number, h: number) => ctx.strokeRect(x, y, w, h)
  box(480, 480, 1120, 1120); box(480, 480, 1120, 80)
  box(560, 640, 480, 60); box(560, 720, 360, 24); box(560, 780, 180, 60); box(1120, 640, 400, 240)
  for (const x of [560, 896, 1232]) box(x, 960, 288, 200)
  for (const y of [1240, 1310, 1380, 1450]) box(560, y, 960, 46)
  return map
}
