import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { InventoryManager } from '@/components/inventory-manager'
import { StaffNavigation } from '@/components/staff-navigation'
import { SignOutButton } from '@/components/sign-out-button'
import { type CatalogCasket } from '@/components/casket-card'

export const dynamic = 'force-dynamic'

export default async function StaffInventoryPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator') redirect('/staff')

  const { data: caskets } = await supabase
    .from('caskets')
    .select('id,name,description,material_design,image_url,price_centavos,stock_available,stock_reserved,stock_sold,category_id,active')
    .order('name')

  return (
    <main className="min-h-screen pb-14">
      <header className="border-b border-border bg-card">
        <div className="page-shell flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <Link href="/staff" className="text-sm text-muted-foreground hover:text-foreground">← Staff dashboard</Link>
            <h1 className="mt-2 font-serif text-3xl">Inventory</h1>
          </div>
          <SignOutButton />
        </div>
      </header>
      <StaffNavigation isAdministrator />
      <div className="page-shell mt-7">
        <InventoryManager caskets={(caskets ?? []) as CatalogCasket[]} />
      </div>
    </main>
  )
}
