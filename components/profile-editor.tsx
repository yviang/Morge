'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function ProfileEditor({ name, phone }: { name: string; phone: string }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const form = new FormData(event.currentTarget)
    const supabase = createClient()
    const { error } = await supabase.from('profiles').update({ full_name: String(form.get('name') ?? '').trim(), phone: String(form.get('phone') ?? '').trim(), updated_at: new Date().toISOString() }).select('id').single()
    setBusy(false)
    setMessage(error ? error.message.slice(0, 160) : 'Profile saved.')
    if (!error) router.refresh()
  }

  return <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><label className="field-label">Full name<input className="field" name="name" defaultValue={name} minLength={2} maxLength={120} required /></label><label className="field-label">Phone<input className="field" name="phone" type="tel" defaultValue={phone} minLength={8} maxLength={24} required /></label><button className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>{message && <p className="text-sm text-muted-foreground sm:col-span-3" role="status">{message}</p>}</form>
}
