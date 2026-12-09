'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatPeso, type CatalogCasket } from '@/components/casket-card'

export type ManagedPlan = {
  id: string
  name: string
  description: string
  price_centavos: number | string
  down_payment_centavos: number | string
  arrangement: 'ownership' | 'reservation'
  frequency: 'weekly' | 'monthly'
  reservation_validity_days: number | null
  claim_terms: string
  installment_count: number | null
  primary_casket_id: string | null
  active: boolean
}

export type PlanInclusion = { package_id: string; label: string; sort_order: number }

export function PlanManager({
  packages,
  inclusions,
  caskets,
}: {
  packages: ManagedPlan[]
  inclusions: PlanInclusion[]
  caskets: CatalogCasket[]
}) {
  const [editing, setEditing] = useState<ManagedPlan | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const values = {
      id: editing?.id ?? null,
      name: String(form.get('name') ?? '').trim(),
      description: String(form.get('description') ?? '').trim(),
      priceCentavos: Math.round(Number(form.get('price')) * 100),
      downPaymentCentavos: Math.round(Number(form.get('downPayment')) * 100),
      arrangement: String(form.get('arrangement') ?? 'ownership'),
      frequency: String(form.get('frequency') ?? 'monthly'),
      reservationValidityDays: form.get('validity') ? Number(form.get('validity')) : null,
      claimTerms: String(form.get('terms') ?? '').trim(),
      installmentCount: Number(form.get('installmentCount')),
      primaryCasketId: String(form.get('casketId') ?? '') || null,
      inclusions: String(form.get('inclusions') ?? '').split('\n').map((item) => item.trim()).filter(Boolean),
    }
    const response = await fetch('/api/staff/packages', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(values),
    })
    const result = await response.json()
    setBusy(false)
    setMessage(response.ok ? 'Plan saved with its configured terms.' : result.error)
    if (response.ok) {
      setEditing(null)
      formElement.reset()
      router.refresh()
    }
  }

  async function setActive(plan: ManagedPlan, active: boolean) {
    const supabase = createClient()
    const { error } = await supabase.from('memorial_packages').update({ active, updated_at: new Date().toISOString() }).eq('id', plan.id)
    setMessage(error ? error.message.slice(0, 160) : active ? 'Plan reactivated.' : 'Plan deactivated.')
    if (!error) router.refresh()
  }

  return (
    <section className="surface p-5 sm:p-7">
      <p className="eyebrow">Memorial plans</p>
      <h2 className="mt-1 font-serif text-2xl">{editing ? 'Edit plan terms' : 'Create a memorial plan'}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Set actual funeral-home terms. Reservation plans require an expiry period and every plan requires written claim conditions.</p>
      <form key={editing?.id ?? 'new-package'} onSubmit={save} className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="field-label">Plan name<input className="field" name="name" defaultValue={editing?.name ?? ''} minLength={2} maxLength={120} required /></label>
        <label className="field-label">Primary casket (optional)<select className="field" name="casketId" defaultValue={editing?.primary_casket_id ?? ''}><option value="">No stock-linked casket</option>{caskets.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="field-label">Price (PHP)<input className="field" name="price" type="number" min="0.01" step="0.01" defaultValue={editing ? Number(editing.price_centavos) / 100 : ''} required /></label>
        <label className="field-label">Down payment (PHP)<input className="field" name="downPayment" type="number" min="0" step="0.01" defaultValue={editing ? Number(editing.down_payment_centavos) / 100 : 0} required /></label>
        <label className="field-label">Arrangement<select className="field" name="arrangement" defaultValue={editing?.arrangement ?? 'ownership'}><option value="ownership">Ownership</option><option value="reservation">Reservation</option></select></label>
        <label className="field-label">Payment frequency<select className="field" name="frequency" defaultValue={editing?.frequency ?? 'monthly'}><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
        <label className="field-label">Number of installments<input className="field" name="installmentCount" type="number" min="1" max="120" defaultValue={editing?.installment_count ?? 12} required /></label>
        <label className="field-label">Reservation validity (days)<input className="field" name="validity" type="number" min="1" max="3650" defaultValue={editing?.reservation_validity_days ?? ''} /><span className="text-xs font-normal text-muted-foreground">Required for reservation plans.</span></label>
        <label className="field-label md:col-span-2">Description<textarea className="field min-h-20" name="description" defaultValue={editing?.description ?? ''} maxLength={2000} /></label>
        <label className="field-label md:col-span-2">Claim conditions<textarea className="field min-h-20" name="terms" defaultValue={editing?.claim_terms ?? ''} minLength={1} maxLength={2000} required /></label>
        <label className="field-label md:col-span-2">Inclusions (one per line)<textarea className="field min-h-24" name="inclusions" defaultValue={editing ? inclusions.filter((item) => item.package_id === editing.id).sort((a, b) => a.sort_order - b.sort_order).map((item) => item.label).join('\n') : ''} /></label>
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <button disabled={busy} className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy ? 'Saving…' : editing ? 'Save plan terms' : 'Create plan'}</button>
          {editing && <button type="button" className="rounded-full border border-border px-5 py-3 text-sm font-semibold" onClick={() => setEditing(null)}>Cancel edit</button>}
        </div>
      </form>
      {message && <p className="mt-3 text-sm text-muted-foreground" role="status">{message}</p>}
      <div className="mt-7 divide-y divide-border">
        {packages.map((plan) => (
          <div key={plan.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-semibold">{plan.name}</p>
              <p className="text-xs capitalize text-muted-foreground">{plan.arrangement} · {plan.frequency} · {formatPeso(plan.price_centavos)} · {plan.active ? 'active' : 'inactive'}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setEditing(plan); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }) }} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">Edit</button>
              <button type="button" onClick={() => setActive(plan, !plan.active)} className="text-sm text-muted-foreground underline underline-offset-4">{plan.active ? 'Deactivate' : 'Reactivate'}</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
