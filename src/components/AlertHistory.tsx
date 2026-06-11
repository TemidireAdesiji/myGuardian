import { History, MapPin, Mic, AudioWaveform, Siren, Trash2 } from 'lucide-react'
import { useGuardianStore } from '../lib/store'
import { describeTrigger, mapsUrl } from '../alerts/dispatch'
import type { AlertRecord } from '../lib/types'
import { Card, EmptyState } from './ui'

const STATUS_STYLES: Record<AlertRecord['status'], string> = {
  sent: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  cancelled: 'border-slate-700 bg-slate-800/60 text-slate-400',
  countdown: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
}

export function AlertHistory() {
  const alerts = useGuardianStore((s) => s.alerts)
  const clearAlerts = useGuardianStore((s) => s.clearAlerts)

  return (
    <Card
      title="Alert history"
      action={
        alerts.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Clear all alert history?')) clearAlerts()
            }}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        )
      }
    >
      {alerts.length === 0 ? (
        <EmptyState icon={<History className="h-8 w-8" />} text="No alerts recorded yet." />
      ) : (
        <ul className="space-y-3">
          {alerts.map((a) => (
            <li
              key={a.id}
              className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/40 px-4 py-3 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-300">
                  {a.trigger.kind === 'phrase' ? (
                    <Mic className="h-4 w-4" />
                  ) : a.trigger.kind === 'sound' ? (
                    <AudioWaveform className="h-4 w-4" />
                  ) : (
                    <Siren className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-200">{describeTrigger(a)}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(a.createdAt).toLocaleString()}
                    {a.status === 'sent' && a.notified.length > 0 && (
                      <> · notified {a.notified.join(', ')}</>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pl-12 sm:pl-0">
                {a.location && (
                  <a
                    href={mapsUrl(a.location)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-slate-700 px-2.5 py-1 text-xs text-sky-300 hover:border-sky-500/50"
                  >
                    <MapPin className="h-3 w-3" />
                    Map
                  </a>
                )}
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs capitalize ${STATUS_STYLES[a.status]}`}
                >
                  {a.status}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
