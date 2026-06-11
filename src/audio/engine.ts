import type { GraphModel } from '@tensorflow/tfjs'
import { classify, loadYamnet, YAMNET_SAMPLE_RATE, YAMNET_WINDOW_SAMPLES } from './yamnet'

export interface EngineCallbacks {
  /** Per-class YAMNet scores (length 521), max-pooled over the last ~1 s window. */
  onScores: (scores: Float32Array) => void
  /** RMS level of the most recent audio block, 0..1-ish. */
  onLevel: (rms: number) => void
  onError: (message: string) => void
}

/** Run inference roughly twice a second. */
const HOP_SAMPLES = 8000

/**
 * Captures microphone audio, maintains a rolling ~1 s window resampled to
 * 16 kHz, and runs YAMNet over it on a fixed hop.
 */
export class ThreatSoundEngine {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private processor: ScriptProcessorNode | null = null
  private model: GraphModel | null = null

  private ring = new Float32Array(YAMNET_WINDOW_SAMPLES)
  private ringFilled = 0
  private samplesSinceInference = 0
  private inferring = false
  private running = false

  constructor(private callbacks: EngineCallbacks) {}

  async start(): Promise<void> {
    if (this.running) return
    this.model = await loadYamnet()

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: true,
      },
    })

    // Ask the context for 16 kHz directly; browsers that refuse get manual resampling.
    try {
      this.ctx = new AudioContext({ sampleRate: YAMNET_SAMPLE_RATE })
    } catch {
      this.ctx = new AudioContext()
    }
    await this.ctx.resume()

    this.source = this.ctx.createMediaStreamSource(this.stream)
    this.processor = this.ctx.createScriptProcessor(4096, 1, 1)
    this.processor.onaudioprocess = (e) => this.handleBlock(e.inputBuffer.getChannelData(0))
    this.source.connect(this.processor)
    // ScriptProcessor only fires when connected to the destination; route it
    // through a muted gain so nothing is audible.
    const mute = this.ctx.createGain()
    mute.gain.value = 0
    this.processor.connect(mute)
    mute.connect(this.ctx.destination)

    this.ringFilled = 0
    this.samplesSinceInference = 0
    this.running = true
  }

  stop(): void {
    this.running = false
    this.processor?.disconnect()
    this.source?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    void this.ctx?.close()
    this.processor = null
    this.source = null
    this.stream = null
    this.ctx = null
  }

  private handleBlock(block: Float32Array): void {
    if (!this.running || !this.ctx) return

    let sum = 0
    for (let i = 0; i < block.length; i++) sum += block[i] * block[i]
    this.callbacks.onLevel(Math.sqrt(sum / block.length))

    const data =
      this.ctx.sampleRate === YAMNET_SAMPLE_RATE
        ? block
        : resampleLinear(block, this.ctx.sampleRate, YAMNET_SAMPLE_RATE)

    this.pushSamples(data)
    this.samplesSinceInference += data.length
    if (
      this.ringFilled >= YAMNET_WINDOW_SAMPLES &&
      this.samplesSinceInference >= HOP_SAMPLES &&
      !this.inferring
    ) {
      this.samplesSinceInference = 0
      this.runInference()
    }
  }

  private pushSamples(data: Float32Array): void {
    const n = data.length
    if (n >= this.ring.length) {
      this.ring.set(data.subarray(n - this.ring.length))
    } else {
      this.ring.copyWithin(0, n)
      this.ring.set(data, this.ring.length - n)
    }
    this.ringFilled = Math.min(this.ringFilled + n, this.ring.length)
  }

  private runInference(): void {
    if (!this.model) return
    this.inferring = true
    // Copy so the ring can keep moving while the model runs.
    const window = this.ring.slice()
    classify(this.model, window)
      .then((scores) => {
        if (this.running) this.callbacks.onScores(scores)
      })
      .catch((err) => {
        this.callbacks.onError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        this.inferring = false
      })
  }
}

function resampleLinear(input: Float32Array, fromRate: number, toRate: number): Float32Array {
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
