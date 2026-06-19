import { useState } from 'react'
import { Shield, Users, MessageSquareText, History, Settings as SettingsIcon } from 'lucide-react'
import { Dashboard } from './components/Dashboard'
import { TrustedCircle } from './components/TrustedCircle'
import { Phrases } from './components/Phrases'
import { AlertHistory } from './components/AlertHistory'
import { Settings } from './components/Settings'
import { AlertOverlay } from './components/AlertOverlay'
import { Onboarding } from './onboarding/Onboarding'
import { useGuardianStore } from './lib/store'

type Tab = 'dashboard' | 'circle' | 'phrases' | 'history' | 'settings'

const TABS: { id: Tab; label: string; icon: typeof Shield }[] = [
  { id: 'dashboard', label: 'Guard', icon: Shield },
  { id: 'circle', label: 'Circle', icon: Users },
  { id: 'phrases', label: 'Phrases', icon: MessageSquareText },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const activeAlert = useGuardianStore((s) => s.activeAlert)
  const onboarded = useGuardianStore((s) => s.onboarded)
  const setOnboarded = useGuardianStore((s) => s.setOnboarded)

  if (!onboarded) return <Onboarding onComplete={() => setOnboarded(true)} />

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col px-4 pt-6 pb-24 sm:px-6 md:pb-10">
      <header className="mb-7 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 shadow-sm shadow-emerald-600/30">
            <Shield className="h-5 w-5 text-white" fill="currentColor" />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">MyGuardian</h1>
            <p className="text-xs text-slate-500">Personal safety, on-device</p>
          </div>
        </div>
        <nav className="hidden gap-1 rounded-full border border-slate-200 bg-white/80 p-1 shadow-sm backdrop-blur md:flex">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                tab === id
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main key={tab} className="flex-1 [animation:fade-up_.32s_ease]">
        {tab === 'dashboard' && <Dashboard onNavigate={(t) => setTab(t as Tab)} />}
        {tab === 'circle' && <TrustedCircle />}
        {tab === 'phrases' && <Phrases />}
        {tab === 'history' && <AlertHistory />}
        {tab === 'settings' && <Settings />}
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-5xl justify-around px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium transition-colors ${
                tab === id ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>
      </nav>

      {activeAlert && <AlertOverlay alert={activeAlert} />}
    </div>
  )
}
