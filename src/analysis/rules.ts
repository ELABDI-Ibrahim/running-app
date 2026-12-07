import { THRESHOLDS } from './thresholds'
import { aggregateStrides, asymmetryPercent, compareStrideWindows } from './metrics'
import type { StrideMetric } from '../mock/gaitGenerator'
export type Recommendation = { id: string; title: string; severity: 'high' | 'moderate' | 'info'; observed: string; whyItMatters: string; tryThis: string; distance: number }
const copy: Record<string, Pick<Recommendation, 'whyItMatters' | 'tryThis'>> = {
  LOW_CADENCE: { whyItMatters: 'A quick, relaxed rhythm can make it easier to land underneath you. Small changes are often more comfortable than forcing a big jump.', tryThis: 'Cue: “quick, quiet steps.” Drill: 4 × 20-second relaxed strides.' },
  OVERSTRIDING: { whyItMatters: 'Reaching far ahead can make each landing feel heavier. A softer bend and a landing closer to your body may feel smoother.', tryThis: 'Cue: “land under your hips.” Drill: 3 × 20-second marching A-skips.' },
  HARD_IMPACT: { whyItMatters: 'A sharp landing can feel jarring over a long run. Try easing into a quieter, softer footfall.', tryThis: 'Cue: “quiet feet.” Drill: 3 × 30-second easy barefoot-style steps on grass.' },
  LONG_CONTACT: { whyItMatters: 'Spending a long time on the ground can make your stride feel less springy. A gentle rhythm cue may help you feel lighter.', tryThis: 'Cue: “lift and go.” Drill: 4 × 15-second ankle hops with easy recovery.' },
  STIFF_LANDING: { whyItMatters: 'A little more bend at landing can help your leg absorb the step. Keep the change subtle and comfortable.', tryThis: 'Cue: “soft knees.” Drill: 2 × 8 slow step-downs on each side.' },
  ASYMMETRY: { whyItMatters: 'Your sides are working a little differently today. That can happen for many ordinary reasons, so use it as a gentle check-in.', tryThis: 'Cue: “run tall and easy.” Drill: 2 × 8 single-leg bridges per side.' },
  FATIGUE: { whyItMatters: 'Your rhythm or landing changed as the run went on. A short reset can help you finish feeling in control.', tryThis: 'Cue: “relax your shoulders.” Drill: 3 × 20-second easy strides after your next warm-up.' },
}
const make = (id: string, title: string, severity: Recommendation['severity'], observed: string, distance: number): Recommendation => ({ id, title, severity, observed, distance, ...copy[id] })
export function analyzeStrides(strides: StrideMetric[]) {
  const metrics = aggregateStrides(strides)
  const recommendations: Recommendation[] = []
  if (metrics.averageCadence < THRESHOLDS.LOW_CADENCE_SPM) recommendations.push(make('LOW_CADENCE', 'Find a lighter rhythm', 'moderate', `Average step rhythm: ${Math.round(metrics.averageCadence)} steps/min (target 160+)`, (160 - metrics.averageCadence) / 160))
  for (const leg of ['left', 'right'] as const) if (metrics[leg].kneeContactDeg < THRESHOLDS.OVERSTRIDING_KNEE_DEG && metrics[leg].shinAngleContactDeg > THRESHOLDS.OVERSTRIDING_SHIN_DEG) recommendations.push(make('OVERSTRIDING', 'Bring your landing closer', 'moderate', `Landing knee bend: ${Math.round(metrics[leg].kneeContactDeg)}° and shin angle: ${Math.round(metrics[leg].shinAngleContactDeg)}°`, (12 - metrics[leg].kneeContactDeg) / 12))
  if (metrics.left.impactG > THRESHOLDS.HARD_IMPACT_G || metrics.right.impactG > THRESHOLDS.HARD_IMPACT_G) recommendations.push(make('HARD_IMPACT', 'Soften your landing', 'high', `Peak landing force: ${Math.round(Math.max(metrics.left.impactG, metrics.right.impactG))} g (target under 8 g)`, (Math.max(metrics.left.impactG, metrics.right.impactG) - 8) / 8))
  if (metrics.left.contactMs > THRESHOLDS.LONG_CONTACT_MS || metrics.right.contactMs > THRESHOLDS.LONG_CONTACT_MS) recommendations.push(make('LONG_CONTACT', 'Spend less time on the ground', 'moderate', `Ground contact: ${Math.round(Math.max(metrics.left.contactMs, metrics.right.contactMs))} ms (target under 280 ms)`, (Math.max(metrics.left.contactMs, metrics.right.contactMs) - 280) / 280))
  if (metrics.left.kneePeakStanceDeg - metrics.left.kneeContactDeg < THRESHOLDS.STIFF_LANDING_RANGE_DEG || metrics.right.kneePeakStanceDeg - metrics.right.kneeContactDeg < THRESHOLDS.STIFF_LANDING_RANGE_DEG) recommendations.push(make('STIFF_LANDING', 'Let your knee bend gently', 'moderate', 'Your knee bend changes less than 15° during stance', 0.2))
  const keyMetrics = ['contactMs', 'impactG', 'kneeContactDeg'] as const
  const asymmetry = Math.max(...keyMetrics.map((key) => asymmetryPercent(metrics.left[key], metrics.right[key])))
  if (asymmetry > THRESHOLDS.ASYMMETRY_PERCENT) recommendations.push(make('ASYMMETRY', 'Check your left-right balance', 'moderate', `Largest side-to-side difference: ${Math.round(asymmetry)}% (target under 10%)`, asymmetry / 100))
  const windows = compareStrideWindows(strides)
  const fatigue = Object.values(windows).some((item) => item.changePercent > THRESHOLDS.FATIGUE_PERCENT || item.changePercent < -THRESHOLDS.FATIGUE_PERCENT)
  if (fatigue) recommendations.push(make('FATIGUE', 'Keep your form as you tire', 'moderate', 'Your step rhythm or landing changed by more than 10% late in the run', 0.15))
  const severityRank = { high: 0, moderate: 1, info: 2 }
  recommendations.sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || b.distance - a.distance)
  return { metrics, recommendations, fatigue: windows }
}
