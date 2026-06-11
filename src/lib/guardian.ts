import { ThreatSoundEngine } from '../audio/engine'
import { ThreatDetector } from '../audio/detector'
import { PhraseListener } from '../speech/phraseListener'
import { getCurrentLocation, postToWebhook } from '../alerts/dispatch'
import { YAMNET_CLASS_NAMES } from './yamnetClasses'
import { useGuardianStore } from './store'
import type { AlertRecord, AlertTrigger, SoundReading } from './types'

/** Ignore re-triggers for a bit after an alert resolves, so one incident = one alert. */
const RETRIGGER_COOLDOWN_MS = 60_000

const store = useGuardianStore

class GuardianController {
  private engine: ThreatSoundEngine | null = null
  private phraseListener: PhraseListener | null = null
  private detector = new ThreatDetector()
  private countdownTimer: ReturnType<typeof setTimeout> | null = null
  private sirenCtx: AudioContext | null = null
  private lastResolvedAt = 0

  async startGuarding(): Promise<void> {
    const s = store.getState()
    if (s.guardState === 'guarding' || s.guardState === 'starting') return
    store.setState({ guardState: 'starting', guardError: null })

    try {
      if (s.settings.soundDetection) {
        store.setState({ modelStatus: 'loading' })
        this.detector.reset()
        this.engine = new ThreatSoundEngine({
          onScores: (scores) => this.handleScores(scores),
          onLevel: (rms) => store.setState({ audioLevel: Math.min(1, rms * 6) }),
          onError: (message) => console.error('inference error:', message),
        })
        await this.engine.start()
        store.setState({ modelStatus: 'ready' })
      }

      if (s.settings.phraseDetection && PhraseListener.isSupported()) {
        this.phraseListener = new PhraseListener(
          () =>
            store
              .getState()
              .phrases.filter((p) => p.enabled)
              .map((p) => p.text),
          {
            onMatch: ({ phrase, transcript }) =>
              this.trigger({ kind: 'phrase', phrase, transcript }),
            onTranscript: (text) =>
              store.setState({ lastTranscript: text.slice(-140) }),
            onUnsupported: () => store.setState({ speechSupported: false }),
          },
        )
        this.phraseListener.start()
      }

      store.setState({ guardState: 'guarding' })
    } catch (err) {
      this.teardownListeners()
      store.setState({
        guardState: 'error',
        modelStatus: store.getState().modelStatus === 'loading' ? 'failed' : store.getState().modelStatus,
        guardError:
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Microphone access was denied. Allow it in your browser settings to guard.'
            : err instanceof Error
              ? err.message
              : 'Could not start guarding.',
      })
    }
  }

  stopGuarding(): void {
    this.teardownListeners()
    store.setState({ guardState: 'idle', audioLevel: 0, topSounds: [], lastTranscript: '' })
  }

  private teardownListeners(): void {
    this.engine?.stop()
    this.engine = null
    this.phraseListener?.stop()
    this.phraseListener = null
  }

  private handleScores(scores: Float32Array): void {
    const top: SoundReading[] = []
    for (let i = 0; i < scores.length; i++) {
      if (scores[i] > 0.1) top.push({ label: YAMNET_CLASS_NAMES[i], score: scores[i] })
    }
    top.sort((a, b) => b.score - a.score)
    store.setState({ topSounds: top.slice(0, 3) })

    const detections = this.detector.update(scores, store.getState().settings.sensitivity)
    if (detections.length > 0) {
      const d = detections[0]
      this.trigger({
        kind: 'sound',
        threatId: d.profile.id,
        label: d.profile.label,
        confidence: d.confidence,
      })
    }
  }

  /** Begin the alert lifecycle: countdown overlay -> (cancel | dispatch). */
  trigger(trigger: AlertTrigger): void {
    const s = store.getState()
    if (s.activeAlert) return
    if (trigger.kind !== 'manual' && Date.now() - this.lastResolvedAt < RETRIGGER_COOLDOWN_MS)
      return

    const alert: AlertRecord = {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
      createdAt: Date.now(),
      trigger,
      location: null,
      status: 'countdown',
      notified: [],
      channels: [],
    }
    const countdownMs = Math.max(0, s.settings.countdownSeconds) * 1000
    store.setState({ activeAlert: alert, countdownEndsAt: Date.now() + countdownMs })
    s.upsertAlert(alert)

    // Start acquiring location immediately — it can take a few seconds.
    void getCurrentLocation().then((loc) => {
      const current = store.getState().activeAlert
      if (current?.id === alert.id) {
        const updated = { ...current, location: loc }
        store.setState({ activeAlert: updated })
        store.getState().upsertAlert(updated)
      }
    })

    if (s.settings.sirenDuringCountdown) this.startSiren()
    this.countdownTimer = setTimeout(() => void this.send(alert.id), countdownMs)
  }

  cancelActiveAlert(): void {
    const { activeAlert, upsertAlert } = store.getState()
    if (!activeAlert) return
    if (this.countdownTimer) clearTimeout(this.countdownTimer)
    this.stopSiren()
    if (activeAlert.status === 'countdown') {
      upsertAlert({ ...activeAlert, status: 'cancelled' })
    }
    this.lastResolvedAt = Date.now()
    store.setState({ activeAlert: null, countdownEndsAt: null })
  }

  private async send(alertId: string): Promise<void> {
    this.stopSiren()
    const s = store.getState()
    const alert = s.activeAlert
    if (!alert || alert.id !== alertId || alert.status !== 'countdown') return

    const channels: string[] = []
    if (s.settings.webhookUrl) {
      const ok = await postToWebhook(s.settings.webhookUrl, alert, s.contacts)
      if (ok) channels.push('webhook')
    }

    const current = store.getState().activeAlert
    if (!current || current.id !== alertId) return
    const sent: AlertRecord = {
      ...current,
      status: 'sent',
      channels,
      notified: s.contacts.map((c) => c.name),
    }
    store.setState({ activeAlert: sent, countdownEndsAt: null })
    s.upsertAlert(sent)
    this.lastResolvedAt = Date.now()
  }

  /** Dismiss the "alert sent" overlay (history keeps the record). */
  dismissSentAlert(): void {
    this.lastResolvedAt = Date.now()
    store.setState({ activeAlert: null, countdownEndsAt: null })
  }

  private startSiren(): void {
    try {
      this.sirenCtx = new AudioContext()
      const osc = this.sirenCtx.createOscillator()
      const gain = this.sirenCtx.createGain()
      osc.type = 'square'
      osc.frequency.value = 880
      gain.gain.value = 0.18
      // Two-tone sweep so it reads as an alarm rather than a beep.
      const lfo = this.sirenCtx.createOscillator()
      const lfoGain = this.sirenCtx.createGain()
      lfo.frequency.value = 2.5
      lfoGain.gain.value = 220
      lfo.connect(lfoGain)
      lfoGain.connect(osc.frequency)
      osc.connect(gain)
      gain.connect(this.sirenCtx.destination)
      osc.start()
      lfo.start()
    } catch {
      // Audio output blocked — the visual countdown still runs.
    }
  }

  private stopSiren(): void {
    void this.sirenCtx?.close()
    this.sirenCtx = null
  }
}

export const guardian = new GuardianController()
