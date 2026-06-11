import type { Sensitivity } from './types'

/**
 * Groups of YAMNet output classes that count as a threat, with per-sensitivity
 * score thresholds. Indices refer to yamnet_class_map.csv (see yamnetClasses.ts).
 */
export interface ThreatProfile {
  id: string
  label: string
  classIndices: number[]
  thresholds: Record<Sensitivity, number>
  /**
   * Number of consecutive inference windows the group score must stay above
   * threshold before triggering. 1 for transient sounds (a gunshot is over in
   * a single window), 2+ for sustained ones to filter false positives.
   */
  consecutiveHits: number
}

export const THREAT_PROFILES: ThreatProfile[] = [
  {
    id: 'gunshot',
    label: 'Gunshot',
    // Gunshot/gunfire, Machine gun, Fusillade, Artillery fire
    classIndices: [421, 422, 423, 424],
    thresholds: { low: 0.6, medium: 0.4, high: 0.25 },
    consecutiveHits: 1,
  },
  {
    id: 'explosion',
    label: 'Explosion',
    classIndices: [420],
    thresholds: { low: 0.65, medium: 0.45, high: 0.3 },
    consecutiveHits: 1,
  },
  {
    id: 'scream',
    label: 'Screaming',
    // Screaming; Yell contributes only at a much higher bar via its own entry
    classIndices: [11],
    thresholds: { low: 0.55, medium: 0.35, high: 0.2 },
    consecutiveHits: 2,
  },
  {
    id: 'glass',
    label: 'Glass breaking',
    // Shatter, Smash/crash, Breaking
    classIndices: [437, 463, 464],
    thresholds: { low: 0.6, medium: 0.4, high: 0.25 },
    consecutiveHits: 1,
  },
]

/** Classes worth surfacing in the live monitor even when below alert thresholds. */
export const MONITOR_CLASS_INDICES = new Set(
  THREAT_PROFILES.flatMap((p) => p.classIndices),
)
