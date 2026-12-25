import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { MathUtils, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AgentState } from '../crew'
import type { Person } from '../people'

const HEADS = { box: [0.56, 0.46, 0.4, 0.09], round: [0.56, 0.5, 0.46, 0.2], wide: [0.68, 0.42, 0.4, 0.13], tall: [0.48, 0.54, 0.4, 0.12] } as const
const EYES: Record<AgentState, string> = { asleep: '#5b75b8', working: '#7df9ff', asking: '#ffd21f', done: '#7dffb0', later: '#ffd9a8', failed: '#ff7b7b' }
const { damp } = MathUtils

/** The agent itself: a small robot in a hard hat. What it does shows what the agent is doing. */
export function Robot({ who, state, still }: { who: Person; state: AgentState; still: boolean }) {
  const [w, h, d, r] = HEADS[who.head]
  const head = useRef<Group>(null), left = useRef<Mesh>(null), right = useRef<Mesh>(null), glass = useRef<Group>(null)
  const shapes = useMemo(() => ({
    head: new RoundedBoxGeometry(w, h, d, 5, r),
    screen: new RoundedBoxGeometry(w * 0.82, h * 0.5, 0.05, 4, 0.024),
    body: new RoundedBoxGeometry(0.78, 0.34, 0.32, 5, 0.12),
  }), [w, h, d, r])
  const seed = useMemo(() => who.id.charCodeAt(0) * 1.7 + who.id.charCodeAt(1), [who.id])

  useFrame(({ clock }, dt) => {
    if (!head.current || !left.current || !right.current || !glass.current) return
    const t = still ? 0 : clock.elapsedTime + seed
    const working = state === 'working', asleep = state === 'asleep', asking = state === 'asking'
    const look = working ? Math.sin(t * 2.6) : asking ? 0 : Math.sin(t * 0.7) * 0.3
    const g = head.current.rotation
    g.y = damp(g.y, asleep ? 0 : look * 0.42, 9, dt)
    g.x = damp(g.x, asleep ? 0.34 : working ? 0.1 : state === 'failed' ? 0.3 : -0.04, 6, dt)
    g.z = damp(g.z, asking ? 0.2 + Math.sin(t * 5) * 0.06 : 0, 7, dt)
    head.current.position.y = damp(head.current.position.y, asleep ? -0.035 + Math.sin(t * 1.4) * 0.012 : working ? Math.abs(Math.sin(t * 5.2)) * 0.03 : state === 'done' ? Math.abs(Math.sin(t * 2)) * 0.016 : 0, 12, dt)
    const blink = !asleep && Math.sin(t * 1.3) > 0.985 ? 0.1 : 1
    const tall = asleep ? 0.12 : asking ? 1.25 : state === 'done' ? 0.55 : state === 'failed' ? 0.35 : 1
    for (const eye of [left.current, right.current]) {
      eye.scale.y = damp(eye.scale.y, tall * blink, 24, dt)
      ;(eye.material as MeshBasicMaterial).color.set(EYES[state])
    }
    left.current.position.x = damp(left.current.position.x, -w * 0.19 + look * 0.05, 12, dt)
    right.current.position.x = damp(right.current.position.x, w * 0.19 + look * 0.05, 12, dt)
    // The magnifying glass comes up only while it is really reading.
    const m = glass.current
    m.position.y = damp(m.position.y, working ? -0.06 + Math.sin(t * 3.3) * 0.05 : -0.75, 7, dt)
    m.position.x = damp(m.position.x, working ? 0.12 + look * 0.24 : 0.2, 9, dt)
    m.scale.setScalar(damp(m.scale.x, working ? 1 : 0.001, 9, dt))
  })

  return (
    <group position={[0, -0.03, 0.29]} scale={[1, 1, 0.8]}>
      <mesh geometry={shapes.body} position={[0, -0.38, -0.14]} castShadow><meshStandardMaterial color="#ff6a13" roughness={0.6} /></mesh>
      {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, -0.38, 0.026]}><boxGeometry args={[0.075, 0.3, 0.008]} /><meshStandardMaterial color="#fff6c2" emissive="#fff1a0" emissiveIntensity={0.25} roughness={0.35} /></mesh>)}
      <group ref={head}>
        <mesh geometry={shapes.head} castShadow><meshStandardMaterial color="#e9edf5" roughness={0.38} /></mesh>
        <mesh geometry={shapes.screen} position={[0, -0.045, d / 2]}><meshStandardMaterial color="#0b1430" roughness={0.75} envMapIntensity={0.25} /></mesh>
        <mesh ref={left} position={[-w * 0.19, -0.045, d / 2 + 0.03]}><capsuleGeometry args={[0.032, 0.055, 4, 12]} /><meshBasicMaterial /></mesh>
        <mesh ref={right} position={[w * 0.19, -0.045, d / 2 + 0.03]}><capsuleGeometry args={[0.032, 0.055, 4, 12]} /><meshBasicMaterial /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * (w / 2 + 0.01), -0.03, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.075, 0.075, 0.06, 20]} /><meshStandardMaterial color="#8d99b3" roughness={0.4} metalness={0.4} /></mesh>)}
        <group position={[0, h / 2 - 0.09, 0]} scale={[w / 0.56, 1, 1]}>
          <mesh castShadow><sphereGeometry args={[0.29, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color={who.helmet} roughness={0.3} clearcoat={0.8} /></mesh>
          <mesh position={[0, 0.005, 0.05]} scale={[1, 1, 1.12]}><cylinderGeometry args={[0.335, 0.345, 0.03, 40]} /><meshPhysicalMaterial color={who.helmet} roughness={0.3} clearcoat={0.8} /></mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.288, 0.026, 10, 32, Math.PI]} /><meshPhysicalMaterial color={who.helmet} roughness={0.3} clearcoat={0.8} /></mesh>
        </group>
      </group>
      <group ref={glass} position={[0.2, -0.75, 0.36]} scale={0.001} rotation={[0, 0, 0.5]}>
        <mesh><torusGeometry args={[0.125, 0.02, 10, 32]} /><meshStandardMaterial color="#dfe4ee" metalness={1} roughness={0.2} /></mesh>
        <mesh><circleGeometry args={[0.12, 32]} /><meshBasicMaterial color="#bdf3ff" transparent opacity={0.22} depthWrite={false} /></mesh>
        <mesh position={[0, -0.24, 0]}><cylinderGeometry args={[0.026, 0.032, 0.22, 12]} /><meshStandardMaterial color="#14181f" roughness={0.5} /></mesh>
      </group>
    </group>
  )
}
