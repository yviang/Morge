import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatPeso } from '@/components/casket-card'
import { StaffNavigation } from '@/components/staff-navigation'

export const dynamic = 'force-dynamic'

type PaymentRow = {
  id: string
  order_id: string | null
  amount_centavos: number | string
  payment_type: string
  received_at: string
}
type PaymentOrder = { id: string; customer_name: string }

export default async function StaffTransactionsPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('full_name,role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator' && profile?.role !== 'cashier') redirect('/staff')

  const { data: payments } = await supabase
    .from('payments')
    .select('id,order_id,amount_centavos,payment_type,received_at')
    .order('received_at', { ascending: false })
    .limit(30)
  const paymentRows = (payments ?? []) as PaymentRow[]
  const orderIds = [...new Set(paymentRows.map((payment) => payment.order_id).filter((id): id is string => Boolean(id)))]
  const { data: orders } = orderIds.length
    ? await supabase.from('orders').select('id,customer_name').in('id', orderIds)
    : { data: [] }
  const customerByOrder = new Map(((orders ?? []) as PaymentOrder[]).map((order) => [order.id, order.customer_name]))

  return (
    <main className="min-h-screen bg-background lg:flex">
      <StaffNavigation isAdministrator={profile?.role === 'administrator'} activeSection="transactions" fullName={profile?.full_name} email={auth.user.email} role={profile?.role ?? 'staff'} />
      <div className="min-w-0 flex-1">
        <header className="border-b border-border bg-card">
          <div className="page-shell py-5"><h1 className="font-serif text-3xl">Cash transactions</h1></div>
        </header>
        <div className="page-shell mt-7">
          <section className="surface p-5 sm:p-7">
            <p className="eyebrow">Recent cash transactions</p>
            <h2 className="mt-1 font-serif text-2xl">Latest payments</h2>
            {paymentRows.length ? (
              <div className="mt-4 divide-y divide-border">
                {paymentRows.slice(0, 10).map((payment) => (
                  <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-semibold">{payment.order_id ? customerByOrder.get(payment.order_id) ?? 'Customer' : 'Customer'}</p>
                      <p className="mt-1 text-xs capitalize text-muted-foreground">{payment.payment_type.replaceAll('_', ' ')} · {new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(payment.received_at))}</p>
                    </div>
                    <p className="font-semibold">{formatPeso(payment.amount_centavos)}</p>
                  </div>
                ))}
              </div>
            ) : <p className="mt-4 text-sm text-muted-foreground">No payments have been recorded yet.</p>}
          </section>
        </div>
      </div>
    </main>
  )
}
