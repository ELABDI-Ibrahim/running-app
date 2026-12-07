export type ProfileId = 'GOOD_FORM' | 'OVERSTRIDING' | 'LOW_CADENCE' | 'HARD_IMPACT' | 'ASYMMETRY' | 'LONG_CONTACT' | 'FATIGUE'
export type Profile = { id: ProfileId; name: string; description: string; cadence: number; kneeContact: number; shinAngle: number; impact: number; contactMs: number; rightContactScale: number; rightImpactScale: number; fatigue: boolean }
export const PROFILES: Record<ProfileId, Profile> = {
  GOOD_FORM: { id: 'GOOD_FORM', name: 'Balanced runner', description: 'Smooth, steady, and even on both sides.', cadence: 175, kneeContact: 20, shinAngle: 4, impact: 5, contactMs: 245, rightContactScale: 1, rightImpactScale: 1, fatigue: false },
  OVERSTRIDING: { id: 'OVERSTRIDING', name: 'Overstriding', description: 'A long reach and a straighter landing leg.', cadence: 174, kneeContact: 8, shinAngle: 15, impact: 5.5, contactMs: 260, rightContactScale: 1, rightImpactScale: 1, fatigue: false },
  LOW_CADENCE: { id: 'LOW_CADENCE', name: 'Easy turnover', description: 'A slower step rhythm than your target range.', cadence: 150, kneeContact: 20, shinAngle: 4, impact: 5, contactMs: 255, rightContactScale: 1, rightImpactScale: 1, fatigue: false },
  HARD_IMPACT: { id: 'HARD_IMPACT', name: 'Heavy landing', description: 'Sharper impact at foot contact.', cadence: 174, kneeContact: 20, shinAngle: 4, impact: 11, contactMs: 250, rightContactScale: 1, rightImpactScale: 1, fatigue: false },
  ASYMMETRY: { id: 'ASYMMETRY', name: 'Side-to-side difference', description: 'A little more time and force on the right.', cadence: 174, kneeContact: 20, shinAngle: 4, impact: 5, contactMs: 250, rightContactScale: 1.15, rightImpactScale: 1.2, fatigue: false },
  LONG_CONTACT: { id: 'LONG_CONTACT', name: 'Long ground contact', description: 'A longer push through each step.', cadence: 168, kneeContact: 20, shinAngle: 4, impact: 5.5, contactMs: 320, rightContactScale: 1, rightImpactScale: 1, fatigue: false },
  FATIGUE: { id: 'FATIGUE', name: 'Late-run fatigue', description: 'Form gradually softens as the run goes on.', cadence: 174, kneeContact: 20, shinAngle: 4, impact: 5, contactMs: 250, rightContactScale: 1, rightImpactScale: 1, fatigue: true },
}
