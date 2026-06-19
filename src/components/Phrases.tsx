import { useState, type FormEvent } from 'react'
import { MessageSquareText, Plus, Trash2 } from 'lucide-react'
import { useGuardianStore } from '../lib/store'
import { Card, EmptyState, inputClass, primaryBtn } from './ui'

export function Phrases() {
  const phrases = useGuardianStore((s) => s.phrases)
  const addPhrase = useGuardianStore((s) => s.addPhrase)
  const togglePhrase = useGuardianStore((s) => s.togglePhrase)
  const removePhrase = useGuardianStore((s) => s.removePhrase)
  const [text, setText] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim().split(/\s+/).length < 2) return
    addPhrase(text)
    setText('')
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Distress phrases">
        <p className="mb-4 text-sm text-slate-500">
          When MyGuardian hears one of these phrases while guarding, it starts an alert. Saying it
          naturally in a sentence works too.
        </p>
        {phrases.length === 0 ? (
          <EmptyState
            icon={<MessageSquareText className="h-8 w-8" />}
            text='No phrases yet. Try something distinctive you wouldn’t say by accident, like "the red kettle is boiling".'
          />
        ) : (
          <ul className="space-y-2.5">
            {phrases.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 transition hover:border-slate-300"
              >
                <button
                  role="switch"
                  aria-checked={p.enabled}
                  aria-label={`Toggle phrase "${p.text}"`}
                  onClick={() => togglePhrase(p.id)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    p.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                      p.enabled ? 'left-[1.375rem]' : 'left-0.5'
                    }`}
                  />
                </button>
                <p
                  className={`flex-1 text-sm ${
                    p.enabled ? 'text-slate-800' : 'text-slate-400 line-through'
                  }`}
                >
                  “{p.text}”
                </p>
                <button
                  onClick={() => removePhrase(p.id)}
                  aria-label={`Delete phrase "${p.text}"`}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Add a phrase">
        <form onSubmit={submit} className="space-y-3">
          <input
            className={inputClass}
            placeholder='e.g. "the red kettle is boiling"'
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            type="submit"
            className={primaryBtn}
            disabled={text.trim().split(/\s+/).filter(Boolean).length < 2}
          >
            <Plus className="h-4 w-4" />
            Add phrase
          </button>
        </form>
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs leading-relaxed text-slate-500">
          <p className="mb-1 font-semibold text-slate-700">Tips for a good phrase</p>
          <ul className="list-inside list-disc space-y-1">
            <li>Use 3–5 words — single words trigger false alarms.</li>
            <li>Pick something you can say naturally under pressure.</li>
            <li>Avoid words you use every day.</li>
            <li>Matching is fuzzy, so close pronunciations still count.</li>
          </ul>
        </div>
      </Card>
    </div>
  )
}
