import { useState, type FormEvent } from 'react'
import { Users, Trash2, UserPlus, Phone, Mail } from 'lucide-react'
import { useGuardianStore } from '../lib/store'
import { Card, EmptyState, inputClass, primaryBtn } from './ui'

export function TrustedCircle() {
  const contacts = useGuardianStore((s) => s.contacts)
  const addContact = useGuardianStore((s) => s.addContact)
  const removeContact = useGuardianStore((s) => s.removeContact)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !phone.trim()) return
    addContact({ name: name.trim(), phone: phone.trim(), email: email.trim() || undefined })
    setName('')
    setPhone('')
    setEmail('')
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Your trusted circle">
        <p className="mb-4 text-sm text-slate-500">
          These people are alerted with your location, the time, and what triggered the alarm.
        </p>
        {contacts.length === 0 ? (
          <EmptyState
            icon={<Users className="h-8 w-8" />}
            text="No contacts yet. Add the people who should be alerted in an emergency."
          />
        ) : (
          <ul className="space-y-2.5">
            {contacts.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 transition hover:border-slate-300"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
                  {c.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{c.name}</p>
                  <p className="flex items-center gap-2 truncate text-xs text-slate-500">
                    <Phone className="h-3 w-3" /> {c.phone}
                    {c.email && (
                      <>
                        <Mail className="h-3 w-3" /> {c.email}
                      </>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => removeContact(c.id)}
                  aria-label={`Remove ${c.name}`}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Add a contact">
        <form onSubmit={submit} className="space-y-3">
          <input
            className={inputClass}
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className={inputClass}
            placeholder="Phone (e.g. +1 555 123 4567)"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <input
            className={inputClass}
            placeholder="Email (optional)"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className={primaryBtn} disabled={!name.trim() || !phone.trim()}>
            <UserPlus className="h-4 w-4" />
            Add to circle
          </button>
        </form>
      </Card>
    </div>
  )
}
