import { useEffect, useRef, useState } from 'react'
import { Crosshair, Megaphone, GlassWater, Bomb, Play, Loader2, CheckCircle2, ShieldCheck, AudioLines } from 'lucide-react'
import { DEMO_SOUNDS, type DemoSound } from './sounds'
import { loadYamnet } from '../audio/yamnet'
import { analyzeSample, loadAudioBuffer, type SampleResult } from '../audio/sampleAnalyzer'

const ICONS: Record<string, typeof Crosshair> = {
  gunshot: Crosshair,
  scream: Megaphone,
  glass: GlassWater,
  explosion: Bomb,
}

type Phase = 'idle' | 'running' | 'done'
interface CardState {
  phase: Phase
  result: SampleResult | null
  error: boolean
}

type ModelState = 'idle' | 'loading' | 'ready' | 'error'

export function SoundDemo({ onAnyPlayed }: { onAnyPlayed?: () => void }) {
  const [model, setModel] = useState<ModelState>('idle')
  const [cards, setCards] = useState<Record<string, CardState>>(() =>
    Object.fromEntries(DEMO_SOUNDS.map((s) => [s.id, { phase: 'idle', result: null, error: false }])),
  )

  const ctxRef = useRef<AudioContext | null>(null)
  const buffers = useRef<Map<string, AudioBuffer>>(new Map())
  const playedOnce = useRef(false)

  // Warm up the detector as soon as the demo is visible so the first tap is snappy.
  useEffect(() => {
    let cancelled = false
    setModel('loading')
    loadYamnet().then(
      () => !cancelled && setModel('ready'),
      () => !cancelled && setModel('error'),
    )
    return () => {
      cancelled = true
      void ctxRef.current?.close()
    }
  }, [])

  const setCard = (id: string, patch: Partial<CardState>) =>
    setCards((c) => ({ ...c, [id]: { ...c[id], ...patch } }))

  async function play(sound: DemoSound) {
    if (cards[sound.id].phase === 'running') return
    if (!playedOnce.current) {
      playedOnce.current = true
      onAnyPlayed?.()
    }
    setCard(sound.id, { phase: 'running', error: false })

    try {
      const ctx = (ctxRef.current ??= new AudioContext())
      await ctx.resume()

      let buf = buffers.current.get(sound.id)
      if (!buf) {
        buf = await loadAudioBuffer(ctx, sound.url)
        buffers.current.set(sound.id, buf)
      }

      // Play it audibly.
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(ctx.destination)
      src.start()

      // Analyze with the same model the live monitor uses.
      const result = await analyzeSample(buf)
      setCard(sound.id, { phase: 'done', result })
    } catch {
      setCard(sound.id, { phase: 'done', error: true })
    }
  }

  return (
    <div className="w-full">
      <ModelBanner state={model} />

      <div className="grid gap-3 sm:grid-cols-2">
        {DEMO_SOUNDS.map((sound) => {
          const Icon = ICONS[sound.id]
          const st = cards[sound.id]
          const matched = st.result?.threatId === sound.threatId
          return (
            <button
              key={sound.id}
              onClick={() => play(sound)}
              disabled={st.phase === 'running'}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-slate-300 hover:shadow-md disabled:cursor-wait"
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${sound.accent}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">{sound.label}</p>
                  <p className="truncate text-xs text-slate-500">{sound.blurb}</p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white transition group-hover:bg-emerald-600">
                  {st.phase === 'running' ? (
                    <AudioLines className="h-4 w-4 animate-pulse" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-px" fill="currentColor" />
                  )}
                </span>
              </div>

              {/* Result panel */}
              <div
                className={`grid transition-all duration-300 ${
                  st.phase === 'idle' ? 'mt-0 grid-rows-[0fr] opacity-0' : 'mt-3 grid-rows-[1fr] opacity-100'
                }`}
              >
                <div className="overflow-hidden">
                  {st.phase === 'running' ? (
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Listening on-device…
                    </div>
                  ) : st.error ? (
                    <div className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">
                      Played the sound — detector unavailable right now.
                    </div>
                  ) : st.result ? (
                    <div
                      className={`rounded-xl px-3 py-2 ${
                        matched ? 'bg-emerald-50 ring-1 ring-emerald-200' : 'bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-medium">
                        {matched ? (
                          <>
                            <ShieldCheck className="h-4 w-4 text-emerald-600" />
                            <span className="text-emerald-700">
                              Detected: {st.result.threatLabel}
                            </span>
                            <span className="ml-auto tabular-nums text-emerald-600">
                              {Math.round(st.result.confidence * 100)}%
                            </span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-slate-400" />
                            <span className="text-slate-600">Heard: {st.result.topClass}</span>
                            <span className="ml-auto tabular-nums text-slate-400">
                              {Math.round(st.result.topScore * 100)}%
                            </span>
                          </>
                        )}
                      </div>
                      {matched && (
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-emerald-100">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                            style={{ width: `${Math.round(st.result.confidence * 100)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <p className="mt-3 text-center text-xs text-slate-400">
        Sounds play out loud — these clips run through the same model that guards you. Nothing is uploaded.
      </p>
    </div>
  )
}

function ModelBanner({ state }: { state: ModelState }) {
  if (state === 'ready' || state === 'idle') return null
  return (
    <div className="mb-3 flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
      {state === 'loading' ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Preparing the on-device detector…
        </>
      ) : (
        <>Couldn’t load the detector — you can still hear the sounds.</>
      )}
    </div>
  )
}
