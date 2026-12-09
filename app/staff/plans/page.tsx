import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PlanManager, type ManagedPlan, type PlanInclusion } from '@/components/plan-manager'
import { StaffNavigation } from '@/components/staff-navigation'
import { type CatalogCasket } from '@/components/casket-card'

export const dynamic = 'force-dynamic'

export default async function StaffPlansPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('full_name,role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator') redirect('/staff')

  const [{ data: caskets }, { data: packages }, { data: inclusions }] = await Promise.all([
    supabase.from('caskets').select('id,name,description,material_design,image_url,price_centavos,stock_available,stock_reserved,stock_sold,category_id,active').eq('active', true).order('name'),
    supabase.from('memorial_packages').select('id,name,description,price_centavos,down_payment_centavos,arrangement,frequency,reservation_validity_days,claim_terms,installment_count,primary_casket_id,active').order('created_at', { ascending: false }),
    supabase.from('package_inclusions').select('package_id,label,sort_order').order('sort_order'),
  ])

  return (
    <main className="min-h-screen bg-background lg:flex">
      <StaffNavigation isAdministrator activeSection="plans" fullName={profile?.full_name} email={auth.user.email} role={profile?.role ?? 'administrator'} />
      <div className="min-w-0 flex-1">
        <header className="border-b border-border bg-card">
          <div className="page-shell py-5"><h1 className="font-serif text-3xl">Memorial plans</h1></div>
        </header>
        <div className="page-shell mt-7">
          <PlanManager
            packages={(packages ?? []) as ManagedPlan[]}
            inclusions={(inclusions ?? []) as PlanInclusion[]}
            caskets={(caskets ?? []) as CatalogCasket[]}
          />
        </div>
      </div>
    </main>
  )
}
