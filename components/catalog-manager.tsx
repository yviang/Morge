'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatPeso, type CatalogCasket } from '@/components/casket-card'

type Category = { id: string; name: string; description: string }
type PackageRow = { id: string; name: string; description: string; price_centavos: number | string; down_payment_centavos: number | string; arrangement: 'ownership' | 'reservation'; frequency: 'weekly' | 'monthly'; reservation_validity_days: number | null; claim_terms: string; installment_count: number | null; primary_casket_id: string | null; active: boolean }
type Inclusion = { package_id: string; label: string; sort_order: number }

export function CatalogManager({ caskets, categories, packages, inclusions }: { caskets: CatalogCasket[]; categories: Category[]; packages: PackageRow[]; inclusions: Inclusion[] }) {
  const [editing, setEditing] = useState<CatalogCasket | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function saveCasket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    setBusy(true)
    setMessage('')
    const form = new FormData(formElement)
    const file = form.get('image') as File | null
    const supabase = createClient()
    let imageUrl = editing?.image_url ?? ''
    if (file && file.size > 0) {
      if (file.size > 8 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setBusy(false); setMessage('Choose a JPG, PNG, or WebP image under 8 MB.'); return
      }
      const path = `${crypto.randomUUID()}.${file.type.split('/')[1]}`
      const { error: uploadError } = await supabase.storage.from('casket-images').upload(path, file, { contentType: file.type, upsert: false })
      if (uploadError) { setBusy(false); setMessage(uploadError.message.slice(0, 180)); return }
      imageUrl = supabase.storage.from('casket-images').getPublicUrl(path).data.publicUrl
    }
    const payload = {
      ...(editing ? { id: editing.id } : {}),
      categoryId: String(form.get('categoryId') ?? ''), name: String(form.get('name') ?? ''),
      description: String(form.get('description') ?? ''), materialDesign: String(form.get('materialDesign') ?? ''),
      imageUrl, priceCentavos: Math.round(Number(form.get('price')) * 100), active: form.get('active') === 'on',
    }
    const response = await fetch('/api/staff/caskets', { method: editing ? 'PATCH' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
    const result = await response.json()
    setBusy(false)
    setMessage(response.ok ? (editing ? 'Product updated.' : 'Product added.') : result.error)
    if (response.ok) { setEditing(null); formElement.reset(); router.refresh() }
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const supabase = createClient()
    const { error } = await supabase.from('casket_categories').insert({ name: String(form.get('name') ?? '').trim(), description: String(form.get('description') ?? '').trim(), sort_order: categories.length })
    setMessage(error ? error.message.slice(0, 160) : 'Category added.')
    if (!error) { formElement.reset(); router.refresh() }
  }

  async function receiveStock(event: FormEvent<HTMLFormElement>, casketId: string) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const supabase = createClient()
    const { error } = await supabase.rpc('receive_casket_stock', { p_casket_id: casketId, p_quantity: Number(form.get('quantity')), p_note: String(form.get('note') ?? '') })
    setMessage(error ? error.message.slice(0, 180) : 'Stock received and ledger updated.')
    if (!error) { formElement.reset(); router.refresh() }
  }

  async function setActive(casket: CatalogCasket, active: boolean) {
    const supabase = createClient()
    const { error } = await supabase.from('caskets').update({ active, updated_at: new Date().toISOString() }).eq('id', casket.id)
    setMessage(error ? error.message.slice(0, 160) : active ? 'Product reactivated.' : 'Product deactivated.')
    if (!error) router.refresh()
  }

  return <div className="grid gap-8">
    <section className="surface p-5 sm:p-7"><p className="eyebrow">Casket catalog</p><h2 className="mt-1 font-serif text-2xl">{editing ? 'Edit product' : 'Add a casket'}</h2><form key={editing?.id ?? 'new-casket'} onSubmit={saveCasket} className="mt-5 grid gap-4 md:grid-cols-2"><label className="field-label">Product name<input className="field" name="name" defaultValue={editing?.name ?? ''} minLength={2} maxLength={120} required /></label><label className="field-label">Category<select className="field" name="categoryId" defaultValue={editing?.category_id ?? ''} required><option value="" disabled>Select category</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="field-label">Price (PHP)<input className="field" name="price" type="number" min="0" step="0.01" defaultValue={editing ? Number(editing.price_centavos) / 100 : ''} required /></label><label className="field-label">Material and design<input className="field" name="materialDesign" defaultValue={editing?.material_design ?? ''} maxLength={300} /></label><label className="field-label md:col-span-2">Description<textarea className="field min-h-24" name="description" defaultValue={editing?.description ?? ''} maxLength={2000} /></label><label className="field-label md:col-span-2">Product image (JPG, PNG, WebP · max 8 MB)<input className="field" name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>{editing?.image_url && <p className="text-xs text-muted-foreground md:col-span-2">Current image: <a className="underline" href={editing.image_url} target="_blank" rel="noreferrer">Open image</a></p>}<label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={editing?.active ?? true} />Visible in public catalog</label><div className="flex flex-wrap gap-3 md:col-span-2"><button disabled={busy} className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy ? 'Saving…' : editing ? 'Save changes' : 'Add casket'}</button>{editing && <button type="button" className="rounded-full border border-border px-5 py-3 text-sm font-semibold" onClick={() => setEditing(null)}>Cancel edit</button>}</div></form>{message && <p className="mt-3 text-sm text-muted-foreground" role="status">{message}</p>}</section>

    <section className="surface p-5 sm:p-7"><p className="eyebrow">Categories</p><h2 className="mt-1 font-serif text-2xl">Catalog categories</h2><div className="mt-4 flex flex-wrap gap-2">{categories.map((item) => <span key={item.id} className="rounded-full bg-muted px-3 py-1.5 text-sm">{item.name}</span>)}</div><form onSubmit={createCategory} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><label className="field-label">New category<input className="field" name="name" minLength={2} maxLength={80} required /></label><label className="field-label">Description<input className="field" name="description" maxLength={500} /></label><button className="self-end rounded-full border border-border px-4 py-3 text-sm font-semibold hover:bg-muted">Add category</button></form></section>

    <section className="surface p-5 sm:p-7"><p className="eyebrow">Inventory</p><h2 className="mt-1 font-serif text-2xl">On-hand stock</h2><div className="mt-4 divide-y divide-border">{caskets.map((item) => <div key={item.id} className="grid gap-3 py-4 lg:grid-cols-[1fr_auto_auto_auto] lg:items-center"><div><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs text-muted-foreground">Available {item.stock_available - item.stock_reserved - item.stock_sold} · Reserved {item.stock_reserved} · Sold {item.stock_sold}</p></div><p className="text-sm">{formatPeso(item.price_centavos)}</p><button type="button" onClick={() => { setEditing(item); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">Edit</button><form onSubmit={(event) => receiveStock(event, item.id)} className="flex flex-wrap gap-2"><input className="field w-24" name="quantity" aria-label={`Quantity to receive for ${item.name}`} type="number" min="1" max="500" placeholder="Qty" required /><input className="field min-w-32 flex-1" name="note" aria-label={`Stock note for ${item.name}`} maxLength={300} placeholder="Receiving note" /><button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Receive stock</button></form><button type="button" onClick={() => setActive(item, !item.active)} className="text-left text-sm text-muted-foreground underline underline-offset-4">{item.active ? 'Deactivate' : 'Reactivate'}</button></div>)}</div></section>

    <PackageManager packages={packages} inclusions={inclusions} caskets={caskets} />
  </div>
}

