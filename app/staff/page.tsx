import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatPeso } from '@/components/casket-card'
import { StaffOrderControls } from '@/components/staff-order-controls'
import { SignOutButton } from '@/components/sign-out-button'

export const dynamic = 'force-dynamic'

type StaffOrder = { id: string; order_kind: 'rush' | 'pre_need'; status: string; tracking_reference: string; customer_name: string; customer_email: string; customer_phone: string; fulfillment_method: string; delivery_address: string; total_centavos: number | string; notes: string; created_at: string }
type StaffItem = { order_id: string; item_name_snapshot: string; quantity: number; unit_price_centavos: number | string }
type StaffPlan = { id: string; order_id: string; arrangement: string; frequency: string; status: string; terms_snapshot: Record<string, unknown> }
type StaffPayment = { id: string; order_id: string; plan_id: string | null; amount_centavos: number | string; payment_type: string; received_at: string }

export default async function StaffPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('full_name,role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator' && profile?.role !== 'cashier') return <main className="grid min-h-screen place-items-center px-4"><section className="surface max-w-md p-8"><p className="eyebrow">Staff access only</p><h1 className="mt-2 font-serif text-3xl">This area is restricted.</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Your account does not have an administrator or cashier role. Contact the system administrator if you need staff access.</p><Link href="/account" className="mt-5 inline-block text-sm font-semibold text-primary underline underline-offset-4">Return to your account</Link></section></main>

  const [{ data: orders }, { data: items }, { data: plans }, { data: payments }, { data: caskets }, { data: staffSummary }] = await Promise.all([
    supabase.from('orders').select('id,order_kind,status,tracking_reference,customer_name,customer_email,customer_phone,fulfillment_method,delivery_address,total_centavos,notes,created_at').order('created_at', { ascending: false }).limit(100),
    supabase.from('order_items').select('order_id,item_name_snapshot,quantity,unit_price_centavos'),
    supabase.from('pre_need_plans').select('id,order_id,arrangement,frequency,status,terms_snapshot'),
    supabase.from('payments').select('id,order_id,plan_id,amount_centavos,payment_type,received_at').order('received_at', { ascending: false }).limit(30),
    supabase.from('caskets').select('id,stock_available,stock_reserved,stock_sold'),
    supabase.rpc('get_staff_summary'),
  ])
  const orderRows = (orders ?? []) as StaffOrder[]
  const itemRows = (items ?? []) as StaffItem[]
  const planRows = (plans ?? []) as StaffPlan[]
  const paymentRows = (payments ?? []) as StaffPayment[]
  const { data: allOrderPayments } = orderRows.length ? await supabase.from('payments').select('id,order_id,plan_id,amount_centavos,payment_type,received_at').in('order_id', orderRows.map((order) => order.id)) : { data: [] }
  const paymentsByOrder = new Map<string, number>()
  for (const payment of allOrderPayments ?? []) paymentsByOrder.set(payment.order_id, (paymentsByOrder.get(payment.order_id) ?? 0) + Number(payment.amount_centavos))
  const sales = Number(staffSummary?.total_sales_centavos ?? 0)
  const outstanding = Number(staffSummary?.outstanding_centavos ?? 0)
  const totalOrders = Number(staffSummary?.order_count ?? 0)
  const activePlans = Number(staffSummary?.active_plan_count ?? 0)
  const customerCount = Number(staffSummary?.customer_count ?? 0)
  const stock = ((caskets ?? []) as Array<{ stock_available: number; stock_reserved: number; stock_sold: number }>).reduce((total, item) => ({ available: total.available + Number(item.stock_available) - Number(item.stock_reserved) - Number(item.stock_sold), reserved: total.reserved + Number(item.stock_reserved), sold: total.sold + Number(item.stock_sold) }), { available: 0, reserved: 0, sold: 0 })
  const plansByOrder = new Map(planRows.map((plan) => [plan.order_id, plan]))
  const itemByOrder = new Map(itemRows.map((item) => [item.order_id, item]))
  const requested = orderRows.filter((order) => order.status === 'requested')

  return <main className="min-h-screen pb-14"><header className="border-b border-border bg-card"><div className="page-shell flex flex-wrap items-center justify-between gap-4 py-5"><div><Link href="/" className="text-sm text-muted-foreground hover:text-foreground">← Public site</Link><h1 className="mt-2 font-serif text-3xl">Staff dashboard</h1><p className="mt-1 text-sm text-muted-foreground">Signed in as {profile?.full_name || auth.user.email} · <span className="capitalize">{profile?.role}</span></p></div><div className="flex items-center gap-3">{profile?.role === 'administrator' && <Link href="/staff/catalog" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Catalog & inventory</Link>}<Link href="/account" className="text-sm font-semibold text-primary">Customer view</Link><SignOutButton /></div></div></header>
    <div className="page-shell mt-7 grid gap-7">
      <section aria-label="Business overview" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><Metric label="Cash recorded" value={formatPeso(sales)} /><Metric label="Open balances" value={formatPeso(outstanding)} /><Metric label="Customers" value={String(customerCount ?? 0)} /><Metric label="Active plans" value={String(activePlans)} /><Metric label="Orders" value={String(totalOrders)} /></section>
      <section className="surface p-5 sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Inventory snapshot</p><h2 className="mt-1 font-serif text-2xl">Casket stock</h2></div>{profile?.role === 'administrator' && <Link href="/staff/catalog" className="text-sm font-semibold text-primary underline underline-offset-4">Manage stock</Link>}</div><div className="mt-5 grid grid-cols-3 gap-3"><Metric label="Available" value={String(stock.available)} /><Metric label="Reserved" value={String(stock.reserved)} /><Metric label="Sold" value={String(stock.sold)} /></div></section>
      <section className="surface p-5 sm:p-7"><p className="eyebrow">Order management</p><h2 className="mt-1 font-serif text-2xl">Rush Orders and Pre-Need requests</h2>{orderRows.length ? <div className="mt-5 grid gap-4">{orderRows.map((order) => {
        const item = itemByOrder.get(order.id)
        const plan = plansByOrder.get(order.id)
        const balance = Math.max(0, Number(order.total_centavos) - (paymentsByOrder.get(order.id) ?? 0))
        return <article className="rounded-xl border border-border p-4 sm:p-5" key={order.id}><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{order.order_kind === 'rush' ? 'Rush Order' : plan?.arrangement === 'reservation' ? 'Reservation plan' : 'Ownership plan'}</p><h3 className="mt-1 text-lg font-semibold">{order.customer_name}</h3><p className="mt-1 font-mono text-xs text-muted-foreground">{order.tracking_reference}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold capitalize">{order.status.replaceAll('_', ' ')}</span></div><div className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4"><p><span className="text-muted-foreground">Item: </span>{item?.item_name_snapshot ?? plan?.terms_snapshot.package_name as string ?? 'Plan request'}{item?.quantity ? ` × ${item.quantity}` : ''}</p><p><span className="text-muted-foreground">Total: </span>{formatPeso(order.total_centavos)}</p><p><span className="text-muted-foreground">Phone: </span><a href={`tel:${order.customer_phone}`} className="underline underline-offset-2">{order.customer_phone}</a></p><p><span className="text-muted-foreground">Received: </span>{new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(order.created_at))}</p>{order.customer_email && <p><span className="text-muted-foreground">Email: </span><a href={`mailto:${order.customer_email}`} className="underline underline-offset-2">{order.customer_email}</a></p>}{order.fulfillment_method === 'delivery' && <p className="sm:col-span-2"><span className="text-muted-foreground">Delivery: </span>{order.delivery_address}</p>}{order.notes && <p className="sm:col-span-2"><span className="text-muted-foreground">Notes: </span>{order.notes}</p>}</div><StaffOrderControls order={order} item={item} plan={plan} balance={balance} /></article>
      })}</div> : <p className="mt-4 text-sm text-muted-foreground">No requests have been submitted yet.</p>}</section>
      <section className="surface p-5 sm:p-7"><p className="eyebrow">Recent cash transactions</p><h2 className="mt-1 font-serif text-2xl">Latest payments</h2>{paymentRows.length ? <div className="mt-4 divide-y divide-border">{paymentRows.slice(0, 10).map((payment) => { const order = orderRows.find((row) => row.id === payment.order_id); return <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{order?.customer_name ?? 'Customer'}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{payment.payment_type.replaceAll('_', ' ')} · {new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(payment.received_at))}</p></div><p className="font-semibold">{formatPeso(payment.amount_centavos)}</p></div>})}</div> : <p className="mt-4 text-sm text-muted-foreground">No payments have been recorded yet.</p>}</section>
    </div>
  </main>
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="surface p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-xl font-semibold tracking-tight">{value}</p></div>
}
