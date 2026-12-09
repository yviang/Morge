import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { InventoryManager } from '@/components/inventory-manager'
import { StaffNavigation } from '@/components/staff-navigation'
import { type CatalogCasket } from '@/components/casket-card'

export const dynamic = 'force-dynamic'

export default async function StaffInventoryPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('full_name,role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator') redirect('/staff')

  const { data: caskets } = await supabase
    .from('caskets')
    .select('id,name,description,material_design,image_url,price_centavos,stock_available,stock_reserved,stock_sold,category_id,active')
    .order('name')

  return (
    <main className="min-h-screen bg-background lg:flex">
      <StaffNavigation isAdministrator activeSection="inventory" fullName={profile?.full_name} email={auth.user.email} role={profile?.role ?? 'administrator'} />
      <div className="min-w-0 flex-1">
        <header className="border-b border-border bg-card">
          <div className="page-shell py-5"><h1 className="font-serif text-3xl">Inventory</h1></div>
        </header>
        <div className="page-shell mt-7">
          <InventoryManager caskets={(caskets ?? []) as CatalogCasket[]} />
        </div>
      </div>
    </main>
  )
}
