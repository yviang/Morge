'use client'

import { useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatPeso } from '@/components/casket-card'

type TrackingResult = { tracking_reference: string; status: string; total_centavos: number | string; created_at: string; fulfillment_method: string }

export function TrackOrderForm({ initialReference = '' }: { initialReference?: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<TrackingResult | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setResult(null)
    const form = new FormData(event.currentTarget)
    const supabase = createClient()
    const { data, error: lookupError } = await supabase.rpc('track_rush_order', {
      p_tracking_reference: String(form.get('reference') ?? ''),
      p_customer_phone: String(form.get('phone') ?? ''),
    })
    setBusy(false)
    if (lookupError) { setError('We could not check the request just now. Please try again.'); return }
    const entry = Array.isArray(data) ? data[0] : data
    if (!entry) { setError('No request matched that reference and phone number. Check both and try again.'); return }
    setResult(entry as TrackingResult)
  }

  return <div className="surface p-5 sm:p-7">
    <form onSubmit={submit} className="grid gap-4">
      <label className="field-label">Order reference<input className="field font-mono uppercase" name="reference" defaultValue={initialReference} autoCapitalize="characters" maxLength={32} required /></label>
      <label className="field-label">Phone number used for the request<input className="field" name="phone" type="tel" autoComplete="tel" minLength={8} maxLength={24} required /></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy ? 'Checking…' : 'Check request'}</button>
    </form>
    {result && <div className="mt-6 border-t border-border pt-5" role="status"><p className="eyebrow">Request status</p><p className="mt-2 font-mono text-lg font-semibold tracking-wider">{result.tracking_reference}</p><dl className="mt-4 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-muted-foreground">Status</dt><dd className="mt-1 font-semibold capitalize">{result.status === 'confirmed' ? 'Accepted' : result.status === 'awaiting_payment' ? 'Accepted - awaiting payment' : result.status.replaceAll('_', ' ')}</dd></div><div><dt className="text-muted-foreground">Request total</dt><dd className="mt-1 font-semibold">{formatPeso(result.total_centavos)}</dd></div><div><dt className="text-muted-foreground">Fulfillment</dt><dd className="mt-1 font-semibold capitalize">{result.fulfillment_method}</dd></div><div><dt className="text-muted-foreground">Submitted</dt><dd className="mt-1 font-semibold">{new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(result.created_at))}</dd></div></dl><p className="mt-4 text-xs leading-relaxed text-muted-foreground">This lookup shows a Rush Order request only. Staff will contact you to confirm availability and cash payment arrangements.</p></div>}
  </div>
}
