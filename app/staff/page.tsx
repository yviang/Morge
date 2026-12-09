import { redirect } from 'next/navigation'
import Link from 'next/link'
import { CreditCard, ShoppingCart, UserPlus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatPeso } from '@/components/casket-card'
import { StaffNavigation } from '@/components/staff-navigation'

export const dynamic = 'force-dynamic'

type RecentCustomer = { id: string; full_name: string | null; created_at: string }
type RecentOrder = { id: string; order_kind: 'rush' | 'pre_need'; tracking_reference: string; created_at: string }
type RecentPayment = { id: string; order_id: string | null; amount_centavos: number | string; payment_type: string; received_at: string }
type Activity = {
  id: string
  type: 'customer' | 'order' | 'payment'
  title: string
  detail: string
  badge: string
  createdAt: string
}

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
  const [
    { data: customers, error: customersError },
    { data: orders, error: ordersError },
    { data: payments, error: paymentsError },
  ] = await Promise.all([
    supabase.from('profiles').select('id,full_name,created_at').eq('role', 'customer').order('created_at', { ascending: false }).limit(5),
    supabase.from('orders').select('id,order_kind,tracking_reference,created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('payments').select('id,order_id,amount_centavos,payment_type,received_at').order('received_at', { ascending: false }).limit(5),
  ])
  const paymentRows = (payments ?? []) as RecentPayment[]
  const paymentOrderIds = [...new Set(paymentRows.map((payment) => payment.order_id).filter((id): id is string => Boolean(id)))]
  const { data: paymentOrders, error: paymentOrdersError } = paymentOrderIds.length
    ? await supabase.from('orders').select('id,customer_name').in('id', paymentOrderIds)
    : { data: [], error: null }
  const customerByOrder = new Map((paymentOrders ?? []).map((order) => [order.id, order.customer_name]))
  const activities: Activity[] = [
    ...((customers ?? []) as RecentCustomer[]).map((customer) => ({
      id: `customer-${customer.id}`,
      type: 'customer' as const,
      title: 'New customer registered',
      detail: customer.full_name || 'Customer account created',
      badge: 'New',
      createdAt: customer.created_at,
    })),
    ...((orders ?? []) as RecentOrder[]).map((order) => ({
      id: `order-${order.id}`,
      type: 'order' as const,
      title: 'New order created',
      detail: `${order.order_kind === 'rush' ? 'Rush Order' : 'Pre-Need request'} · ${order.tracking_reference}`,
      badge: 'Order',
      createdAt: order.created_at,
    })),
    ...paymentRows.map((payment) => ({
      id: `payment-${payment.id}`,
      type: 'payment' as const,
      title: 'Payment received',
      detail: `${payment.order_id ? customerByOrder.get(payment.order_id) ?? 'Customer' : 'Customer'} · ${formatPeso(payment.amount_centavos)}`,
      badge: 'Paid',
      createdAt: payment.received_at,
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6)
  const activityHasError = Boolean(customersError || ordersError || paymentsError || paymentOrdersError)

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
          <section aria-labelledby="recent-activities-title" className="surface mt-6 p-5 sm:p-7">
            <div>
              <p className="eyebrow">Dashboard updates</p>
              <h2 id="recent-activities-title" className="mt-1 font-serif text-2xl">Recent activities</h2>
            </div>
            {activityHasError && <p role="status" className="mt-4 text-sm text-destructive">Some recent activities could not be loaded.</p>}
            {activities.length ? (
              <div className="mt-4 divide-y divide-border">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3 py-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-foreground" aria-hidden="true">
                      {activity.type === 'customer' ? <UserPlus className="size-5" /> : activity.type === 'order' ? <ShoppingCart className="size-5" /> : <CreditCard className="size-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{activity.title}</p>
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">{activity.detail}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' }).format(new Date(activity.createdAt))}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${activity.type === 'order' ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {activity.badge}
                    </span>
                  </div>
                ))}
              </div>
            ) : !activityHasError ? (
              <p className="mt-4 text-sm text-muted-foreground">No recent activities yet.</p>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="surface p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-xl font-semibold tracking-tight">{value}</p></div>
}
