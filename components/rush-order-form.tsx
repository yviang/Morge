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
  const [authRequired, setAuthRequired] = useState(false)
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const supabase = createClient()
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError) {
      setBusy(false)
      setError('We could not verify your sign-in. Please try again.')
      return
    }
    if (!auth.user) {
      setBusy(false)
      setAuthRequired(true)
      return
    }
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
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your tracking reference</p>
          <p className="mt-1 rounded-lg border border-border bg-card px-3 py-2 font-mono text-lg font-semibold tracking-wider" aria-label="Tracking reference">{reference}</p>
          <Link href={`/track?reference=${encodeURIComponent(reference)}`} className="mt-2 inline-block text-sm font-semibold text-primary underline underline-offset-4">Track your request</Link>
          <Link href="/account" className="mt-2 block text-sm font-semibold text-primary underline underline-offset-4">View your customer account</Link>
        </div>
      ) : authRequired ? (
        <div className="mt-4 rounded-xl bg-muted p-4" role="status">
          <p className="font-semibold">Sign in to send this request</p>
          <p className="mt-1 text-sm text-muted-foreground">Sign in or create an account first. Then return to the casket catalog and submit your request so its status and reference appear in your account.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/auth/login?next=%2Fcaskets" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Sign in</Link>
            <Link href="/auth/sign-up?next=%2Fcaskets" className="rounded-full border border-border px-4 py-2 text-sm font-semibold">Create an account</Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="field-label">Full name<input className="field" name="name" autoComplete="name" minLength={2} maxLength={120} required /></label>
          <label className="field-label">Phone number<input className="field" name="phone" type="tel" autoComplete="tel" minLength={8} maxLength={24} required /></label>
          <label className="field-label">Email (optional)<input className="field" name="email" type="email" autoComplete="email" maxLength={254} /></label>
          <label className="field-label">Quantity<select className="field" name="quantity"><option value="1">1 casket</option><option value="2">2 caskets</option></select></label>
          <label className="field-label">Fulfillment<select className="field" name="fulfillment" value={fulfillment} onChange={(event) => setFulfillment(event.currentTarget.value === 'delivery' ? 'delivery' : 'pickup')}><option value="pickup">Pickup</option><option value="delivery">Delivery</option></select></label>
          <label className="field-label sm:col-span-2">Delivery address {fulfillment === 'delivery' ? '(required)' : '(for delivery)'}<textarea className="field min-h-16" name="address" maxLength={500} required={fulfillment === 'delivery'} /></label>
          <label className="field-label sm:col-span-2">Notes (optional)<textarea className="field min-h-16" name="notes" maxLength={500} /></label>
          {error && <p className="text-sm text-destructive sm:col-span-2" role="alert">{error}</p>}
          <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">This is a request, not a confirmed order. Payment is cash only and is arranged with the funeral home.</p>
          <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">
            Sign in before sending so this request and its tracking reference are linked to your customer account.
          </p>
          <button className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2" type="submit" disabled={busy}>{busy ? 'Sending request…' : 'Send request'}</button>
          <p className="text-center text-xs text-muted-foreground sm:col-span-2">Your tracking reference will appear here after your request is successfully sent.</p>
        </form>
      )}
      </dialog>
    </>
  )
}
