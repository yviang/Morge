import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { formatPeso } from '@/components/casket-card'
import { StaffNavigation } from '@/components/staff-navigation'
import { StaffOrderControls } from '@/components/staff-order-controls'

export const dynamic = 'force-dynamic'

type StaffOrder = {
  id: string
  order_kind: 'rush' | 'pre_need'
  status: string
  tracking_reference: string
  customer_name: string
  customer_email: string
  customer_phone: string
  fulfillment_method: string
  delivery_address: string
  total_centavos: number | string
  notes: string
  created_at: string
}
type StaffItem = { order_id: string; item_name_snapshot: string; quantity: number; unit_price_centavos: number | string }
type StaffPlan = { id: string; order_id: string; arrangement: string; frequency: string; status: string; terms_snapshot: Record<string, unknown> }
type OrderPayment = { order_id: string; amount_centavos: number | string }

export default async function StaffOrdersPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('full_name,role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator' && profile?.role !== 'cashier') redirect('/staff')

  const [{ data: orders }, { data: items }, { data: plans }] = await Promise.all([
    supabase.from('orders').select('id,order_kind,status,tracking_reference,customer_name,customer_email,customer_phone,fulfillment_method,delivery_address,total_centavos,notes,created_at').order('created_at', { ascending: false }).limit(100),
    supabase.from('order_items').select('order_id,item_name_snapshot,quantity,unit_price_centavos'),
    supabase.from('pre_need_plans').select('id,order_id,arrangement,frequency,status,terms_snapshot'),
  ])
  const orderRows = (orders ?? []) as StaffOrder[]
  const itemRows = (items ?? []) as StaffItem[]
  const planRows = (plans ?? []) as StaffPlan[]
  const { data: orderPayments } = orderRows.length
    ? await supabase.from('payments').select('order_id,amount_centavos').in('order_id', orderRows.map((order) => order.id))
    : { data: [] }
  const paymentsByOrder = new Map<string, number>()
  for (const payment of (orderPayments ?? []) as OrderPayment[]) {
    paymentsByOrder.set(payment.order_id, (paymentsByOrder.get(payment.order_id) ?? 0) + Number(payment.amount_centavos))
  }
  const plansByOrder = new Map(planRows.map((plan) => [plan.order_id, plan]))
  const itemByOrder = new Map(itemRows.map((item) => [item.order_id, item]))

  return (
    <main className="min-h-screen bg-background lg:flex">
      <StaffNavigation isAdministrator={profile?.role === 'administrator'} activeSection="orders" fullName={profile?.full_name} email={auth.user.email} role={profile?.role ?? 'staff'} />
      <div className="min-w-0 flex-1">
        <header className="border-b border-border bg-card">
          <div className="page-shell py-5"><h1 className="font-serif text-3xl">Order management</h1></div>
        </header>
        <div className="page-shell mt-7">
          <section className="surface p-5 sm:p-7">
            <p className="eyebrow">Orders</p>
            <h2 className="mt-1 font-serif text-2xl">Rush Orders and Pre-Need requests</h2>
            {orderRows.length ? (
              <div className="mt-5 grid gap-4">
                {orderRows.map((order) => {
                  const item = itemByOrder.get(order.id)
                  const plan = plansByOrder.get(order.id)
                  const balance = Math.max(0, Number(order.total_centavos) - (paymentsByOrder.get(order.id) ?? 0))
                  return (
                    <article className="rounded-xl border border-border p-4 sm:p-5" key={order.id}>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{order.order_kind === 'rush' ? 'Rush Order' : plan?.arrangement === 'reservation' ? 'Reservation plan' : 'Ownership plan'}</p>
                          <h3 className="mt-1 text-lg font-semibold">{order.customer_name}</h3>
                          <p className="mt-1 font-mono text-xs text-muted-foreground">{order.tracking_reference}</p>
                        </div>
                        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold capitalize">{order.status.replaceAll('_', ' ')}</span>
                      </div>
                      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
                        <p><span className="text-muted-foreground">Item: </span>{item?.item_name_snapshot ?? plan?.terms_snapshot.package_name as string ?? 'Plan request'}{item?.quantity ? ` × ${item.quantity}` : ''}</p>
                        <p><span className="text-muted-foreground">Total: </span>{formatPeso(order.total_centavos)}</p>
                        <p><span className="text-muted-foreground">Phone: </span><a href={`tel:${order.customer_phone}`} className="underline underline-offset-2">{order.customer_phone}</a></p>
                        <p><span className="text-muted-foreground">Received: </span>{new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(order.created_at))}</p>
                        {order.customer_email && <p><span className="text-muted-foreground">Email: </span><a href={`mailto:${order.customer_email}`} className="underline underline-offset-2">{order.customer_email}</a></p>}
                        {order.fulfillment_method === 'delivery' && <p className="sm:col-span-2"><span className="text-muted-foreground">Delivery: </span>{order.delivery_address}</p>}
                        {order.notes && <p className="sm:col-span-2"><span className="text-muted-foreground">Notes: </span>{order.notes}</p>}
                      </div>
                      <StaffOrderControls order={order} item={item} plan={plan} balance={balance} />
                    </article>
                  )
                })}
              </div>
            ) : <p className="mt-4 text-sm text-muted-foreground">No requests have been submitted yet.</p>}
          </section>
        </div>
      </div>
    </main>
  )
}
