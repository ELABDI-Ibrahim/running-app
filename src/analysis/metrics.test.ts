import { asymmetryPercent, fatigueChange } from './metrics'
import { cadenceFromContacts, detectInitialContacts } from './strideDetection'
import { analyzeStrides } from './rules'
import { generateSession } from '../mock/gaitGenerator'
import { PROFILES, type ProfileId } from '../mock/profiles'

describe('running form analysis', () => {
  it.each(Object.keys(PROFILES) as ProfileId[])('flags the expected profile: %s', (profile) => {
    const result = analyzeStrides(generateSession(60, profile, 123).strides)
    if (profile === 'GOOD_FORM') expect(result.recommendations.filter((item) => item.severity !== 'info')).toHaveLength(0)
    else expect(result.recommendations.length).toBeGreaterThan(0)
    const expected: Partial<Record<ProfileId, string>> = { OVERSTRIDING: 'OVERSTRIDING', LOW_CADENCE: 'LOW_CADENCE', HARD_IMPACT: 'HARD_IMPACT', ASYMMETRY: 'ASYMMETRY', LONG_CONTACT: 'LONG_CONTACT', FATIGUE: 'FATIGUE' }
    const expectedRule = expected[profile]
    if (expectedRule) expect(result.recommendations.some((item) => item.id === expectedRule)).toBe(true)
  })
  it('detects a 175 ± 3 step rhythm from mock shin samples', () => {
    const { samples } = generateSession(60, 'GOOD_FORM', 123)
    const contacts = [...detectInitialContacts(samples, 'left'), ...detectInitialContacts(samples, 'right')].sort((a, b) => a - b)
    expect(cadenceFromContacts(contacts)).toBeGreaterThanOrEqual(172)
    expect(cadenceFromContacts(contacts)).toBeLessThanOrEqual(178)
  })
  it('calculates asymmetry from hand-made values', () => { expect(asymmetryPercent(100, 120)).toBeCloseTo(18.18, 1) })
  it('calculates fatigue change from hand-made values', () => { expect(fatigueChange(170, 150)).toBeCloseTo(-11.76, 1) })
})
