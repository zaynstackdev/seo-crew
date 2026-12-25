import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, MathUtils, Plane, Quaternion, Raycaster, Vector2, Vector3, type Group, type MeshPhysicalMaterial } from 'three'
import type { Person } from '../people'
import { CARD, LOOK, cardSheet, drawBack, drawFront, strapMap } from './faces'
import { Hang, REACH } from './hang'
import { HOLE_Y, THICK, bodyShape, faceShape, hookShape } from './parts'
import { Robot } from './Robot'

export type Spot = { x: number; y: number; z: number; top: number }
const CUTS = 26, STRAP = 0.34
const DOWN = new Vector3(0, -1, 0), UP = new Vector3(0, 1, 0), OUT = new Vector3(0, 0, 1)
const steel = { color: '#e3e8f1', metalness: 1, roughness: 0.2 }

export function Badge({ who, spot, small, flipped, still, onTap }: { who: Person; spot: Spot; small: boolean; flipped: boolean; still: boolean; onTap: () => void }) {
  const { agent, sign } = who, { top } = spot
  const active = agent.state === 'working' || agent.state === 'asking'
  const scale = small ? 0.6 : 1
  const front = useMemo(() => cardSheet(scale), [scale]), back = useMemo(() => cardSheet(scale), [scale])
  const strap = useMemo(() => strapMap(who.helmet, small), [who.helmet, small])
  const seed = useMemo(() => (who.word.charCodeAt(0) * 7 + who.word.length * 13) % 10, [who.word])
  const strapLength = top - spot.y - REACH
  const anchor = useRef(new Vector3(spot.x, top, spot.z))
  const hang = useMemo(() => new Hang(new Vector3(spot.x, top, spot.z), strapLength), []) // eslint-disable-line
  const body = useRef<Group>(null)
  const paint = useRef<MeshPhysicalMaterial>(null)
  const yaw = useRef({ at: 0, speed: 0 })
  const hold = useRef<{ plane: Plane; offset: Vector3; to: Vector3; moved: number; x: number; y: number } | null>(null)

  const ribbon = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(CUTS * 6), 3))
    g.setAttribute('normal', new BufferAttribute(new Float32Array(CUTS * 6), 3))
    g.setAttribute('uv', new BufferAttribute(new Float32Array(CUTS * 4), 2))
    const index: number[] = []
    for (let i = 0; i < CUTS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    g.setIndex(index)
    return g
  }, [])
  const tmp = useMemo(() => ({ curve: new CatmullRomCurve3([]), p: new Vector3(), t: new Vector3(), r: new Vector3(), n: new Vector3(), d: new Vector3(), tilt: new Quaternion(), spin: new Quaternion(), colour: new Color() }), [])

  const tap = useRef(onTap)
  tap.current = onTap
  useEffect(() => drawFront(front, who, agent.state, sign, agent.step), [front, who.id, agent.state, sign, agent.step]) // eslint-disable-line
  useEffect(() => drawBack(back, who, agent.state, agent.findings), [back, who.id, agent.state, agent.findings]) // eslint-disable-line
  useEffect(() => () => { front.map.dispose(); back.map.dispose(); strap.dispose() }, [front, back, strap])
  useEffect(() => { hang.resize(strapLength) }, [hang, strapLength])
  useEffect(() => { if (!still && agent.state !== 'asleep') hang.push((agent.state === 'working' ? 1.6 : 0.9) * (spot.x < 0 ? 1 : -1), 1) }, [agent.state, hang, still]) // eslint-disable-line

  useFrame(({ clock }, dt) => {
    const step = Math.min(dt, 0.05), a = anchor.current
    a.x = MathUtils.damp(a.x, spot.x * (active && !small ? 0.84 : 1), 4, step) // the badge at work steps forward and inward
    a.y = MathUtils.damp(a.y, top - (active && !small ? 0.12 : 0), 4, step)
    a.z = MathUtils.damp(a.z, spot.z + (active ? (small ? 0.35 : 1.9) : 0), 3.2, step)
    hang.update(step, a, hold.current?.to ?? null, still ? 0 : Math.sin(clock.elapsedTime * 0.8 + seed) * 0.35)

    const y = yaw.current
    const rest = (flipped ? Math.PI : 0) + (active ? 0 : (seed - 4.5) * 0.028) + (agent.state === 'asking' && !still ? Math.sin(clock.elapsedTime * 3.2) * 0.13 : 0)
    if (still) y.at = rest
    else { y.speed += ((rest - y.at) * 46 - y.speed * 6.4) * step; y.at += y.speed * step }

    if (body.current) {
      tmp.d.subVectors(hang.card, hang.ring).normalize()
      tmp.tilt.setFromUnitVectors(DOWN, tmp.d)
      tmp.spin.setFromAxisAngle(UP, y.at)
      body.current.position.copy(hang.ring)
      body.current.quaternion.copy(tmp.tilt).multiply(tmp.spin)
    }
    paint.current?.color.lerp(tmp.colour.set(LOOK[agent.state].card), 1 - Math.exp(-10 * step))

    // The strap: a flat band along the chain. It twists near the ring when the badge turns.
    const pos = ribbon.attributes.position, nor = ribbon.attributes.normal, uv = ribbon.attributes.uv
    tmp.curve.points = hang.points.slice(0, -1)
    for (let i = 0; i < CUTS; i++) {
      const at = i / (CUTS - 1)
      tmp.curve.getPoint(at, tmp.p)
      tmp.curve.getTangent(at, tmp.t)
      tmp.r.crossVectors(OUT, tmp.t).normalize().applyAxisAngle(tmp.t, -y.at * MathUtils.smoothstep(at, 0.62, 1))
      tmp.n.crossVectors(tmp.t, tmp.r)
      for (const side of [0, 1]) {
        const k = i * 2 + side, s = side ? -STRAP / 2 : STRAP / 2
        pos.setXYZ(k, tmp.p.x - tmp.r.x * s * -1, tmp.p.y - tmp.r.y * s * -1, tmp.p.z - tmp.r.z * s * -1)
        nor.setXYZ(k, tmp.n.x, tmp.n.y, tmp.n.z)
        uv.setXY(k, side ? 0 : 1, (1 - at) * strapLength / 2.72)
      }
    }
    pos.needsUpdate = nor.needsUpdate = uv.needsUpdate = true
  })

  const grab = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    const canvas = e.nativeEvent.target as HTMLElement
    const plane = new Plane().setFromNormalAndCoplanarPoint(OUT, e.point)
    const offset = hang.card.clone().sub(e.point)
    const grip = (hold.current = { plane, offset, to: hang.card.clone(), moved: 0, x: e.clientX, y: e.clientY })
    const caster = new Raycaster(), spotOnScreen = new Vector2(), hit = new Vector3(), camera = e.camera
    const move = (m: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      grip.moved = Math.max(grip.moved, Math.hypot(m.clientX - grip.x, m.clientY - grip.y))
      caster.setFromCamera(spotOnScreen.set(((m.clientX - box.left) / box.width) * 2 - 1, 1 - ((m.clientY - box.top) / box.height) * 2), camera)
      if (caster.ray.intersectPlane(plane, hit)) grip.to.copy(hit).add(offset)
    }
    const drop = (up: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', drop)
      window.removeEventListener('pointercancel', drop)
      hold.current = null
      document.body.style.cursor = ''
      if (up.type === 'pointerup' && grip.moved < 5) tap.current()
    }
    document.body.style.cursor = 'grabbing'
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', drop)
    window.addEventListener('pointercancel', drop)
  }

  return (
    <>
      <mesh geometry={ribbon} castShadow frustumCulled={false}><meshStandardMaterial map={strap} roughness={0.75} side={DoubleSide} /></mesh>
      <group ref={body}>
        <mesh rotation={[0, 0, Math.PI]} castShadow><torusGeometry args={[0.21, 0.032, 12, 32, Math.PI]} /><meshStandardMaterial {...steel} /></mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.032, 0.42, 6, 12]} /><meshStandardMaterial {...steel} /></mesh>
        <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.055, 0.07, 0.17, 16]} /><meshStandardMaterial {...steel} /></mesh>
        <mesh geometry={hookShape} position={[0, -0.32, 0]} castShadow><meshStandardMaterial {...steel} /></mesh>
        <group position={[0, -REACH, 0]}>
          <group position={[0, REACH - 0.87 - HOLE_Y, 0]}
            onPointerDown={grab}
            onPointerOver={(e) => { e.stopPropagation(); if (!hold.current) document.body.style.cursor = 'grab' }}
            onPointerOut={() => { if (!hold.current) document.body.style.cursor = '' }}>
            <mesh geometry={bodyShape} castShadow receiveShadow><meshPhysicalMaterial ref={paint} color={LOOK.asleep.card} roughness={0.7} /></mesh>
            <mesh geometry={faceShape} position={[0, 0, THICK / 2 + 0.014]} receiveShadow><meshPhysicalMaterial map={front.map} roughness={0.72} specularIntensity={0.5} /></mesh>
            <mesh geometry={faceShape} position={[0, 0, -THICK / 2 - 0.014]} rotation={[0, Math.PI, 0]}><meshPhysicalMaterial map={back.map} roughness={0.72} specularIntensity={0.5} /></mesh>
            <group position={[-CARD.w / 2 + 0.66, CARD.h / 2 - 0.975, THICK / 2]}><Robot who={who} state={agent.state} still={still} /></group>
          </group>
        </group>
      </group>
    </>
  )
}
