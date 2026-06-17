import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  AlertRecord,
  Contact,
  DistressPhrase,
  GuardState,
  Settings,
  SoundReading,
} from './types'

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 'medium',
  countdownSeconds: 10,
  webhookUrl: '',
  soundDetection: true,
  phraseDetection: true,
  sirenDuringCountdown: false,
}

interface GuardianStore {
  // ----- persisted -----
  onboarded: boolean
  contacts: Contact[]
  phrases: DistressPhrase[]
  settings: Settings
  alerts: AlertRecord[]

  // ----- session only -----
  guardState: GuardState
  guardError: string | null
  modelStatus: 'unloaded' | 'loading' | 'ready' | 'failed'
  speechSupported: boolean
  audioLevel: number
  topSounds: SoundReading[]
  lastTranscript: string
  activeAlert: AlertRecord | null
  countdownEndsAt: number | null

  setOnboarded: (v: boolean) => void
  addContact: (c: Omit<Contact, 'id'>) => void
  removeContact: (id: string) => void
  addPhrase: (text: string) => void
  togglePhrase: (id: string) => void
  removePhrase: (id: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  upsertAlert: (alert: AlertRecord) => void
  clearAlerts: () => void
}

const newId = () =>
  crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`

export const useGuardianStore = create<GuardianStore>()(
  persist(
    (set) => ({
      onboarded: false,
      contacts: [],
      phrases: [],
      settings: DEFAULT_SETTINGS,
      alerts: [],

      guardState: 'idle',
      guardError: null,
      modelStatus: 'unloaded',
      speechSupported:
        typeof window !== 'undefined' &&
        ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window),
      audioLevel: 0,
      topSounds: [],
      lastTranscript: '',
      activeAlert: null,
      countdownEndsAt: null,

      setOnboarded: (v) => set({ onboarded: v }),
      addContact: (c) =>
        set((s) => ({ contacts: [...s.contacts, { ...c, id: newId() }] })),
      removeContact: (id) =>
        set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) })),
      addPhrase: (text) =>
        set((s) => ({
          phrases: [...s.phrases, { id: newId(), text: text.trim(), enabled: true }],
        })),
      togglePhrase: (id) =>
        set((s) => ({
          phrases: s.phrases.map((p) =>
            p.id === id ? { ...p, enabled: !p.enabled } : p,
          ),
        })),
      removePhrase: (id) =>
        set((s) => ({ phrases: s.phrases.filter((p) => p.id !== id) })),
      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),
      upsertAlert: (alert) =>
        set((s) => {
          const exists = s.alerts.some((a) => a.id === alert.id)
          return {
            alerts: exists
              ? s.alerts.map((a) => (a.id === alert.id ? alert : a))
              : [alert, ...s.alerts].slice(0, 100),
          }
        }),
      clearAlerts: () => set({ alerts: [] }),
    }),
    {
      name: 'myguardian',
      partialize: (s) => ({
        onboarded: s.onboarded,
        contacts: s.contacts,
        phrases: s.phrases,
        settings: s.settings,
        alerts: s.alerts,
      }),
      merge: (persisted, current) => ({
        ...current,
        ...(persisted as Partial<GuardianStore>),
        settings: {
          ...DEFAULT_SETTINGS,
          ...((persisted as Partial<GuardianStore>)?.settings ?? {}),
        },
      }),
    },
  ),
)
