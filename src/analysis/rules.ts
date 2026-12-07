import { THRESHOLDS } from './thresholds'
import { aggregateStrides, asymmetryPercent, compareStrideWindows } from './metrics'
import type { StrideMetric } from '../mock/gaitGenerator'
export type Recommendation = { id: string; title: string; severity: 'high' | 'moderate' | 'info'; observed: string; whyItMatters: string; tryThis: string; distance: number }
const copy: Record<string, Pick<Recommendation, 'whyItMatters' | 'tryThis'>> = {
  LOW_CADENCE: { whyItMatters: 'Une cadence rapide et détendue peut vous aider à poser le pied sous votre corps. De petits ajustements sont souvent plus confortables qu’un grand changement forcé.', tryThis: 'Repère : « des pas rapides et légers ». Exercice : 4 × 20 secondes de foulées détendues.' },
  OVERSTRIDING: { whyItMatters: 'Un pied posé trop loin devant peut rendre chaque réception plus lourde. Une légère flexion et une pose plus proche du corps peuvent rendre la foulée plus fluide.', tryThis: 'Repère : « posez le pied sous les hanches ». Exercice : 3 × 20 secondes de montées de genoux.' },
  HARD_IMPACT: { whyItMatters: 'Une réception brusque peut devenir inconfortable sur une longue course. Essayez de poser le pied plus doucement.', tryThis: 'Repère : « des pieds silencieux ». Exercice : 3 × 30 secondes de petits pas faciles sur l’herbe.' },
  LONG_CONTACT: { whyItMatters: 'Un temps de contact au sol élevé peut rendre la foulée moins dynamique. Un repère de cadence léger peut vous aider à vous sentir plus aérien.', tryThis: 'Repère : « poussez et repartez ». Exercice : 4 × 15 secondes de petits bonds de cheville, avec récupération.' },
  STIFF_LANDING: { whyItMatters: 'Une flexion légèrement plus marquée à la réception peut aider la jambe à amortir le pas. Gardez le changement léger et confortable.', tryThis: 'Repère : « genoux souples ». Exercice : 2 × 8 descentes lentes d’une marche de chaque côté.' },
  ASYMMETRY: { whyItMatters: 'Vos deux côtés travaillent un peu différemment aujourd’hui. Cela peut avoir de nombreuses causes ordinaires : prenez-le simplement comme un point de repère.', tryThis: 'Repère : « courez droit et sans forcer ». Exercice : 2 × 8 ponts fessiers sur une jambe, de chaque côté.' },
  FATIGUE: { whyItMatters: 'Votre cadence ou votre réception a changé au fil de la course. Une courte remise à zéro peut vous aider à finir en contrôle.', tryThis: 'Repère : « relâchez les épaules ». Exercice : 3 × 20 secondes de foulées faciles après votre prochain échauffement.' },
}
const make = (id: string, title: string, severity: Recommendation['severity'], observed: string, distance: number): Recommendation => ({ id, title, severity, observed, distance, ...copy[id] })
export function analyzeStrides(strides: StrideMetric[]) {
  const metrics = aggregateStrides(strides)
  const recommendations: Recommendation[] = []
  if (metrics.averageCadence < THRESHOLDS.LOW_CADENCE_SPM) recommendations.push(make('LOW_CADENCE', 'Trouvez un rythme plus léger', 'moderate', `Cadence moyenne : ${Math.round(metrics.averageCadence)} pas/min (objectif : 160+)`, (160 - metrics.averageCadence) / 160))
  for (const leg of ['left', 'right'] as const) if (metrics[leg].kneeContactDeg < THRESHOLDS.OVERSTRIDING_KNEE_DEG && metrics[leg].shinAngleContactDeg > THRESHOLDS.OVERSTRIDING_SHIN_DEG) recommendations.push(make('OVERSTRIDING', 'Rapprochez votre pied à la pose', 'moderate', `Flexion du genou à la pose : ${Math.round(metrics[leg].kneeContactDeg)}° ; angle du tibia : ${Math.round(metrics[leg].shinAngleContactDeg)}°`, (12 - metrics[leg].kneeContactDeg) / 12))
  if (metrics.left.impactG > THRESHOLDS.HARD_IMPACT_G || metrics.right.impactG > THRESHOLDS.HARD_IMPACT_G) recommendations.push(make('HARD_IMPACT', 'Adoucissez la réception', 'high', `Impact maximal à la pose : ${Math.round(Math.max(metrics.left.impactG, metrics.right.impactG))} g (objectif : moins de 8 g)`, (Math.max(metrics.left.impactG, metrics.right.impactG) - 8) / 8))
  if (metrics.left.contactMs > THRESHOLDS.LONG_CONTACT_MS || metrics.right.contactMs > THRESHOLDS.LONG_CONTACT_MS) recommendations.push(make('LONG_CONTACT', 'Réduisez le temps au sol', 'moderate', `Contact au sol : ${Math.round(Math.max(metrics.left.contactMs, metrics.right.contactMs))} ms (objectif : moins de 280 ms)`, (Math.max(metrics.left.contactMs, metrics.right.contactMs) - 280) / 280))
  if (metrics.left.kneePeakStanceDeg - metrics.left.kneeContactDeg < THRESHOLDS.STIFF_LANDING_RANGE_DEG || metrics.right.kneePeakStanceDeg - metrics.right.kneeContactDeg < THRESHOLDS.STIFF_LANDING_RANGE_DEG) recommendations.push(make('STIFF_LANDING', 'Fléchissez doucement le genou', 'moderate', 'La flexion de votre genou varie de moins de 15° pendant l’appui', 0.2))
  const keyMetrics = ['contactMs', 'impactG', 'kneeContactDeg'] as const
  const asymmetry = Math.max(...keyMetrics.map((key) => asymmetryPercent(metrics.left[key], metrics.right[key])))
  if (asymmetry > THRESHOLDS.ASYMMETRY_PERCENT) recommendations.push(make('ASYMMETRY', 'Observez votre équilibre gauche-droite', 'moderate', `Écart maximal entre les côtés : ${Math.round(asymmetry)} % (objectif : moins de 10 %)`, asymmetry / 100))
  const windows = compareStrideWindows(strides)
  const fatigue = Object.values(windows).some((item) => item.changePercent > THRESHOLDS.FATIGUE_PERCENT || item.changePercent < -THRESHOLDS.FATIGUE_PERCENT)
  if (fatigue) recommendations.push(make('FATIGUE', 'Gardez votre foulée en fin de course', 'moderate', 'Votre cadence ou votre réception a changé de plus de 10 % vers la fin', 0.15))
  const severityRank = { high: 0, moderate: 1, info: 2 }
  recommendations.sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || b.distance - a.distance)
  return { metrics, recommendations, fatigue: windows }
}
