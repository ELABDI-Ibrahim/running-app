'use client'

import React, { Component, useEffect, useMemo, useRef } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import type { SensorId, SensorInfo } from '@/src/sensors/SensorProvider'

export type SensorStatus = SensorInfo['status']

const SENSOR_COLORS: Record<SensorStatus, string> = {
  connected: '#80b94f',
  connecting: '#e6a33b',
  disconnected: '#a9b2ad',
}

type Props = {
  sensors: SensorInfo[]
  running?: boolean
  className?: string
  label?: string
}

type LimbRefs = {
  upper: THREE.Mesh | null
  lower: THREE.Mesh | null
  foot: THREE.Mesh | null
  upperDot: THREE.Mesh | null
  lowerDot: THREE.Mesh | null
}

function setLimb(mesh: THREE.Mesh | null, start: THREE.Vector3, end: THREE.Vector3, direction: THREE.Vector3) {
  if (!mesh) return
  direction.subVectors(end, start)
  mesh.position.copy(start).add(end).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
  mesh.scale.y = start.distanceTo(end)
}

function AnimatedMannequin({ sensors, running }: Pick<Props, 'sensors' | 'running'>) {
  const limbs = useRef<LimbRefs[]>([
    { upper: null, lower: null, foot: null, upperDot: null, lowerDot: null },
    { upper: null, lower: null, foot: null, upperDot: null, lowerDot: null },
  ])
  const statusById = useMemo(() => Object.fromEntries(sensors.map((sensor) => [sensor.sensorId, sensor.status])) as Record<SensorId, SensorStatus>, [sensors])
  const upperStart = useMemo(() => new THREE.Vector3(), [])
  const knee = useMemo(() => new THREE.Vector3(), [])
  const ankle = useMemo(() => new THREE.Vector3(), [])
  const toe = useMemo(() => new THREE.Vector3(), [])
  const direction = useMemo(() => new THREE.Vector3(), [])
  const phaseRef = useRef(0.4)
  const bobRef = useRef(0)
  const bodyRef = useRef<THREE.Group>(null)
  const armRefs = useRef<(THREE.Group | null)[]>([])

  useFrame(({ clock }, delta) => {
    if (running) {
      phaseRef.current = clock.elapsedTime * 6.2
      bobRef.current = Math.abs(Math.sin(phaseRef.current * 2)) * 0.035
    }
    const phase = phaseRef.current
    const bob = bobRef.current

    for (let side = 0; side < 2; side += 1) {
      const leg = limbs.current[side]
      const stride = phase + side * Math.PI
      const swing = Math.sin(stride)
      const lift = Math.max(0, Math.cos(stride))
      const z = side === 0 ? -0.095 : 0.095

      upperStart.set(0, 0.98 + bob, z)
      knee.set(swing * 0.25, 0.55 + lift * 0.09 + bob, z)
      ankle.set(swing * 0.46, 0.12 + lift * 0.19 + bob, z)
      toe.set(ankle.x + (swing > 0 ? 0.19 : -0.15), Math.max(0.055, ankle.y - 0.06), z)

      setLimb(leg.upper, upperStart, knee, direction)
      setLimb(leg.lower, knee, ankle, direction)
      setLimb(leg.foot, ankle, toe, direction)
      leg.upperDot?.position.lerpVectors(upperStart, knee, 0.5)
      leg.lowerDot?.position.lerpVectors(knee, ankle, 0.5)

      const upperId = side === 0 ? 'L_THIGH' : 'R_THIGH'
      const lowerId = side === 0 ? 'L_SHIN' : 'R_SHIN'
      for (const [id, dot] of [[upperId, leg.upperDot], [lowerId, leg.lowerDot]] as const) {
        if (!dot) continue
        const pulse = statusById[id] === 'connecting' ? 1 + Math.sin(clock.elapsedTime * 6) * 0.16 : 1
        dot.scale.setScalar(pulse)
      }
    }

    if (!running) return
    const body = bodyRef.current
    if (body) body.position.y = 1.0 + bob
    armRefs.current.forEach((arm, index) => {
      if (arm) arm.rotation.z = running ? Math.sin(phase + index * Math.PI) * 0.42 : arm.rotation.z
    })
  })
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d7dbd5', roughness: 0.58, metalness: 0.04 }), [])
  return (
    <group rotation={[0, -0.16, 0]}>
      <group ref={bodyRef} position={[0, 1, 0]}>
        <mesh material={material} position={[0, 0.12, 0]} castShadow>
          <capsuleGeometry args={[0.19, 0.42, 8, 16]} />
        </mesh>
        <mesh material={material} position={[0, -0.13, 0]} castShadow>
          <capsuleGeometry args={[0.15, 0.16, 6, 16]} />
        </mesh>
        <mesh material={material} position={[0, 0.48, 0]} castShadow>
          <sphereGeometry args={[0.125, 24, 20]} />
        </mesh>
        <mesh material={material} position={[0.1, 0.37, 0]} castShadow>
          <capsuleGeometry args={[0.055, 0.24, 6, 12]} />
          <meshStandardMaterial color="#bcc3bd" roughness={0.65} />
        </mesh>
      </group>

      {[0, 1].map((side) => (
        <group key={side}>
          <mesh ref={(node) => { limbs.current[side].upper = node }} material={material} castShadow>
            <cylinderGeometry args={[0.075, 0.105, 1, 16]} />
          </mesh>
          <mesh ref={(node) => { limbs.current[side].lower = node }} material={material} castShadow>
            <cylinderGeometry args={[0.055, 0.075, 1, 16]} />
          </mesh>
          <mesh ref={(node) => { limbs.current[side].foot = node }} material={material} castShadow>
            <capsuleGeometry args={[0.045, 0.13, 5, 12]} />
          </mesh>
          <mesh ref={(node) => { limbs.current[side].upperDot = node }} renderOrder={10}>
            <sphereGeometry args={[0.064, 20, 20]} />
            <meshStandardMaterial color={SENSOR_COLORS[statusById[side === 0 ? 'L_THIGH' : 'R_THIGH']]} emissive={SENSOR_COLORS[statusById[side === 0 ? 'L_THIGH' : 'R_THIGH']]} emissiveIntensity={0.25} depthTest={false} />
          </mesh>
          <mesh ref={(node) => { limbs.current[side].lowerDot = node }} renderOrder={10}>
            <sphereGeometry args={[0.064, 20, 20]} />
            <meshStandardMaterial color={SENSOR_COLORS[statusById[side === 0 ? 'L_SHIN' : 'R_SHIN']]} emissive={SENSOR_COLORS[statusById[side === 0 ? 'L_SHIN' : 'R_SHIN']]} emissiveIntensity={0.25} depthTest={false} />
          </mesh>
        </group>
      ))}

      {[0, 1].map((side) => (
        <group key={`arm-${side}`} ref={(node) => { armRefs.current[side] = node }} position={[0, 1.3, side === 0 ? -0.22 : 0.22]}>
          <mesh material={material} position={[0, -0.18, 0]} rotation={[0, 0, -0.22]} castShadow>
            <capsuleGeometry args={[0.055, 0.3, 6, 12]} />
          </mesh>
          <mesh material={material} position={[0.03, -0.48, 0]} rotation={[0, 0, 0.18]} castShadow>
            <capsuleGeometry args={[0.045, 0.26, 6, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

class RunnerCanvasBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    console.warn('[RunnerFigure] WebGL is unavailable; showing the lightweight mannequin fallback.', error.message)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

let missingAssetWarningShown = false

function RunnerFallback({ label, sensors }: Pick<Props, 'label' | 'sensors'>) {
  const statusById = Object.fromEntries(sensors.map((sensor) => [sensor.sensorId, sensor.status])) as Record<SensorId, SensorStatus>
  const dotIds: SensorId[] = ['L_THIGH', 'L_SHIN', 'R_THIGH', 'R_SHIN']

  return (
    <div className="runner-figure-fallback" role="img" aria-label={`${label}. Le rendu 3D n’est pas disponible dans ce navigateur.`}>
      <div className="fallback-runner" aria-hidden="true">
        <i className="fallback-head" />
        <i className="fallback-torso" />
        <i className="fallback-arm fallback-arm-a" />
        <i className="fallback-arm fallback-arm-b" />
        <i className="fallback-leg fallback-thigh-a" />
        <i className="fallback-leg fallback-shin-a" />
        <i className="fallback-leg fallback-thigh-b" />
        <i className="fallback-leg fallback-shin-b" />
        {dotIds.map((id, index) => (
          <i key={id} className={`fallback-dot fallback-dot-${String.fromCharCode(97 + index)} ${statusById[id]}`} style={{ backgroundColor: SENSOR_COLORS[statusById[id]] }} />
        ))}
      </div>
      <span>Vue mannequin simplifiée</span>
    </div>
  )
}

export function RunnerFigure({ sensors, running = true, className, label = '3D mannequin de course avec capteurs sur les jambes' }: Props) {
  useEffect(() => {
    if (missingAssetWarningShown) return
    missingAssetWarningShown = true
    console.warn('[RunnerFigure] Mixamo runner.glb is not installed yet; showing the animated procedural mannequin until assets/models/runner.glb is provided.')
  }, [])

  return (
    <div className={`runner-3d-canvas ${className ?? ''}`} role="img" aria-label={label}>
      <RunnerCanvasBoundary fallback={<RunnerFallback label={label} sensors={sensors} />}>
        <Canvas camera={{ position: [2.8, 1.75, 5.4], fov: 34 }} dpr={[1, 1.5]} shadows gl={{ antialias: true, alpha: true }} onCreated={({ camera }) => camera.lookAt(0, 0.95, 0)}>
        <color attach="background" args={['#f8faf6']} />
        <ambientLight intensity={1.4} />
        <directionalLight position={[3, 5, 4]} intensity={2.1} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
        <directionalLight position={[-3, 2, -2]} intensity={0.8} color="#dce8d2" />
        <group position={[0, -0.03, 0]}>
          <ContactShadows position={[0, 0.001, 0]} scale={2.5} opacity={0.16} blur={2.5} far={2} />
          <AnimatedMannequin sensors={sensors} running={running} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[4, 2.4]} />
            <shadowMaterial opacity={0.12} />
          </mesh>
        </group>
        </Canvas>
      </RunnerCanvasBoundary>
    </div>
  )
}
