export interface Contact {
  id: string
  name: string
  phone: string
  email?: string
}

export interface DistressPhrase {
  id: string
  text: string
  enabled: boolean
}

export type Sensitivity = 'low' | 'medium' | 'high'

export interface Settings {
  sensitivity: Sensitivity
  countdownSeconds: number
  webhookUrl: string
  soundDetection: boolean
  phraseDetection: boolean
  sirenDuringCountdown: boolean
}

export interface AlertLocation {
  lat: number
  lng: number
  accuracy: number
}

export type AlertTrigger =
  | { kind: 'phrase'; phrase: string; transcript: string }
  | { kind: 'sound'; threatId: string; label: string; confidence: number }
  | { kind: 'manual' }

export type AlertStatus = 'countdown' | 'sent' | 'cancelled'

export interface AlertRecord {
  id: string
  createdAt: number
  trigger: AlertTrigger
  location: AlertLocation | null
  status: AlertStatus
  /** Names of contacts the alert was addressed to when it was sent. */
  notified: string[]
  /** Channels the alert actually went out on (e.g. 'webhook'). */
  channels: string[]
}

export type GuardState = 'idle' | 'starting' | 'guarding' | 'error'

export interface SoundReading {
  label: string
  score: number
}
