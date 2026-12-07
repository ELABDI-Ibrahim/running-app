import type { SensorInfo, SensorId, SensorProvider } from './SensorProvider'

// TODO: Implement discovery, pairing, reconnection, and batched 100 Hz notifications with a native BLE module.
// Keep this provider behind SensorProvider so screens and analysis remain transport-agnostic.
export class BleSensorProvider implements SensorProvider {
  async scan(): Promise<SensorInfo[]> { return [] }
  async connect(_sensorId: SensorId): Promise<void> { throw new Error('BLE is not available in this web preview.') }
  async disconnect(_sensorId: SensorId): Promise<void> {}
  onStatusChange(_cb: (status: import('./SensorProvider').StatusUpdate) => void): () => void { return () => {} }
  async startStreaming(): Promise<void> { throw new Error('BLE streaming is not available yet.') }
  async stopStreaming(): Promise<void> {}
  onData(_cb: (batch: import('./SensorProvider').Sample[]) => void): () => void { return () => {} }
}
