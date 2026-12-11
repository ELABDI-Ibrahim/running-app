'use client'

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import type { SensorInfo } from '@/src/sensors/SensorProvider'

type SignalPoint = { index: number; value: number }

const signalConfig = {
  value: { label: 'Impact du tibia', color: 'var(--chart-1)' },
} satisfies ChartConfig


export function LiveSignalChart({ points, sampleCount }: { points: SignalPoint[]; sampleCount: number }) {
  return (
    <div className="live-signal-wrap" data-sample-count={sampleCount}>
      {points.length === 0 ? <div className="signal-empty">En attente des premières données du capteur…</div> : null}
      <ChartContainer config={signalConfig} className="live-signal-chart" initialDimension={{ width: 640, height: 78 }}>
        <LineChart data={points} margin={{ top: 7, right: 2, bottom: 4, left: 2 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 5" />
          <XAxis dataKey="index" type="number" domain={["dataMin", "dataMax"]} hide />
          <YAxis domain={[-1.5, 1.5]} hide />
          <Line dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={2.25} dot={false} isAnimationActive={false} connectNulls />
        </LineChart>
      </ChartContainer>
    </div>
  )
}

export function LiveRunnerDiagram({ sensors }: { sensors: SensorInfo[] }) {
  return (
    <section className="runner-visual" aria-labelledby="runner-visual-title">
      <div className="runner-visual-head">
        <div>
          <h2 id="runner-visual-title">Capteurs sur le coureur</h2>
          <p>Les points suivent chaque segment pendant la foulée.</p>
        </div>
        <span className="runner-motion-label"><i /> EN MOUVEMENT</span>
      </div>
      <div className="runner-figure-stage">
        <video className="runner-running-video" autoPlay loop muted playsInline aria-label="Coureur en mouvement avec des repères de capteurs sur les jambes">
          <source src="/videos/out.mp4" type="video/mp4" />
        </video>
        <div className="runner-sensor-key" aria-label="Légende des capteurs">
          <span><i className={sensors.some((sensor) => sensor.sensorId.endsWith('THIGH') && sensor.status === 'connected') ? 'is-connected' : ''} /> Cuisses</span>
          <span><i className={sensors.some((sensor) => sensor.sensorId.endsWith('SHIN') && sensor.status === 'connected') ? 'is-connected' : ''} /> Tibias</span>
        </div>
      </div>
    </section>
  )
}
