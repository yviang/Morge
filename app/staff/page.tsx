import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatPeso } from '@/components/casket-card'
import { StaffNavigation } from '@/components/staff-navigation'

export const dynamic = 'force-dynamic'

export default async function StaffPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('full_name,role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator' && profile?.role !== 'cashier') return <main className="grid min-h-screen place-items-center px-4"><section className="surface max-w-md p-8"><p className="eyebrow">Staff access only</p><h1 className="mt-2 font-serif text-3xl">This area is restricted.</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Your account does not have an administrator or cashier role. Contact the system administrator if you need staff access.</p><Link href="/account" className="mt-5 inline-block text-sm font-semibold text-primary underline underline-offset-4">Return to your account</Link></section></main>

  const { data: staffSummary } = await supabase.rpc('get_staff_summary')
  const sales = Number(staffSummary?.total_sales_centavos ?? 0)
  const outstanding = Number(staffSummary?.outstanding_centavos ?? 0)
  const totalOrders = Number(staffSummary?.order_count ?? 0)
  const activePlans = Number(staffSummary?.active_plan_count ?? 0)
  const customerCount = Number(staffSummary?.customer_count ?? 0)

  return (
    <main className="min-h-screen bg-background lg:flex">
      <StaffNavigation isAdministrator={profile?.role === 'administrator'} activeSection="overview" fullName={profile?.full_name} email={auth.user.email} role={profile?.role ?? 'staff'} />
      <div className="min-w-0 flex-1">
        <header className="border-b border-border bg-card">
          <div className="page-shell flex flex-wrap items-center justify-between gap-4 py-5">
            <div>
              <h1 className="font-serif text-3xl">Overview</h1>
              <p className="mt-1 text-sm text-muted-foreground">Signed in as {profile?.full_name || auth.user.email} · <span className="capitalize">{profile?.role}</span></p>
            </div>
            {profile?.role === 'cashier' && <Link href="/account" className="text-sm font-semibold text-primary">Customer view</Link>}
          </div>
        </header>
        <div className="page-shell mt-7">
          <section aria-label="System overview" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Metric label="Cash recorded" value={formatPeso(sales)} />
            <Metric label="Open balances" value={formatPeso(outstanding)} />
            <Metric label="Customers" value={String(customerCount)} />
            <Metric label="Active plans" value={String(activePlans)} />
            <Metric label="Orders" value={String(totalOrders)} />
          </section>
        </div>
      </div>
    </main>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="surface p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-xl font-semibold tracking-tight">{value}</p></div>
}
