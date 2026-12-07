import { PROFILES, type Profile, type ProfileId } from './profiles'
import { SENSOR_IDS, type Sample, type SensorId } from '../sensors/SensorProvider'

export type StrideMetric = { leg: 'left' | 'right'; timestampMs: number; cadence: number; contactMs: number; impactG: number; kneeContactDeg: number; kneePeakStanceDeg: number; shinAngleContactDeg: number }
export type GeneratedSession = { samples: Sample[]; strides: StrideMetric[] }

function seeded(seed: number) { let state = seed >>> 0; return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296 } }
function gaussian(random: () => number) { return Math.sqrt(-2 * Math.log(Math.max(random(), 1e-9))) * Math.cos(2 * Math.PI * random()) }

export function generateSession(seconds: number, profileId: ProfileId = 'GOOD_FORM', seed = 42): GeneratedSession {
  const profile: Profile = PROFILES[profileId]
  const random = seeded(seed)
  const samples: Sample[] = []
  const strides: StrideMetric[] = []
  const stepMs = 60_000 / profile.cadence
  const samplesPerSecond = 100
  for (let second = 0; second < seconds; second++) {
    for (let index = 0; index < samplesPerSecond; index++) {
      const timestampMs = second * 1000 + index * 10
      for (const sensorId of SENSOR_IDS) {
        const isLeft = sensorId.startsWith('L_')
        const isShin = sensorId.endsWith('SHIN')
        const phase = ((timestampMs / (2 * stepMs) + (isLeft ? 0 : 0.5)) % 1 + 1) % 1
        const contactPulse = Math.exp(-Math.pow((phase - 0.03) / 0.025, 2))
        const wave = Math.sin(phase * Math.PI * 2)
        const side = isLeft ? 1 : profile.rightImpactScale
        const impact = isShin ? profile.impact * side * contactPulse : 0.15
        samples.push({ sensorId, timestampMs, accel: { x: (isShin ? 0.25 * wave : 0.1 * wave) + gaussian(random) * 0.035, y: 1 + gaussian(random) * 0.025, z: impact + gaussian(random) * 0.04 }, gyro: { x: gaussian(random) * 1.3, y: gaussian(random) * 1.3, z: (isShin ? 210 * Math.sin(phase * Math.PI) : 110 * wave) + gaussian(random) * 4 } })
      }
    }
  }
  const halfSteps = Math.ceil(seconds * profile.cadence / 60)
  for (let step = 0; step < halfSteps; step++) {
    const left = step % 2 === 0
    const leg = left ? 'left' : 'right'
    const time = step * stepMs
    if (time >= seconds * 1000) break
    const progress = time / Math.max(seconds * 1000, 1)
    const drift = profile.fatigue ? progress : 0
    const variation = 1 + (random() - 0.5) * 0.06
    strides.push({ leg, timestampMs: time, cadence: (profile.cadence - drift * 20) * variation, contactMs: profile.contactMs * (left ? 1 : profile.rightContactScale) * variation, impactG: profile.impact * (left ? 1 : profile.rightImpactScale) * variation, kneeContactDeg: (profile.kneeContact - drift * 5) * variation, kneePeakStanceDeg: profile.kneeContact + (profile.kneeContact < 12 ? 12 : 22) * variation, shinAngleContactDeg: profile.shinAngle, })
  }
  return { samples, strides }
}

export function makeBatch(seconds: number, sensorId: SensorId, profileId: ProfileId, seed = 42): Sample[][] {
  const { samples } = generateSession(seconds, profileId, seed)
  const selected = samples.filter((sample) => sample.sensorId === sensorId)
  const batches: Sample[][] = []
  for (let i = 0; i < selected.length; i += 10) batches.push(selected.slice(i, i + 10))
  return batches
}
