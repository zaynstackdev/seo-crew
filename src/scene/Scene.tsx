import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { PMREMGenerator, type PerspectiveCamera } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { LeadId } from '../crew'
import type { Person } from '../people'
import { Badge, type Spot } from './Badge'
import { REACH } from './hang'
import { fonts, wallMap } from './faces'

type Props = { people: Person[]; view: LeadId | null; flipped: Set<string>; onTap: (id: string) => void }
type Wall = { spots: Spot[]; rails: { y: number; w: number }[]; height: number }
const FOV = 26, TAN = Math.tan((FOV * Math.PI) / 360)

/** The leads: two rows of four. The front row's straps run through the gaps of the back row, so every badge can be read. */
function leadWall(count: number, aspect: number): Wall {
  const height = Math.max(8, 11.5 / aspect), away = height / (2 * TAN), top = height / 2 + 1.6
  const spots = Array.from({ length: count }, (_, i) => {
    const back = i < 4, z = back ? -0.5 : 0.25
    // Badges nearer to the camera look further apart, so pull them in: the straps stay in the gaps.
    return { x: (((i % 4) * 2.6 - 3.9 + (back ? -0.65 : 0.65)) * (away - z)) / away, y: back ? 1.45 : -1.75, z, top }
  })
  return { spots, rails: [], height }
}
/** A team: rows on steel rails with short straps, in as many columns as fill the wall best. */
function teamWall(count: number, aspect: number): Wall {
  const W = 2.35, H = 4.3, STRAP = 0.42
  const need = (cols: number) => Math.max(Math.ceil(count / cols) * H + 0.5, (cols * W + 0.7) / aspect)
  const cols = Array.from({ length: count }, (_, i) => i + 1).reduce((best, c) => need(c) < need(best) ? c : best, 1)
  const rows = Math.ceil(count / cols)
  const line = (row: number) => ((rows - 1) / 2 - row) * H - 0.42
  const spots = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, count - row * cols)
    return { x: ((i % cols) - (inRow - 1) / 2) * W, y: line(row), z: 0, top: line(row) + REACH + STRAP }
  })
  return { spots, rails: Array.from({ length: rows }, (_, r) => ({ y: line(r) + REACH + STRAP, w: 60 })), height: need(cols) }
}

function Lights() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const maker = new PMREMGenerator(gl)
    const room = maker.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = room.texture
    scene.environmentIntensity = 0.36
    return () => { scene.environment = null; room.dispose(); maker.dispose() }
  }, [gl, scene])
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 7, 11]} intensity={1.7} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={5}
        shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} shadow-camera-near={1} shadow-camera-far={34} />
    </>
  )
}

function Crew({ people, view, flipped, onTap }: Props) {
  const { size, camera } = useThree()
  const still = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const paper = useMemo(wallMap, [])
  const { spots, rails, height } = useMemo(() => (view ? teamWall : leadWall)(people.length, size.width / size.height), [view, people.length, size.width, size.height])
  useEffect(() => {
    const cam = camera as PerspectiveCamera
    cam.position.set(0, 0, height / (2 * TAN))
    cam.updateProjectionMatrix()
  }, [camera, height])
  return (
    <>
      <mesh position={[0, 0, -2.5]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial map={paper} roughness={0.95} envMapIntensity={0.4} /></mesh>
      {rails.map((r) => <mesh key={r.y} position={[0, r.y, -0.1]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.07, 0.07, r.w, 16]} /><meshStandardMaterial color="#c9d1df" metalness={1} roughness={0.28} /></mesh>)}
      {people.map((who, i) => <Badge key={who.id} who={who} spot={spots[i]} small={!!view} flipped={flipped.has(who.id)} still={still} onTap={() => onTap(who.id)} />)}
    </>
  )
}

export function Scene(props: Props) {
  const [ready, setReady] = useState(false)
  useEffect(() => { void fonts().finally(() => setReady(true)) }, [])
  return (
    <Canvas shadows="percentage" flat dpr={[1, 2]} camera={{ fov: FOV, position: [0, 0, 20], near: 1, far: 110 }} aria-label="Agent badges hanging on straps. The list beside them says the same in words." role="img"
      fallback={<p>This browser can't show 3D. The list still works.</p>}>
      <Lights />
      {ready && <Crew key={props.view ?? 'leads'} {...props} />}
    </Canvas>
  )
}
