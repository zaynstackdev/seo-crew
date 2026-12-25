// A strap with a badge on it, as a chain of points (Verlet). The last point is the middle of the badge.
import { Vector3 } from 'three'

const POINTS = 9
export const REACH = 2.12 // ring to the middle of the badge
const STEP = 1 / 120
const GRAVITY = -26
const FASTEST = 15 * STEP // a hard pull swings the badge, it doesn't shoot it off the wall

export class Hang {
  points: Vector3[] = []
  private before: Vector3[] = []
  private part = 1
  private left = 0
  constructor(anchor: Vector3, strap: number) { this.place(anchor, strap) }

  get ring() { return this.points[POINTS - 1] }
  get card() { return this.points[POINTS] }

  place(anchor: Vector3, strap: number) {
    this.part = strap / (POINTS - 1)
    this.points = Array.from({ length: POINTS + 1 }, (_, i) => new Vector3(anchor.x, anchor.y - (i < POINTS ? i * this.part : strap + REACH), anchor.z))
    this.before = this.points.map((p) => p.clone())
  }
  resize(strap: number) { this.part = strap / (POINTS - 1) }
  push(x: number, z: number) { this.before[POINTS].x -= x * STEP; this.before[POINTS].z -= z * STEP }

  update(dt: number, anchor: Vector3, hold: Vector3 | null, wind: number) {
    this.left = Math.min(this.left + dt, 0.05)
    for (; this.left >= STEP; this.left -= STEP) this.step(anchor, hold, wind)
  }
  private step(anchor: Vector3, hold: Vector3 | null, wind: number) {
    const { points, before } = this
    for (let i = 1; i <= POINTS; i++) {
      const p = points[i], b = before[i]
      const drag = i === POINTS ? 0.9955 : 0.985
      const vx = (p.x - b.x) * drag, vy = (p.y - b.y) * drag, vz = (p.z - b.z) * drag
      const slow = Math.min(1, FASTEST / (Math.hypot(vx, vy, vz) || 1))
      b.copy(p)
      p.set(p.x + vx * slow + wind * STEP * STEP, p.y + vy * slow + GRAVITY * STEP * STEP, p.z + vz * slow)
    }
    if (hold) {
      // Follow the hand, but never higher than the strap can carry.
      const card = points[POINTS], reach = REACH + this.part * (POINTS - 1)
      pull.subVectors(hold, anchor).clampLength(0, reach * 0.995)
      pull.add(anchor).sub(card).multiplyScalar(0.12)
      card.add(pull.clampLength(0, FASTEST))
    }
    points[POINTS].z = Math.max(points[POINTS].z, BACK)
    for (let round = 0; round < 24; round++) {
      points[0].copy(anchor)
      for (let i = 0; i < POINTS; i++) {
        const last = i === POINTS - 1
        // The badge is heavier than the strap, so the strap gives way first.
        join(points[i], points[i + 1], last ? REACH : this.part, i === 0 ? 0 : last ? 0.8 : 0.5)
      }
    }
  }
}

const BACK = -1.1 // the wall is behind: a badge may not swing into it
const gap = new Vector3(), pull = new Vector3()
function join(a: Vector3, b: Vector3, length: number, share: number) {
  gap.subVectors(b, a)
  const now = gap.length() || 1e-6
  gap.multiplyScalar((now - length) / now)
  a.addScaledVector(gap, share)
  b.addScaledVector(gap, share - 1)
}
