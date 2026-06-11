import { THREAT_PROFILES, type ThreatProfile } from '../lib/threatProfiles'
import type { Sensitivity } from '../lib/types'

export interface ThreatDetection {
  profile: ThreatProfile
  confidence: number
}

/**
 * Stateful scorer: tracks consecutive above-threshold windows per threat
 * profile so sustained sounds need to persist before triggering.
 */
export class ThreatDetector {
  private hitCounts = new Map<string, number>()

  reset(): void {
    this.hitCounts.clear()
  }

  /** Feed one window of YAMNet scores; returns any profiles that just triggered. */
  update(scores: Float32Array, sensitivity: Sensitivity): ThreatDetection[] {
    const detections: ThreatDetection[] = []
    for (const profile of THREAT_PROFILES) {
      let groupScore = 0
      for (const idx of profile.classIndices) {
        if (scores[idx] > groupScore) groupScore = scores[idx]
      }
      if (groupScore >= profile.thresholds[sensitivity]) {
        const hits = (this.hitCounts.get(profile.id) ?? 0) + 1
        this.hitCounts.set(profile.id, hits)
        if (hits >= profile.consecutiveHits) {
          this.hitCounts.set(profile.id, 0)
          detections.push({ profile, confidence: groupScore })
        }
      } else {
        this.hitCounts.set(profile.id, 0)
      }
    }
    // Strongest detection first, so the alert reports the most confident threat.
    return detections.sort((a, b) => b.confidence - a.confidence)
  }
}
