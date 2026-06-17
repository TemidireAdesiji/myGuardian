import { loadYamnet, classify, YAMNET_SAMPLE_RATE, YAMNET_WINDOW_SAMPLES } from './yamnet'
import { THREAT_PROFILES } from '../lib/threatProfiles'
import { YAMNET_CLASS_NAMES } from '../lib/yamnetClasses'
import type { Sensitivity } from '../lib/types'

export interface SampleResult {
  /** Best-matching threat profile id/label, or null if nothing crossed threshold. */
  threatId: string | null
  threatLabel: string | null
  /** Group score for the matched (or strongest) threat, 0..1. */
  confidence: number
  /** Single highest-scoring YAMNet class over the whole clip, for display. */
  topClass: string
  topScore: number
}

const HOP = 8000 // ~0.5 s, mirrors the live engine

function resampleLinear(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return input
  const outLength = Math.max(1, Math.round((input.length * toRate) / fromRate))
  const out = new Float32Array(outLength)
  const step = (input.length - 1) / (outLength - 1 || 1)
  for (let i = 0; i < outLength; i++) {
    const pos = i * step
    const i0 = Math.floor(pos)
    const i1 = Math.min(i0 + 1, input.length - 1)
    const frac = pos - i0
    out[i] = input[i0] * (1 - frac) + input[i1] * frac
  }
  return out
}

/** Max-pool per-class scores across every analysis window of a decoded clip. */
async function peakScores(buffer: AudioBuffer): Promise<Float32Array> {
  const model = await loadYamnet()
  const mono = buffer.getChannelData(0)
  const wave = resampleLinear(mono, buffer.sampleRate, YAMNET_SAMPLE_RATE)

  const peak = new Float32Array(YAMNET_CLASS_NAMES.length)
  const accumulate = (scores: Float32Array) => {
    for (let i = 0; i < scores.length; i++) if (scores[i] > peak[i]) peak[i] = scores[i]
  }

  if (wave.length < YAMNET_WINDOW_SAMPLES) {
    const padded = new Float32Array(YAMNET_WINDOW_SAMPLES)
    padded.set(wave)
    accumulate(await classify(model, padded))
  } else {
    for (let off = 0; off + YAMNET_WINDOW_SAMPLES <= wave.length; off += HOP) {
      accumulate(await classify(model, wave.subarray(off, off + YAMNET_WINDOW_SAMPLES)))
    }
  }
  return peak
}

/**
 * Analyze a decoded sample exactly the way the live monitor would, and report
 * the strongest threat plus the single most likely sound. Used by the
 * onboarding demos so users see the real classifier react to real audio.
 */
export async function analyzeSample(
  buffer: AudioBuffer,
  sensitivity: Sensitivity = 'medium',
): Promise<SampleResult> {
  const peak = await peakScores(buffer)

  let topIdx = 0
  for (let i = 1; i < peak.length; i++) if (peak[i] > peak[topIdx]) topIdx = i

  let best: { id: string; label: string; score: number } | null = null
  for (const profile of THREAT_PROFILES) {
    const groupScore = Math.max(...profile.classIndices.map((i) => peak[i] ?? 0))
    const crosses = groupScore >= profile.thresholds[sensitivity]
    if (crosses && (!best || groupScore > best.score)) {
      best = { id: profile.id, label: profile.label, score: groupScore }
    }
  }

  return {
    threatId: best?.id ?? null,
    threatLabel: best?.label ?? null,
    confidence: best?.score ?? 0,
    topClass: YAMNET_CLASS_NAMES[topIdx],
    topScore: peak[topIdx],
  }
}

/** Fetch + decode an audio asset into an AudioBuffer using the given context. */
export async function loadAudioBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const res = await fetch(url)
  const arr = await res.arrayBuffer()
  return ctx.decodeAudioData(arr)
}
