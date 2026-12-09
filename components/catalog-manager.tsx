'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatPeso, type CatalogCasket } from '@/components/casket-card'

type Category = { id: string; name: string; description: string }

export function CatalogManager({ caskets, categories }: { caskets: CatalogCasket[]; categories: Category[] }) {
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

  async function setActive(casket: CatalogCasket, active: boolean) {
    const supabase = createClient()
    const { error } = await supabase.from('caskets').update({ active, updated_at: new Date().toISOString() }).eq('id', casket.id)
    setMessage(error ? error.message.slice(0, 160) : active ? 'Product reactivated.' : 'Product deactivated.')
    if (!error) router.refresh()
  }

  return <div className="grid gap-8">
    <section className="surface p-5 sm:p-7"><p className="eyebrow">Casket catalog</p><h2 className="mt-1 font-serif text-2xl">{editing ? 'Edit product' : 'Add a casket'}</h2><form key={editing?.id ?? 'new-casket'} onSubmit={saveCasket} className="mt-5 grid gap-4 md:grid-cols-2"><label className="field-label">Product name<input className="field" name="name" defaultValue={editing?.name ?? ''} minLength={2} maxLength={120} required /></label><label className="field-label">Category<select className="field" name="categoryId" defaultValue={editing?.category_id ?? ''} required><option value="" disabled>Select category</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="field-label">Price (PHP)<input className="field" name="price" type="number" min="0" step="0.01" defaultValue={editing ? Number(editing.price_centavos) / 100 : ''} required /></label><label className="field-label">Material and design<input className="field" name="materialDesign" defaultValue={editing?.material_design ?? ''} maxLength={300} /></label><label className="field-label md:col-span-2">Description<textarea className="field min-h-24" name="description" defaultValue={editing?.description ?? ''} maxLength={2000} /></label><label className="field-label md:col-span-2">Product image (JPG, PNG, WebP · max 8 MB)<input className="field" name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>{editing?.image_url && <p className="text-xs text-muted-foreground md:col-span-2">Current image: <a className="underline" href={editing.image_url} target="_blank" rel="noreferrer">Open image</a></p>}<label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={editing?.active ?? true} />Visible in public catalog</label><div className="flex flex-wrap gap-3 md:col-span-2"><button disabled={busy} className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy ? 'Saving…' : editing ? 'Save changes' : 'Add casket'}</button>{editing && <button type="button" className="rounded-full border border-border px-5 py-3 text-sm font-semibold" onClick={() => setEditing(null)}>Cancel edit</button>}</div></form>{message && <p className="mt-3 text-sm text-muted-foreground" role="status">{message}</p>}</section>

    <section className="surface p-5 sm:p-7"><p className="eyebrow">Categories</p><h2 className="mt-1 font-serif text-2xl">Catalog categories</h2><div className="mt-4 flex flex-wrap gap-2">{categories.map((item) => <span key={item.id} className="rounded-full bg-muted px-3 py-1.5 text-sm">{item.name}</span>)}</div><form onSubmit={createCategory} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><label className="field-label">New category<input className="field" name="name" minLength={2} maxLength={80} required /></label><label className="field-label">Description<input className="field" name="description" maxLength={500} /></label><button className="self-end rounded-full border border-border px-4 py-3 text-sm font-semibold hover:bg-muted">Add category</button></form></section>

    <section className="surface p-5 sm:p-7"><p className="eyebrow">Casket products</p><h2 className="mt-1 font-serif text-2xl">Manage catalog items</h2><div className="mt-4 divide-y divide-border">{caskets.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs text-muted-foreground">{categories.find((category) => category.id === item.category_id)?.name ?? 'Casket'} · {formatPeso(item.price_centavos)} · {item.active ? 'Visible' : 'Hidden'}</p></div><div className="flex items-center gap-4"><button type="button" onClick={() => { setEditing(item); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">Edit</button><button type="button" onClick={() => setActive(item, !item.active)} className="text-sm text-muted-foreground underline underline-offset-4">{item.active ? 'Hide' : 'Show'}</button></div></div>)}</div>{message && <p className="mt-3 text-sm text-muted-foreground" role="status">{message}</p>}</section>

  </div>
}
