import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { formatPeso } from '@/components/casket-card'
import { ProfileEditor } from '@/components/profile-editor'
import { PlanClaimButton } from '@/components/plan-claim-button'
import { CustomerReceipt } from '@/components/customer-receipt'
import { CustomerNavigation } from '@/components/customer-navigation'

export const dynamic = 'force-dynamic'

function localDate(value: string) {
  return new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(value))
}

export default async function AccountPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/auth/login')

  const [{ data: profile }, { data: orders }, { data: plans }, { data: payments }, { data: receipts }] = await Promise.all([
    supabase.from('profiles').select('id,full_name,phone,role').eq('id', auth.user.id).maybeSingle(),
    supabase.from('orders').select('id,order_kind,status,tracking_reference,total_centavos,created_at,fulfillment_method').order('created_at', { ascending: false }).limit(20),
    supabase.from('pre_need_plans').select('id,order_id,package_id,arrangement,frequency,total_centavos,down_payment_centavos,start_date,reservation_expires_on,terms_snapshot,status').order('created_at', { ascending: false }),
    supabase.from('payments').select('id,order_id,plan_id,amount_centavos,payment_type,received_at,note').order('received_at', { ascending: false }).limit(50),
    supabase.from('receipts').select('id,receipt_number,issued_at,receipt_snapshot').order('issued_at', { ascending: false }).limit(50),
  ])
  const rushOrderIds = (orders ?? []).filter((order) => order.order_kind === 'rush').map((order) => order.id)
  const { data: orderItems } = rushOrderIds.length
    ? await supabase.from('order_items').select('order_id,item_name_snapshot,quantity,unit_price_centavos').in('order_id', rushOrderIds)
    : { data: [] }
  const itemsByOrder = new Map<string, { item_name_snapshot: string; quantity: number }[]>()
  for (const item of orderItems ?? []) {
    const items = itemsByOrder.get(item.order_id) ?? []
    items.push({ item_name_snapshot: item.item_name_snapshot, quantity: item.quantity })
    itemsByOrder.set(item.order_id, items)
  }
  const planIds = (plans ?? []).map((plan) => plan.id)
  const { data: schedules } = planIds.length ? await supabase.from('installment_schedules').select('id,plan_id,installment_number,due_date,amount_due_centavos,amount_paid_centavos,status').in('plan_id', planIds).order('due_date') : { data: [] }
  const relatedOrderIds = [...new Set([
    ...(orders ?? []).map((order) => order.id),
    ...(payments ?? []).flatMap((payment) => payment.order_id ? [payment.order_id] : []),
    ...(plans ?? []).map((plan) => plan.order_id),
  ])]
  const { data: paymentOrders } = relatedOrderIds.length
    ? await supabase.from('orders').select('id,tracking_reference').in('id', relatedOrderIds)
    : { data: [] }
  const referenceByOrder = new Map((paymentOrders ?? []).map((order) => [order.id, order.tracking_reference]))
  const orderByPlan = new Map((plans ?? []).map((plan) => [plan.id, plan.order_id]))
  const paidByPlan = new Map<string, number>()
  for (const payment of payments ?? []) if (payment.plan_id) paidByPlan.set(payment.plan_id, (paidByPlan.get(payment.plan_id) ?? 0) + Number(payment.amount_centavos))
  const staff = profile?.role === 'administrator' || profile?.role === 'cashier'

  return <main className="min-h-screen bg-background lg:flex">
    <CustomerNavigation fullName={profile?.full_name} email={auth.user.email} role={profile?.role ?? 'customer'} isStaff={staff} />
    <div className="min-w-0 flex-1">
      <header className="border-b border-border bg-card"><div className="page-shell flex flex-wrap items-center justify-between gap-4 py-5"><div><Link href="/" className="text-sm text-muted-foreground hover:text-foreground">← Home</Link><h1 className="mt-2 font-serif text-3xl">Your account</h1></div></div></header>
      <div className="page-shell mt-8 grid gap-6 pb-16">
      <section id="profile" className="scroll-mt-6 surface p-5 sm:p-7"><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow">Profile</p><h2 className="mt-1 font-serif text-2xl">Your contact details</h2></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold capitalize">{profile?.role ?? 'customer'}</span></div><p className="mb-5 text-sm text-muted-foreground">Signed in as {auth.user.email}</p><ProfileEditor name={profile?.full_name ?? ''} phone={profile?.phone ?? ''} /></section>

      <section id="requests" className="scroll-mt-6 surface p-5 sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Rush Orders</p><h2 className="mt-1 font-serif text-2xl">Your recent requests</h2></div><Link href="/caskets" className="text-sm font-semibold text-primary underline underline-offset-4">Browse caskets</Link></div>
        {(orders ?? []).filter((order) => order.order_kind === 'rush').length ? <div className="mt-5 divide-y divide-border">{(orders ?? []).filter((order) => order.order_kind === 'rush').map((order) => <div className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center" key={order.id}><div><p className="font-semibold">Request <span className="font-mono text-sm">{order.tracking_reference}</span></p>{(itemsByOrder.get(order.id) ?? []).map((item, index) => <p key={`${order.id}-${index}`} className="mt-1 text-sm">{item.item_name_snapshot} × {item.quantity}</p>)}<p className="mt-1 text-xs text-muted-foreground">{localDate(order.created_at)} · {order.fulfillment_method}</p><Link href={`/track?reference=${encodeURIComponent(order.tracking_reference)}`} className="mt-2 inline-block text-xs font-semibold text-primary underline underline-offset-4">Track this request</Link></div><span className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize">{order.status === 'confirmed' ? 'Accepted' : order.status === 'awaiting_payment' ? 'Accepted - awaiting payment' : order.status.replaceAll('_', ' ')}</span><p className="text-sm font-semibold">{formatPeso(order.total_centavos)}</p></div>)}</div> : <p className="mt-5 text-sm text-muted-foreground">You do not have any Rush Order requests yet.</p>}
      </section>

      <section id="plans" className="scroll-mt-6 surface p-5 sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Pre-Need</p><h2 className="mt-1 font-serif text-2xl">Your memorial plans</h2></div><Link href="/memorial-plans" className="text-sm font-semibold text-primary underline underline-offset-4">Explore plans</Link></div>
        {(plans ?? []).length ? <div className="mt-5 grid gap-4">{(plans ?? []).map((plan) => {
          const schedulesForPlan = (schedules ?? []).filter((schedule) => schedule.plan_id === plan.id)
          const planPaid = paidByPlan.get(plan.id) ?? 0
          const balance = Math.max(0, Number(plan.total_centavos) - planPaid)
          const nextDue = schedulesForPlan.find((schedule) => Number(schedule.amount_paid_centavos) < Number(schedule.amount_due_centavos))
          return <article className="rounded-xl border border-border p-4 sm:p-5" key={plan.id}><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{plan.arrangement === 'ownership' ? 'Ownership plan' : 'Reservation plan'}</p><h3 className="mt-1 font-semibold">{plan.terms_snapshot?.package_name ?? 'Memorial plan'}</h3><p className="mt-1 text-xs text-muted-foreground">{plan.frequency} payments · {plan.status.replaceAll('_', ' ')}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">Balance {formatPeso(balance)}</span></div><div className="mt-4 grid gap-3 text-sm sm:grid-cols-3"><p><span className="text-muted-foreground">Total: </span><span className="font-medium">{formatPeso(plan.total_centavos)}</span></p><p><span className="text-muted-foreground">Down payment: </span><span className="font-medium">{formatPeso(plan.down_payment_centavos)}</span></p><p><span className="text-muted-foreground">Next due: </span><span className="font-medium">{nextDue ? localDate(nextDue.due_date) : 'No unpaid installment'}</span></p></div>{schedulesForPlan.length > 0 && <details className="mt-4 border-t border-border pt-3"><summary className="cursor-pointer text-sm font-semibold">Payment schedule ({schedulesForPlan.length})</summary><div className="mt-3 divide-y divide-border">{schedulesForPlan.map((schedule) => <div className="grid grid-cols-[1fr_auto_auto] gap-4 py-2 text-xs sm:text-sm" key={schedule.id}><span>Installment {schedule.installment_number} · {localDate(schedule.due_date)}</span><span className="capitalize text-muted-foreground">{schedule.status}</span><span className="text-right font-medium">{formatPeso(schedule.amount_due_centavos)}</span></div>)}</div></details>}{balance === 0 && ['completed', 'active'].includes(plan.status) && <PlanClaimButton planId={plan.id} />}</article>
        })}</div> : <p className="mt-5 text-sm text-muted-foreground">No memorial plan requests yet. Browse the plans configured by the funeral home.</p>}
      </section>

      <section id="payments" className="scroll-mt-6 surface p-5 sm:p-7"><p className="eyebrow">Payment history</p><h2 className="mt-1 font-serif text-2xl">Cash payments and receipts</h2>{(payments ?? []).length ? <div className="mt-4 divide-y divide-border">{(payments ?? []).map((payment) => { const orderId = payment.order_id ?? (payment.plan_id ? orderByPlan.get(payment.plan_id) : null); const reference = orderId ? referenceByOrder.get(orderId) : null; return <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-medium capitalize">{payment.payment_type.replaceAll('_', ' ')}</p><p className="mt-1 text-xs text-muted-foreground">{localDate(payment.received_at)}</p>{reference && <p className="mt-1 font-mono text-xs text-muted-foreground">Request reference: {reference}</p>}</div><p className="font-semibold">{formatPeso(payment.amount_centavos)}</p></div>})}</div> : <p className="mt-4 text-sm text-muted-foreground">No payments have been recorded.</p>}
        {(receipts ?? []).length > 0 && <details className="mt-4 border-t border-border pt-4"><summary className="cursor-pointer text-sm font-semibold">Receipt records ({receipts?.length})</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">{(receipts ?? []).map((receipt) => <CustomerReceipt key={receipt.id} receipt={receipt} />)}</div></details>}
      </section>
      </div>
    </div>
  </main>
}
