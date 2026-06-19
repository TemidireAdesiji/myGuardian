import { useEffect, useState } from 'react'
import { CheckCircle2, MapPin, MessageSquare, Share2, Siren, X } from 'lucide-react'
import { useGuardianStore } from '../lib/store'
import { guardian } from '../lib/guardian'
import { buildAlertMessage, describeTrigger, mapsUrl } from '../alerts/dispatch'
import { smsLink } from '../alerts/dispatch'
import type { AlertRecord } from '../lib/types'

export function AlertOverlay({ alert }: { alert: AlertRecord }) {
  return alert.status === 'countdown' ? <Countdown alert={alert} /> : <Sent alert={alert} />
}

function Countdown({ alert }: { alert: AlertRecord }) {
  const countdownEndsAt = useGuardianStore((s) => s.countdownEndsAt)
  const [secondsLeft, setSecondsLeft] = useState(() =>
    countdownEndsAt ? Math.max(0, Math.ceil((countdownEndsAt - Date.now()) / 1000)) : 0,
  )

  useEffect(() => {
    if (!countdownEndsAt) return
    const t = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((countdownEndsAt - Date.now()) / 1000)))
    }, 200)
    return () => clearInterval(t)
  }, [countdownEndsAt])

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-gradient-to-b from-rose-600 to-rose-700 px-6 [animation:fade-up_.25s_ease]">
      <Siren className="alert-pulse h-12 w-12 text-white" />
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white">Alert triggered</h2>
        <p className="mt-1 max-w-sm text-sm text-rose-100">{describeTrigger(alert)}</p>
      </div>

      <div className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-white/40 bg-white/10 shadow-xl">
        <span className="text-6xl font-bold tabular-nums text-white">{secondsLeft}</span>
      </div>
      <p className="text-sm text-rose-100/90">
        Alerting your trusted circle in {secondsLeft}s…
        {alert.location ? ' Location acquired.' : ' Getting location…'}
      </p>

      <button
        onClick={() => guardian.cancelActiveAlert()}
        className="w-full max-w-xs rounded-2xl bg-white px-6 py-4 text-lg font-bold text-rose-700 shadow-xl transition hover:bg-rose-50 active:scale-[0.99]"
      >
        I’m safe — cancel
      </button>
    </div>
  )
}

function Sent({ alert }: { alert: AlertRecord }) {
  const contacts = useGuardianStore((s) => s.contacts)
  const message = buildAlertMessage(alert)
  const sentViaWebhook = alert.channels.includes('webhook')

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'MyGuardian alert', text: message })
      else await navigator.clipboard.writeText(message)
    } catch {
      // user dismissed the share sheet
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20 [animation:fade-up_.3s_ease]">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {sentViaWebhook ? 'Alert sent to your circle' : 'Alert ready to send'}
              </h2>
              <p className="text-xs text-slate-500">{describeTrigger(alert)}</p>
            </div>
          </div>
          <button
            onClick={() => guardian.dismissSentAlert()}
            aria-label="Dismiss"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!sentViaWebhook && (
          <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
            No alert webhook is configured, so messages can’t go out automatically. Use the
            one-tap buttons below to text your circle now.
          </p>
        )}

        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs whitespace-pre-wrap text-slate-600">{message}</p>
          {alert.location && (
            <a
              href={mapsUrl(alert.location)}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs text-sky-600 hover:underline"
            >
              <MapPin className="h-3 w-3" />
              Open location in Maps
            </a>
          )}
        </div>

        {contacts.length > 0 ? (
          <div className="mb-4 space-y-2">
            {contacts.map((c) => (
              <a
                key={c.id}
                href={smsLink(c, message)}
                className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/40"
              >
                <MessageSquare className="h-4 w-4 text-emerald-600" />
                Text {c.name}
                <span className="ml-auto text-xs text-slate-400">{c.phone}</span>
              </a>
            ))}
          </div>
        ) : (
          <p className="mb-4 text-sm text-slate-500">
            Your trusted circle is empty — add contacts so future alerts reach someone.
          </p>
        )}

        <div className="flex gap-2">
          <button
            onClick={share}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <Share2 className="mr-1.5 inline h-4 w-4" />
            Share
          </button>
          <button
            onClick={() => guardian.dismissSentAlert()}
            className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
