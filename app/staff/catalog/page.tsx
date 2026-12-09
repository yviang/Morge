import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CatalogManager } from '@/components/catalog-manager'
import { type CatalogCasket } from '@/components/casket-card'

export const dynamic = 'force-dynamic'

export default async function StaffCatalogPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator') redirect('/staff')
  const [{ data: caskets }, { data: categories }, { data: packages }, { data: inclusions }] = await Promise.all([
    supabase.from('caskets').select('id,name,description,material_design,image_url,price_centavos,stock_available,stock_reserved,stock_sold,category_id,active').order('created_at', { ascending: false }),
    supabase.from('casket_categories').select('id,name,description').order('sort_order'),
    supabase.from('memorial_packages').select('id,name,description,price_centavos,down_payment_centavos,arrangement,frequency,reservation_validity_days,claim_terms,installment_count,primary_casket_id,active').order('created_at', { ascending: false }),
    supabase.from('package_inclusions').select('package_id,label,sort_order').order('sort_order'),
  ])
  return <main className="min-h-screen pb-14"><header className="border-b border-border bg-card"><div className="page-shell flex items-center justify-between py-5"><div><Link href="/staff" className="text-sm text-muted-foreground hover:text-foreground">← Staff dashboard</Link><h1 className="mt-2 font-serif text-3xl">Catalog & inventory</h1></div><Link href="/" className="text-sm font-semibold text-primary">View website</Link></div></header><div className="page-shell mt-7"><CatalogManager caskets={(caskets ?? []) as CatalogCasket[]} categories={categories ?? []} packages={packages ?? []} inclusions={inclusions ?? []} /></div></main>
}
