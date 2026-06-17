import { Play } from 'lucide-react'
import { useGuardianStore } from '../lib/store'
import type { Sensitivity } from '../lib/types'
import { Card, inputClass } from './ui'

const SENSITIVITIES: { value: Sensitivity; label: string; hint: string }[] = [
  { value: 'low', label: 'Low', hint: 'Fewer false alarms, may miss quiet events' },
  { value: 'medium', label: 'Medium', hint: 'Balanced (recommended)' },
  { value: 'high', label: 'High', hint: 'Catches more, more false alarms' },
]

export function Settings() {
  const settings = useGuardianStore((s) => s.settings)
  const updateSettings = useGuardianStore((s) => s.updateSettings)
  const setOnboarded = useGuardianStore((s) => s.setOnboarded)

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Detection">
        <div className="space-y-5">
          <Toggle
            label="Threat sound detection"
            hint="On-device YAMNet model listens for gunshots, screams, explosions and breaking glass."
            checked={settings.soundDetection}
            onChange={(v) => updateSettings({ soundDetection: v })}
          />
          <Toggle
            label="Distress phrase detection"
            hint="Speech recognition listens for your custom phrases."
            checked={settings.phraseDetection}
            onChange={(v) => updateSettings({ phraseDetection: v })}
          />

          <div>
            <p className="mb-2 text-sm font-medium text-slate-200">Sound sensitivity</p>
            <div className="grid grid-cols-3 gap-2">
              {SENSITIVITIES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => updateSettings({ sensitivity: s.value })}
                  className={`rounded-xl border px-3 py-2 text-sm transition ${
                    settings.sensitivity === s.value
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {SENSITIVITIES.find((s) => s.value === settings.sensitivity)?.hint}
            </p>
          </div>
        </div>
      </Card>

      <Card title="Alerting">
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-200">
              Cancel window: {settings.countdownSeconds}s
            </p>
            <input
              type="range"
              min={0}
              max={30}
              step={1}
              value={settings.countdownSeconds}
              onChange={(e) => updateSettings({ countdownSeconds: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              How long you have to cancel a false alarm before the alert goes out.
            </p>
          </div>

          <Toggle
            label="Sound siren during countdown"
            hint="Plays a loud alarm tone while the cancel window runs — can deter an attacker, or give you away."
            checked={settings.sirenDuringCountdown}
            onChange={(v) => updateSettings({ sirenDuringCountdown: v })}
          />

          <div>
            <p className="mb-2 text-sm font-medium text-slate-200">Alert webhook URL</p>
            <input
              className={inputClass}
              type="url"
              placeholder="https://hooks.example.com/myguardian"
              value={settings.webhookUrl}
              onChange={(e) => updateSettings({ webhookUrl: e.target.value.trim() })}
            />
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Alerts POST a JSON payload (message, trigger, time, location, contacts) here so a
              relay like a Twilio Function, Zapier, or IFTTT can text your circle automatically.
              Without one, the app prepares one-tap SMS messages for you to send.
            </p>
          </div>
        </div>
      </Card>

      <Card title="Privacy" className="lg:col-span-2">
        <p className="text-sm leading-relaxed text-slate-400">
          Threat sound analysis runs entirely on this device — audio never leaves it. Distress
          phrase detection uses your browser’s speech recognition, which on some platforms is
          processed by the OS vendor’s speech service. Contacts, phrases, settings, and alert
          history are stored only in this browser’s local storage. The only network calls
          MyGuardian makes are downloading the YAMNet model and delivering alerts to your webhook,
          if you configure one.
        </p>
        <button
          onClick={() => setOnboarded(false)}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
        >
          <Play className="h-4 w-4" />
          Replay the intro & sound demos
        </button>
      </Card>
    </div>
  )
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-200">{label}</p>
        <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-emerald-500' : 'bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
            checked ? 'left-[1.375rem]' : 'left-0.5'
          }`}
        />
      </button>
    </div>
  )
}
