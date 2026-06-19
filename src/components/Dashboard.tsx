import { Shield, ShieldCheck, Loader2, Mic, AudioWaveform, Siren, Users, MessageSquareText, AlertTriangle } from 'lucide-react'
import { useGuardianStore } from '../lib/store'
import { guardian } from '../lib/guardian'
import { describeTrigger } from '../alerts/dispatch'
import { Card } from './ui'

export function Dashboard({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const guardState = useGuardianStore((s) => s.guardState)
  const guardError = useGuardianStore((s) => s.guardError)
  const modelStatus = useGuardianStore((s) => s.modelStatus)
  const speechSupported = useGuardianStore((s) => s.speechSupported)
  const settings = useGuardianStore((s) => s.settings)
  const contacts = useGuardianStore((s) => s.contacts)
  const phrases = useGuardianStore((s) => s.phrases)
  const audioLevel = useGuardianStore((s) => s.audioLevel)
  const topSounds = useGuardianStore((s) => s.topSounds)
  const lastTranscript = useGuardianStore((s) => s.lastTranscript)
  const alerts = useGuardianStore((s) => s.alerts)

  const guarding = guardState === 'guarding'
  const starting = guardState === 'starting'
  const enabledPhrases = phrases.filter((p) => p.enabled).length
  const recentAlerts = alerts.slice(0, 3)

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      {/* ---- Guard control ---- */}
      <Card className="flex flex-col items-center justify-center py-10">
        <button
          onClick={() => (guarding || starting ? guardian.stopGuarding() : void guardian.startGuarding())}
          disabled={starting}
          aria-label={guarding ? 'Stop guarding' : 'Start guarding'}
          className={`group relative flex h-44 w-44 items-center justify-center rounded-full border-2 transition-all duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/25 ${
            guarding
              ? 'guard-ring border-emerald-500 bg-emerald-50 text-emerald-600 shadow-[0_0_70px_-12px_rgb(16_185_129/0.5)]'
              : starting
                ? 'border-emerald-200 bg-emerald-50/50 text-emerald-500'
                : 'border-emerald-300 bg-emerald-50/60 text-emerald-600 shadow-sm shadow-emerald-600/10 hover:border-emerald-500 hover:bg-emerald-100/70 hover:shadow-lg hover:shadow-emerald-600/20 active:scale-[0.98]'
          }`}
        >
          <div className="flex flex-col items-center gap-2">
            {starting ? (
              <Loader2 className="h-12 w-12 animate-spin" />
            ) : guarding ? (
              <ShieldCheck className="h-12 w-12" />
            ) : (
              <Shield className="h-12 w-12" />
            )}
            <span className="text-sm font-semibold tracking-wide">
              {starting ? 'Starting…' : guarding ? 'Guarding' : 'Tap to guard'}
            </span>
          </div>
        </button>

        <p className="mt-6 max-w-xs text-center text-sm leading-relaxed text-slate-500">
          {guarding
            ? 'Listening for your distress phrases and ambient threat sounds. Everything stays on this device.'
            : 'Arm MyGuardian to passively listen for distress phrases and threat sounds like gunshots, screams, and breaking glass.'}
        </p>

        {guardError && (
          <p className="mt-3 max-w-sm rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs text-rose-600">
            {guardError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
          <StatusChip
            ok={modelStatus === 'ready'}
            busy={modelStatus === 'loading'}
            label={
              modelStatus === 'loading'
                ? 'Loading YAMNet…'
                : modelStatus === 'ready'
                  ? 'Sound AI ready'
                  : modelStatus === 'failed'
                    ? 'Sound AI failed'
                    : 'Sound AI idle'
            }
            icon={<AudioWaveform className="h-3.5 w-3.5" />}
          />
          <StatusChip
            ok={speechSupported && guarding && settings.phraseDetection}
            busy={false}
            label={
              !speechSupported
                ? 'Speech recognition unavailable'
                : settings.phraseDetection
                  ? guarding
                    ? 'Phrase listening on'
                    : 'Phrase listening armed'
                  : 'Phrase listening off'
            }
            icon={<Mic className="h-3.5 w-3.5" />}
          />
        </div>

        <button
          onClick={() => guardian.trigger({ kind: 'manual' })}
          className="mt-8 inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-100 active:scale-[0.99]"
        >
          <Siren className="h-4 w-4" />
          SOS — alert my circle now
        </button>
      </Card>

      <div className="flex flex-col gap-5">
        {/* ---- Live monitor ---- */}
        <Card title="Live monitor">
          {guarding ? (
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                  <span>Microphone level</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-[width] duration-150"
                    style={{ width: `${Math.round(audioLevel * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs text-slate-500">Sounds detected</p>
                {topSounds.length === 0 ? (
                  <p className="text-sm text-slate-500">Quiet — nothing notable.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {topSounds.map((s) => (
                      <li key={s.label} className="flex items-center gap-3 text-sm">
                        <span className="flex-1 truncate text-slate-700">{s.label}</span>
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-sky-500"
                            style={{ width: `${Math.round(s.score * 100)}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-xs tabular-nums text-slate-500">
                          {Math.round(s.score * 100)}%
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {settings.phraseDetection && speechSupported && (
                <div>
                  <p className="mb-1 text-xs text-slate-500">Heard speech</p>
                  <p className="min-h-5 text-sm text-slate-500 italic">
                    {lastTranscript ? `“…${lastTranscript}”` : 'Listening…'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="py-4 text-sm text-slate-500">
              Start guarding to see live audio analysis here.
            </p>
          )}
        </Card>

        {/* ---- Readiness ---- */}
        <Card title="Readiness">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onNavigate('circle')}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <Users className="mb-2 h-5 w-5 text-emerald-600" />
              <p className="text-2xl font-semibold tabular-nums text-slate-900">{contacts.length}</p>
              <p className="text-xs text-slate-500">trusted contacts</p>
              {contacts.length === 0 && (
                <p className="mt-1 text-[11px] font-medium text-amber-600">Add at least one →</p>
              )}
            </button>
            <button
              onClick={() => onNavigate('phrases')}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <MessageSquareText className="mb-2 h-5 w-5 text-emerald-600" />
              <p className="text-2xl font-semibold tabular-nums text-slate-900">{enabledPhrases}</p>
              <p className="text-xs text-slate-500">distress phrases armed</p>
              {enabledPhrases === 0 && (
                <p className="mt-1 text-[11px] font-medium text-amber-600">Set one up →</p>
              )}
            </button>
          </div>
        </Card>

        {/* ---- Recent alerts ---- */}
        <Card
          title="Recent alerts"
          action={
            alerts.length > 0 && (
              <button
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
              >
                View all
              </button>
            )
          }
        >
          {recentAlerts.length === 0 ? (
            <p className="py-2 text-sm text-slate-500">No alerts yet — that’s a good thing.</p>
          ) : (
            <ul className="space-y-2">
              {recentAlerts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 text-sm">
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 ${
                      a.status === 'sent' ? 'text-rose-500' : 'text-slate-300'
                    }`}
                  />
                  <span className="flex-1 truncate text-slate-700">{describeTrigger(a)}</span>
                  <span className="text-xs whitespace-nowrap text-slate-500">
                    {new Date(a.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

function StatusChip({
  ok,
  busy,
  label,
  icon,
}: {
  ok: boolean
  busy: boolean
  label: string
  icon: React.ReactNode
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${
        busy
          ? 'border-sky-200 bg-sky-50 text-sky-700'
          : ok
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-slate-200 bg-slate-50 text-slate-500'
      }`}
    >
      {icon}
      {label}
    </span>
  )
}
