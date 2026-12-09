'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatPeso, type CatalogCasket } from '@/components/casket-card'

export function InventoryManager({ caskets }: { caskets: CatalogCasket[] }) {
  const [message, setMessage] = useState('')
  const router = useRouter()

  async function receiveStock(event: FormEvent<HTMLFormElement>, casketId: string) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const supabase = createClient()
    const { error } = await supabase.rpc('receive_casket_stock', {
      p_casket_id: casketId,
      p_quantity: Number(form.get('quantity')),
      p_note: String(form.get('note') ?? ''),
    })
    setMessage(error ? error.message.slice(0, 180) : 'Stock received and ledger updated.')
    if (!error) {
      formElement.reset()
      router.refresh()
    }
  }

  return (
    <section className="surface p-5 sm:p-7">
      <p className="eyebrow">Inventory</p>
      <h2 className="mt-1 font-serif text-2xl">On-hand casket stock</h2>
      {caskets.length ? (
        <div className="mt-4 divide-y divide-border">
          {caskets.map((item) => {
            const available = item.stock_available - item.stock_reserved - item.stock_sold
            const lowStock = available <= 3

            return (
              <div key={item.id} className="grid gap-3 border-b border-border py-4 last:border-b-0 lg:grid-cols-[1fr_auto_auto] lg:items-center">
                <div>
                  <p className="font-semibold">{item.name}</p>
                  <p className={`mt-1 text-xs ${lowStock ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>
                    Available {available}
                    {' · '}Reserved {item.stock_reserved}
                    {' · '}Sold {item.stock_sold}
                  </p>
                  {lowStock && (
                    <p className="mt-1 text-xs font-semibold text-destructive" role="status">
                      {available > 0 ? 'Low stock reminder' : 'Out of stock'}
                    </p>
                  )}
                </div>
                <p className="text-sm">{formatPeso(item.price_centavos)}</p>
                <form onSubmit={(event) => receiveStock(event, item.id)} className="flex flex-wrap gap-2">
                  <input className="field w-24" name="quantity" aria-label={`Quantity to receive for ${item.name}`} type="number" min="1" max="500" placeholder="Qty" required />
                  <input className="field min-w-32 flex-1" name="note" aria-label={`Stock note for ${item.name}`} maxLength={300} placeholder="Receiving note" />
                  <button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Receive stock</button>
                </form>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">Add caskets in the catalog before receiving stock.</p>
      )}
      {message && <p className="mt-3 text-sm text-muted-foreground" role="status">{message}</p>}
    </section>
  )
}
