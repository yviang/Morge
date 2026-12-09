'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { CatalogCasket } from '@/components/casket-card'

export function RushOrderForm({ casket }: { casket: CatalogCasket }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const supabase = createClient()
    const { data, error: requestError } = await supabase.rpc('create_rush_order', {
      p_casket_id: casket.id,
      p_quantity: Number(form.get('quantity')),
      p_customer_name: String(form.get('name') ?? ''),
      p_customer_phone: String(form.get('phone') ?? ''),
      p_customer_email: String(form.get('email') ?? ''),
      p_fulfillment_method: String(form.get('fulfillment') ?? 'pickup'),
      p_delivery_address: String(form.get('address') ?? ''),
      p_notes: String(form.get('notes') ?? ''),
    })
    setBusy(false)
    if (requestError) {
      setError(requestError.message.slice(0, 220))
      return
    }
    const result = Array.isArray(data) ? data[0] : data
    if (!result?.tracking_reference) {
      setError('We could not create the request. Please contact the funeral home.')
      return
    }
    setReference(result.tracking_reference)
  }

  return (
    <details className="mt-5 border-t border-border pt-4">
      <summary className="cursor-pointer list-none text-sm font-semibold text-primary marker:hidden focus-visible:outline-none">
        Request this casket <span aria-hidden="true">→</span>
      </summary>
      {reference ? (
        <div className="mt-4 rounded-xl bg-muted p-4" role="status">
          <p className="text-sm font-semibold">Your request has been received.</p>
          <p className="mt-1 text-sm text-muted-foreground">A staff member will contact you. No payment is due online.</p>
          <p className="mt-3 font-mono text-lg font-semibold tracking-wider">{reference}</p>
          <Link href={`/track?reference=${encodeURIComponent(reference)}`} className="mt-2 inline-block text-sm font-semibold text-primary underline underline-offset-4">Track your request</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-3">
          <label className="field-label">Full name<input className="field" name="name" autoComplete="name" minLength={2} maxLength={120} required /></label>
          <label className="field-label">Phone number<input className="field" name="phone" type="tel" autoComplete="tel" minLength={8} maxLength={24} required /></label>
          <label className="field-label">Email (optional)<input className="field" name="email" type="email" autoComplete="email" maxLength={254} /></label>
          <label className="field-label">Quantity<select className="field" name="quantity"><option value="1">1 casket</option><option value="2">2 caskets</option></select></label>
          <label className="field-label">Fulfillment<select className="field" name="fulfillment"><option value="pickup">Pickup</option><option value="delivery">Delivery</option></select></label>
          <label className="field-label">Delivery address (for delivery)<textarea className="field min-h-20" name="address" maxLength={500} /></label>
          <label className="field-label">Notes (optional)<textarea className="field min-h-20" name="notes" maxLength={500} /></label>
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          <p className="text-xs leading-relaxed text-muted-foreground">This is a request, not a confirmed order. Payment is cash only and is arranged with the funeral home.</p>
          <button className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60" type="submit" disabled={busy}>{busy ? 'Sending request…' : 'Send request'}</button>
        </form>
      )}
    </details>
  )
}
