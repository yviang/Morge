'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { CatalogCasket } from '@/components/casket-card'

export function RushOrderForm({ casket }: { casket: CatalogCasket }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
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
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="text-left text-sm font-semibold text-primary"
      >
        Request this casket <span aria-hidden="true">→</span>
      </button>
      <dialog ref={dialogRef} className="order-dialog" aria-labelledby={`request-title-${casket.id}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Casket request</p>
            <h2 id={`request-title-${casket.id}`} className="mt-1 font-serif text-2xl">{casket.name}</h2>
          </div>
          <button type="button" onClick={() => dialogRef.current?.close()} className="rounded-full border border-border px-3 py-1.5 text-sm font-semibold">
            Close
          </button>
        </div>
      {reference ? (
        <div className="mt-4 rounded-xl bg-muted p-4" role="status">
          <p className="text-sm font-semibold">Your request has been received.</p>
          <p className="mt-1 text-sm text-muted-foreground">A staff member will contact you. No payment is due online.</p>
          <p className="mt-3 font-mono text-lg font-semibold tracking-wider">{reference}</p>
          <Link href={`/track?reference=${encodeURIComponent(reference)}`} className="mt-2 inline-block text-sm font-semibold text-primary underline underline-offset-4">Track your request</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="field-label">Full name<input className="field" name="name" autoComplete="name" minLength={2} maxLength={120} required /></label>
          <label className="field-label">Phone number<input className="field" name="phone" type="tel" autoComplete="tel" minLength={8} maxLength={24} required /></label>
          <label className="field-label">Email (optional)<input className="field" name="email" type="email" autoComplete="email" maxLength={254} /></label>
          <label className="field-label">Quantity<select className="field" name="quantity"><option value="1">1 casket</option><option value="2">2 caskets</option></select></label>
          <label className="field-label">Fulfillment<select className="field" name="fulfillment"><option value="pickup">Pickup</option><option value="delivery">Delivery</option></select></label>
          <label className="field-label sm:col-span-2">Delivery address (for delivery)<textarea className="field min-h-16" name="address" maxLength={500} /></label>
          <label className="field-label sm:col-span-2">Notes (optional)<textarea className="field min-h-16" name="notes" maxLength={500} /></label>
          {error && <p className="text-sm text-destructive sm:col-span-2" role="alert">{error}</p>}
          <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">This is a request, not a confirmed order. Payment is cash only and is arranged with the funeral home.</p>
          <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">
            No account? You can still send this request as a guest and track it with the reference number we provide.{' '}
            <Link href="/auth/sign-up" className="font-semibold text-primary underline underline-offset-4">Create an account</Link>
          </p>
          <button className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2" type="submit" disabled={busy}>{busy ? 'Sending request…' : 'Send request'}</button>
        </form>
      )}
      </dialog>
    </>
  )
}
