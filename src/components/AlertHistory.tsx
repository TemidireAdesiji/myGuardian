import { History, MapPin, Mic, AudioWaveform, Siren, Trash2 } from 'lucide-react'
import { useGuardianStore } from '../lib/store'
import { describeTrigger, mapsUrl } from '../alerts/dispatch'
import type { AlertRecord } from '../lib/types'
import { Card, EmptyState } from './ui'

const STATUS_STYLES: Record<AlertRecord['status'], string> = {
  sent: 'border-rose-200 bg-rose-50 text-rose-600',
  cancelled: 'border-slate-200 bg-slate-100 text-slate-500',
  countdown: 'border-amber-200 bg-amber-50 text-amber-600',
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
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-500"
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
              className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 transition hover:border-slate-300 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  {a.trigger.kind === 'phrase' ? (
                    <Mic className="h-4 w-4" />
                  ) : a.trigger.kind === 'sound' ? (
                    <AudioWaveform className="h-4 w-4" />
                  ) : (
                    <Siren className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{describeTrigger(a)}</p>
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
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-sky-600 hover:border-sky-300"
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
