import type { StrideMetric } from '../mock/gaitGenerator'

export type MetricName = 'cadence' | 'contactMs' | 'impactG' | 'kneeContactDeg' | 'kneePeakStanceDeg' | 'shinAngleContactDeg'
export function median(values: number[]) { if (!values.length) return 0; const sorted = [...values].sort((a, b) => a - b); const middle = Math.floor(sorted.length / 2); return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2 }
export function aggregateStrides(strides: StrideMetric[]) {
  const legs = { left: strides.filter((stride) => stride.leg === 'left'), right: strides.filter((stride) => stride.leg === 'right') }
  const result = { left: {} as Record<MetricName, number>, right: {} as Record<MetricName, number> }
  const keys: MetricName[] = ['cadence', 'contactMs', 'impactG', 'kneeContactDeg', 'kneePeakStanceDeg', 'shinAngleContactDeg']
  for (const leg of ['left', 'right'] as const) for (const key of keys) result[leg][key] = median(legs[leg].map((stride) => stride[key]))
  return { ...result, averageCadence: median(strides.map((stride) => stride.cadence)), stepCount: strides.length }
}
export function asymmetryPercent(left: number, right: number) { const average = (Math.abs(left) + Math.abs(right)) / 2; return average === 0 ? 0 : Math.abs(left - right) / average * 100 }
export function fatigueChange(first: number, last: number) { return first === 0 ? 0 : ((last - first) / Math.abs(first)) * 100 }
export function compareStrideWindows(strides: StrideMetric[]) {
  const chronological = [...strides].sort((a, b) => a.timestampMs - b.timestampMs)
  const count = Math.max(1, Math.ceil(chronological.length * 0.2))
  const first = chronological.slice(0, count)
  const last = chronological.slice(-count)
  const fields: MetricName[] = ['cadence', 'contactMs', 'impactG', 'kneeContactDeg']
  return Object.fromEntries(fields.map((field) => [field, { first: median(first.map((stride) => stride[field])), last: median(last.map((stride) => stride[field])), changePercent: fatigueChange(median(first.map((stride) => stride[field])), median(last.map((stride) => stride[field]))) }])) as Record<MetricName, { first: number; last: number; changePercent: number }>
}
