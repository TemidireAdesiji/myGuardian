import { useState, type ReactNode } from 'react'
import {
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  AudioWaveform,
  Users,
  MapPin,
  Clock,
  Lock,
  WifiOff,
  Cpu,
  Sparkles,
} from 'lucide-react'
import { SoundDemo } from './SoundDemo'

interface StepDef {
  key: string
  eyebrow: string
  title: string
  body: ReactNode
  content?: ReactNode
}

const STEPS: StepDef[] = [
  {
    key: 'overview',
    eyebrow: 'How it works',
    title: 'A guardian that listens so you don’t have to',
    body: 'Arm MyGuardian and it quietly pays attention in the background — ready to raise the alarm the moment something sounds wrong.',
    content: (
      <div className="mt-6 space-y-3">
        <MiniRow icon={MessageSquareText} title="Your distress phrases" text="Say a word only you would use." />
        <MiniRow icon={AudioWaveform} title="Threat sounds" text="Gunshots, screams, breaking glass." />
        <MiniRow icon={Users} title="Your trusted circle" text="Alerted instantly with your location." />
      </div>
    ),
  },
  {
    key: 'listen',
    eyebrow: 'Hear it for yourself',
    title: 'This is what MyGuardian listens for',
    body: 'Tap a sound to play it. The same on-device AI that protects you will analyse it live — right here, with nothing leaving your phone.',
    content: <SoundDemo />,
  },
  {
    key: 'phrases',
    eyebrow: 'Your secret trigger',
    title: 'A phrase that calls for help',
    body: 'Choose something you’d never say by accident — “the red kettle is boiling.” Slip it into a sentence and MyGuardian springs into action, no buttons to find.',
    content: (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">You say</p>
        <p className="mt-1 text-slate-800">
          “Hey, can you check if <span className="rounded bg-emerald-100 px-1 font-medium text-emerald-800">the red kettle is boiling</span>?”
        </p>
        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-sm text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          MyGuardian quietly starts an alert.
        </div>
      </div>
    ),
  },
  {
    key: 'alerts',
    eyebrow: 'When seconds matter',
    title: 'Helps arrive — with the full picture',
    body: 'Before anything sends, you get a short window to cancel a false alarm. If it’s real, your circle receives everything they need.',
    content: (
      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat icon={Clock} label="Time" />
        <Stat icon={MapPin} label="Location" />
        <Stat icon={AudioWaveform} label="What triggered it" />
      </div>
    ),
  },
  {
    key: 'privacy',
    eyebrow: 'Private by design',
    title: 'Your audio never leaves your device',
    body: 'Threat-sound analysis runs entirely on your phone using an on-device AI model. MyGuardian listens for you — and only you.',
    content: (
      <div className="mt-6 space-y-3">
        <MiniRow icon={Cpu} title="On-device AI" text="Sounds are analysed locally, in real time." />
        <MiniRow icon={WifiOff} title="No uploads" text="Raw audio is never recorded or sent anywhere." />
        <MiniRow icon={Lock} title="Yours alone" text="Contacts and phrases stay on your phone." />
      </div>
    ),
  },
]

export function Onboarding({ onComplete }: { onComplete: () => void }) {
  // -1 = splash, 0..STEPS.length-1 = walkthrough
  const [step, setStep] = useState(-1)

  if (step === -1) return <Splash onStart={() => setStep(0)} onSkip={onComplete} />

  const current = STEPS[step]
  const isLast = step === STEPS.length - 1
  const next = () => (isLast ? onComplete() : setStep((s) => s + 1))
  const back = () => setStep((s) => Math.max(0, s - 1))

  return (
    <Shell>
      <div className="flex items-center justify-between px-1 pt-2">
        <button
          onClick={back}
          disabled={step === 0}
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-white hover:text-slate-700 disabled:invisible"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <Dots count={STEPS.length} active={step} />
        <button
          onClick={onComplete}
          className="rounded-full px-3 py-1.5 text-sm font-medium text-slate-400 transition hover:text-slate-700"
        >
          Skip
        </button>
      </div>

      <div key={current.key} className="flex flex-1 flex-col justify-center py-6 [animation:fade-up_.4s_ease]">
        <p className="text-sm font-semibold tracking-wide text-emerald-600 uppercase">{current.eyebrow}</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{current.title}</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{current.body}</p>
        {current.content}
      </div>

      <button
        onClick={next}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-4 text-base font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
      >
        {isLast ? (
          <>
            <ShieldCheck className="h-5 w-5" />
            Start protecting me
          </>
        ) : (
          <>
            Continue
            <ChevronRight className="h-5 w-5" />
          </>
        )}
      </button>
    </Shell>
  )
}

function Splash({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  return (
    <Shell>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="relative mb-8 flex h-28 w-28 items-center justify-center [animation:fade-up_.5s_ease]">
          <span className="absolute inset-0 rounded-full bg-emerald-400/20 [animation:guard-ping_2.4s_cubic-bezier(0,0,.2,1)_infinite]" />
          <span className="absolute inset-2 rounded-full bg-emerald-400/20 [animation:guard-ping_2.4s_cubic-bezier(0,0,.2,1)_infinite_.8s]" />
          <span className="relative flex h-24 w-24 items-center justify-center rounded-[1.75rem] bg-emerald-600 shadow-xl shadow-emerald-600/30">
            <ShieldCheck className="h-12 w-12 text-white" />
          </span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 [animation:fade-up_.5s_ease_.1s_both]">
          MyGuardian
        </h1>
        <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-slate-600 [animation:fade-up_.5s_ease_.2s_both]">
          Your pocket guardian. Always listening for danger — only for you, only on your device.
        </p>
        <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-500 shadow-sm ring-1 ring-slate-200 [animation:fade-up_.5s_ease_.3s_both]">
          <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
          On-device AI · No audio ever leaves your phone
        </span>
      </div>

      <div className="space-y-3 [animation:fade-up_.5s_ease_.35s_both]">
        <button
          onClick={onStart}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-4 text-base font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
        >
          Get started
          <ChevronRight className="h-5 w-5" />
        </button>
        <button
          onClick={onSkip}
          className="w-full rounded-2xl px-6 py-2.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
        >
          Skip intro
        </button>
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-gradient-to-b from-white via-emerald-50/50 to-slate-50">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(60rem 30rem at 110% -10%, rgb(16 185 129 / 0.10), transparent), radial-gradient(50rem 30rem at -10% 110%, rgb(56 189 248 / 0.08), transparent)',
        }}
      />
      <div className="relative mx-auto flex min-h-full max-w-md flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  )
}

function Dots({ count, active }: { count: number; active: number }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            i === active ? 'w-5 bg-emerald-600' : 'w-1.5 bg-slate-300'
          }`}
        />
      ))}
    </div>
  )
}

function MiniRow({ icon: Icon, title, text }: { icon: typeof ShieldCheck; title: string; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-3.5 shadow-sm">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="text-xs text-slate-500">{text}</p>
      </div>
    </div>
  )
}

function Stat({ icon: Icon, label }: { icon: typeof ShieldCheck; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <Icon className="h-5 w-5" />
      </span>
      <span className="text-xs font-medium text-slate-600">{label}</span>
    </div>
  )
}
