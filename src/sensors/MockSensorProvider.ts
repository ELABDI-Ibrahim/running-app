import { SENSOR_IDS, type SensorId, type SensorInfo, type SensorProvider, type Sample } from './SensorProvider'
import { generateSession } from '../mock/gaitGenerator'
import type { ProfileId } from '../mock/profiles'
export class MockSensorProvider implements SensorProvider {
  private statuses = Object.fromEntries(SENSOR_IDS.map((sensorId) => [sensorId, { sensorId, status: 'disconnected' as const, batteryPct: 86, signal: 92 }])) as Record<SensorId, SensorInfo>
  private statusListeners = new Set<(status: SensorInfo) => void>()
  private dataListeners = new Set<(batch: Sample[]) => void>()
  private timer?: ReturnType<typeof setInterval>
  private currentProfile: ProfileId = 'GOOD_FORM'
  private batchIndex = 0
  private streamBatches: Sample[][] = []
  setProfile(profile: ProfileId) { this.currentProfile = profile; this.batchIndex = 0 }
  async scan() { return Object.values(this.statuses) }
  async connect(sensorId: SensorId) { this.update(sensorId, { status: 'connecting' }); await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 500)); this.update(sensorId, { status: 'connected' }) }
  async disconnect(sensorId: SensorId) { this.update(sensorId, { status: 'disconnected' }) }
  simulateLowBattery(sensorId: SensorId) { this.update(sensorId, { batteryPct: 12 }) }
  simulateDisconnect(sensorId: SensorId) { return this.disconnect(sensorId) }
  private update(sensorId: SensorId, changes: Partial<SensorInfo>) { this.statuses[sensorId] = { ...this.statuses[sensorId], ...changes }; this.statusListeners.forEach((listener) => listener(this.statuses[sensorId])) }
  onStatusChange(cb: (status: SensorInfo) => void) { this.statusListeners.add(cb); return () => this.statusListeners.delete(cb) }
  onData(cb: (batch: Sample[]) => void) { this.dataListeners.add(cb); return () => this.dataListeners.delete(cb) }
  async startStreaming() { if (this.timer) clearInterval(this.timer); this.batchIndex = 0; const generated = generateSession(4, this.currentProfile).samples; const bySensor = SENSOR_IDS.flatMap((sensorId) => { const selected = generated.filter((sample) => sample.sensorId === sensorId); const batches: Sample[][] = []; for (let i = 0; i < selected.length; i += 10) batches.push(selected.slice(i, i + 10)); return batches.map((batch) => ({ sensorId, batch })) }); this.streamBatches = Array.from({ length: generated.length / SENSOR_IDS.length / 10 }, (_, index) => bySensor.filter((entry) => entry.batch.length && Math.floor(entry.batch[0].timestampMs / 100) === index).flatMap((entry) => entry.batch)); this.timer = setInterval(() => { const samples: Sample[] = []; for (const sensorId of SENSOR_IDS) if (this.statuses[sensorId].status === 'connected') samples.push(...(this.streamBatches[this.batchIndex % this.streamBatches.length] ?? []).filter((sample) => sample.sensorId === sensorId)); this.batchIndex++; this.dataListeners.forEach((listener) => listener(samples)) }, 100) }
  async stopStreaming() { if (this.timer) clearInterval(this.timer); this.timer = undefined }
}
