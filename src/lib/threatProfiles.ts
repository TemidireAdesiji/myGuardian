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

// Thresholds below were calibrated empirically: real-world recordings of each
// threat were run through the bundled YAMNet model alongside hard negatives
// (crying baby, dog, clapping, thunderstorm, door knock). The numbers sit in
// the gap between the lowest true-positive score and the highest negative —
// e.g. real screams scored ~0.94 while a crying baby (the closest negative)
// peaked at 0.25, so even "high" sensitivity stays clear of it.
export const THREAT_PROFILES: ThreatProfile[] = [
  {
    id: 'gunshot',
    label: 'Gunshot',
    // Gunshot/gunfire, Machine gun, Fusillade, Artillery fire
    classIndices: [421, 422, 423, 424],
    // True positives ~0.96, negatives <0.02 — wide margin.
    thresholds: { low: 0.5, medium: 0.35, high: 0.22 },
    consecutiveHits: 1,
  },
  {
    id: 'explosion',
    label: 'Explosion',
    // Explosion, Fireworks, Eruption, Boom — real blasts light up this cluster,
    // not just the lone "Explosion" class.
    classIndices: [420, 426, 429, 430],
    // True positives ~0.99, thunderstorm (closest negative) ~0.12.
    thresholds: { low: 0.6, medium: 0.45, high: 0.3 },
    consecutiveHits: 1,
  },
  {
    id: 'scream',
    label: 'Screaming',
    // Screaming + Yell. Kept tighter and requiring two consecutive windows
    // because a crying baby is the nearest false positive.
    classIndices: [11, 9],
    thresholds: { low: 0.7, medium: 0.5, high: 0.38 },
    consecutiveHits: 2,
  },
  {
    id: 'glass',
    label: 'Glass breaking',
    // Glass, Shatter, Smash/crash, Breaking. Adding the base "Glass" class
    // (435) was the single biggest fix — breaking-glass recordings peak there.
    classIndices: [435, 437, 463, 464],
    // True positives ~0.9, negatives <0.05.
    thresholds: { low: 0.55, medium: 0.4, high: 0.25 },
    consecutiveHits: 1,
  },
]

/** Classes worth surfacing in the live monitor even when below alert thresholds. */
export const MONITOR_CLASS_INDICES = new Set(
  THREAT_PROFILES.flatMap((p) => p.classIndices),
)
