import { THRESHOLDS } from './thresholds'
import type { Sample } from '../sensors/SensorProvider'

export function detectInitialContacts(samples: Sample[], leg: 'left' | 'right') {
  const sensorId = leg === 'left' ? 'L_SHIN' : 'R_SHIN'
  const shin = samples.filter((sample) => sample.sensorId === sensorId)
  const peaks: number[] = []
  for (let index = 1; index < shin.length - 1; index++) {
    const magnitude = (sample: Sample) => Math.hypot(sample.accel.x, sample.accel.y, sample.accel.z)
    const value = magnitude(shin[index])
    if (value >= THRESHOLDS.IMPACT_DETECT_G && value > magnitude(shin[index - 1]) && value >= magnitude(shin[index + 1]) && (!peaks.length || shin[index].timestampMs - peaks[peaks.length - 1] >= THRESHOLDS.MIN_STRIDE_GAP_MS)) peaks.push(shin[index].timestampMs)
  }
  return peaks
}

export function cadenceFromContacts(contactTimes: number[]) {
  if (contactTimes.length < 2) return 0
  const intervals = contactTimes.slice(1).map((time, index) => time - contactTimes[index]).sort((a, b) => a - b)
  const median = intervals[Math.floor(intervals.length / 2)]
  return median > 0 ? 60_000 / median : 0
}
