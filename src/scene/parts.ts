// Shapes shared by all badges, made once.
import { CatmullRomCurve3, ExtrudeGeometry, Path, Shape, ShapeGeometry, TubeGeometry, Vector3 } from 'three'
import { CARD } from './faces'

export const HOLE_Y = CARD.h / 2 - 0.2
export const THICK = 0.05

function outline(grow = 0) {
  const w = CARD.w / 2 + grow, h = CARD.h / 2 + grow, r = 0.13
  const s = new Shape()
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0)
  s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2)
  s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI)
  s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5)
  s.holes.push(new Path().absarc(0, HOLE_Y, 0.1, 0, Math.PI * 2, true) as Path)
  return s
}
export const bodyShape = new ExtrudeGeometry(outline(), { depth: THICK, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, -THICK / 2)
export const faceShape = (() => {
  const g = new ShapeGeometry(outline(-0.002), 20)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / CARD.w + 0.5, uv.getY(i) / CARD.h + 0.5)
  return g
})()
/** The spring hook: a long loop with one bent side. */
export const hookShape = new TubeGeometry(new CatmullRomCurve3([
  [0.02, 0], [-0.11, -0.06], [-0.13, -0.3], [-0.12, -0.5], [-0.02, -0.6], [0.09, -0.52], [0.09, -0.36], [0.13, -0.22], [0.1, -0.06],
].map(([x, y]) => new Vector3(x, y, 0)), true), 72, 0.024, 10, true)