function PackageManager({ packages, inclusions, caskets }: { packages: PackageRow[]; inclusions: Inclusion[]; caskets: CatalogCasket[] }) {
  const [editing, setEditing] = useState<PackageRow | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('')
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const values = {
      id: editing?.id ?? null, name: String(form.get('name') ?? '').trim(), description: String(form.get('description') ?? '').trim(),
      priceCentavos: Math.round(Number(form.get('price')) * 100), downPaymentCentavos: Math.round(Number(form.get('downPayment')) * 100),
      arrangement: String(form.get('arrangement') ?? 'ownership'), frequency: String(form.get('frequency') ?? 'monthly'),
      reservationValidityDays: form.get('validity') ? Number(form.get('validity')) : null, claimTerms: String(form.get('terms') ?? '').trim(),
      installmentCount: Number(form.get('installmentCount')), primaryCasketId: String(form.get('casketId') ?? '') || null,
      inclusions: String(form.get('inclusions') ?? '').split('\n').map((item) => item.trim()).filter(Boolean),
    }
    const response = await fetch('/api/staff/packages', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(values) })
    const result = await response.json(); setBusy(false)
    setMessage(response.ok ? 'Plan saved with its configured terms.' : result.error)
    if (response.ok) { setEditing(null); formElement.reset(); router.refresh() }
  }

  async function setActive(plan: PackageRow, active: boolean) {
    const supabase = createClient()
    const { error } = await supabase.from('memorial_packages').update({ active, updated_at: new Date().toISOString() }).eq('id', plan.id)
    setMessage(error ? error.message.slice(0, 160) : active ? 'Plan reactivated.' : 'Plan deactivated.')
    if (!error) router.refresh()
  }

  return <section className="surface p-5 sm:p-7"><p className="eyebrow">Memorial plans</p><h2 className="mt-1 font-serif text-2xl">{editing ? 'Edit plan terms' : 'Create a memorial plan'}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Set actual funeral-home terms. Reservation plans require an expiry period and every plan requires written claim conditions.</p><form key={editing?.id ?? 'new-package'} onSubmit={save} className="mt-5 grid gap-4 md:grid-cols-2"><label className="field-label">Plan name<input className="field" name="name" defaultValue={editing?.name ?? ''} minLength={2} maxLength={120} required /></label><label className="field-label">Primary casket (optional)<select className="field" name="casketId" defaultValue={editing?.primary_casket_id ?? ''}><option value="">No stock-linked casket</option>{caskets.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="field-label">Price (PHP)<input className="field" name="price" type="number" min="0.01" step="0.01" defaultValue={editing ? Number(editing.price_centavos) / 100 : ''} required /></label><label className="field-label">Down payment (PHP)<input className="field" name="downPayment" type="number" min="0" step="0.01" defaultValue={editing ? Number(editing.down_payment_centavos) / 100 : 0} required /></label><label className="field-label">Arrangement<select className="field" name="arrangement" defaultValue={editing?.arrangement ?? 'ownership'}><option value="ownership">Ownership</option><option value="reservation">Reservation</option></select></label><label className="field-label">Payment frequency<select className="field" name="frequency" defaultValue={editing?.frequency ?? 'monthly'}><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label><label className="field-label">Number of installments<input className="field" name="installmentCount" type="number" min="1" max="120" defaultValue={editing?.installment_count ?? 12} required /></label><label className="field-label">Reservation validity (days)<input className="field" name="validity" type="number" min="1" max="3650" defaultValue={editing?.reservation_validity_days ?? ''} /><span className="text-xs font-normal text-muted-foreground">Required for reservation plans.</span></label><label className="field-label md:col-span-2">Description<textarea className="field min-h-20" name="description" defaultValue={editing?.description ?? ''} maxLength={2000} /></label><label className="field-label md:col-span-2">Claim conditions<textarea className="field min-h-20" name="terms" defaultValue={editing?.claim_terms ?? ''} minLength={1} maxLength={2000} required /></label><label className="field-label md:col-span-2">Inclusions (one per line)<textarea className="field min-h-24" name="inclusions" defaultValue={editing ? inclusions.filter((item) => item.package_id === editing.id).sort((a, b) => a.sort_order - b.sort_order).map((item) => item.label).join('\n') : ''} /></label><div className="flex flex-wrap gap-3 md:col-span-2"><button disabled={busy} className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy ? 'Saving…' : editing ? 'Save plan terms' : 'Create plan'}</button>{editing && <button type="button" className="rounded-full border border-border px-5 py-3 text-sm font-semibold" onClick={() => setEditing(null)}>Cancel edit</button>}</div></form>{message && <p className="mt-3 text-sm text-muted-foreground" role="status">{message}</p>}<div className="mt-7 divide-y divide-border">{packages.map((plan) => <div key={plan.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">{plan.name}</p><p className="text-xs capitalize text-muted-foreground">{plan.arrangement} · {plan.frequency} · {formatPeso(plan.price_centavos)} · {plan.active ? 'active' : 'inactive'}</p></div><div className="flex gap-2"><button type="button" onClick={() => { setEditing(plan); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }) }} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">Edit</button><button type="button" onClick={() => setActive(plan, !plan.active)} className="text-sm text-muted-foreground underline underline-offset-4">{plan.active ? 'Deactivate' : 'Reactivate'}</button></div></div>)}</div></section>
}
