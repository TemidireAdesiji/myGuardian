export interface PhraseMatch {
  phrase: string
  transcript: string
}

export interface PhraseListenerCallbacks {
  onMatch: (match: PhraseMatch) => void
  onTranscript: (text: string) => void
  onUnsupported: () => void
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const curr = [i]
    for (let j = 1; j <= n; j++) {
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
    prev = curr
  }
  return prev[n]
}

/**
 * True when `phrase` appears in `transcript`, tolerating the kinds of small
 * mis-transcriptions speech recognition makes (compared word-window by
 * word-window with a Levenshtein similarity bar).
 */
export function transcriptContainsPhrase(transcript: string, phrase: string): boolean {
  const t = normalize(transcript)
  const p = normalize(phrase)
  if (!t || !p) return false
  if (t.includes(p)) return true

  const tWords = t.split(' ')
  const pWordCount = p.split(' ').length
  for (let i = 0; i + pWordCount <= tWords.length; i++) {
    const window = tWords.slice(i, i + pWordCount).join(' ')
    const dist = levenshtein(window, p)
    const similarity = 1 - dist / Math.max(window.length, p.length)
    if (similarity >= 0.8) return true
  }
  return false
}

/**
 * Continuous speech recognition that watches for distress phrases.
 *
 * Uses the Web Speech API. Note that in most browsers recognition is performed
 * by an OS/vendor speech service rather than fully on-device.
 */
export class PhraseListener {
  private recognition: SpeechRecognition | null = null
  private active = false
  private restartTimer: ReturnType<typeof setTimeout> | null = null
  private getPhrases: () => string[]

  constructor(
    getPhrases: () => string[],
    private callbacks: PhraseListenerCallbacks,
  ) {
    this.getPhrases = getPhrases
  }

  static isSupported(): boolean {
    return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
  }

  start(): void {
    if (this.active) return
    const Ctor =
      window.SpeechRecognition ??
      (window as Window & { webkitSpeechRecognition?: typeof SpeechRecognition })
        .webkitSpeechRecognition
    if (!Ctor) {
      this.callbacks.onUnsupported()
      return
    }
    this.active = true

    const rec = new Ctor()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = navigator.language || 'en-US'

    rec.onresult = (event: SpeechRecognitionEvent) => {
      // Examine the freshest material: everything from the first changed result on.
      let recent = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        recent += ` ${event.results[i][0].transcript}`
      }
      recent = recent.trim()
      if (!recent) return
      this.callbacks.onTranscript(recent)
      for (const phrase of this.getPhrases()) {
        if (transcriptContainsPhrase(recent, phrase)) {
          this.callbacks.onMatch({ phrase, transcript: recent })
          break
        }
      }
    }

    // Recognition services stop themselves after silence or ~60 s; keep it alive.
    rec.onend = () => {
      if (this.active) {
        this.restartTimer = setTimeout(() => {
          if (this.active) {
            try {
              rec.start()
            } catch {
              // Already started — fine.
            }
          }
        }, 300)
      }
    }
    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.active = false
        this.callbacks.onUnsupported()
      }
      // Other errors ('no-speech', 'network', 'aborted') recover via onend.
    }

    this.recognition = rec
    rec.start()
  }

  stop(): void {
    this.active = false
    if (this.restartTimer) clearTimeout(this.restartTimer)
    this.recognition?.stop()
    this.recognition = null
  }
}
