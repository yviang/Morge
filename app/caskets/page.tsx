import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { CasketCard, type CatalogCasket } from '@/components/casket-card'
import { SiteFrame } from '@/components/site-shell'

export const metadata: Metadata = { title: 'Available caskets', description: 'Browse current casket selections and request availability.' }
export const dynamic = 'force-dynamic'

export default async function CasketsPage() {
  const supabase = await createClient()
  const [{ data }, { data: categories }] = await Promise.all([
    supabase.from('caskets').select('id,name,description,material_design,image_url,price_centavos,stock_available,stock_reserved,stock_sold,category_id').eq('active', true).order('price_centavos').limit(9),
    supabase.from('casket_categories').select('id,name').eq('active', true).order('sort_order'),
  ])
  const categoryNames = new Map((categories ?? []).map((category) => [category.id, category.name]))
  const caskets = (data ?? []) as CatalogCasket[]
  const visibleCaskets = caskets.slice(0, 6)
  const additionalCaskets = caskets.slice(6)

  return (
    <SiteFrame>
      <main className="page-shell section-space">
        <div className="max-w-2xl"><p className="eyebrow">Available caskets</p><h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">A considered choice for every family.</h1><p className="mt-5 leading-relaxed text-muted-foreground">Prices are shown in Philippine pesos. Submit a request and our staff will confirm stock and delivery or pickup details. No online payment is collected.</p></div>
        {caskets.length ? <>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visibleCaskets.map((casket) => <CasketCard key={casket.id} casket={casket} categoryName={categoryNames.get(casket.category_id) ?? 'Casket'} />)}</div>
          {additionalCaskets.length > 0 && <details className="mt-8">
            <summary className="mx-auto w-fit cursor-pointer rounded-full border border-border px-5 py-3 text-sm font-semibold text-primary">Show more caskets</summary>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{additionalCaskets.map((casket) => <CasketCard key={casket.id} casket={casket} categoryName={categoryNames.get(casket.category_id) ?? 'Casket'} />)}</div>
          </details>}
        </> : <div className="mt-10 rounded-2xl border border-dashed border-border p-8 text-center"><p className="font-medium">There are no caskets listed right now.</p><p className="mt-2 text-sm text-muted-foreground">Contact us and we will gladly discuss current options.</p></div>}
      </main>
    </SiteFrame>
  )
}
