export type SensorId = 'L_THIGH' | 'L_SHIN' | 'R_THIGH' | 'R_SHIN'
export type SensorStatus = 'disconnected' | 'connecting' | 'connected'
export type SensorInfo = { sensorId: SensorId; status: SensorStatus; batteryPct: number; signal: number }
export type Sample = { sensorId: SensorId; timestampMs: number; accel: { x: number; y: number; z: number }; gyro: { x: number; y: number; z: number } }
export type StatusUpdate = SensorInfo

export interface SensorProvider {
  scan(): Promise<SensorInfo[]>
  connect(sensorId: SensorId): Promise<void>
  disconnect(sensorId: SensorId): Promise<void>
  onStatusChange(cb: (status: StatusUpdate) => void): () => void
  startStreaming(): Promise<void>
  stopStreaming(): Promise<void>
  onData(cb: (batch: Sample[]) => void): () => void
}

export const SENSOR_IDS: SensorId[] = ['L_THIGH', 'L_SHIN', 'R_THIGH', 'R_SHIN']
