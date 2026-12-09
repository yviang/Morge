'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatPeso } from '@/components/casket-card'
import { printReceipt } from '@/lib/print-receipt'

type Order = { id: string; order_kind: 'rush' | 'pre_need'; status: string; tracking_reference: string; customer_name: string; customer_email: string; customer_phone: string; fulfillment_method: string; delivery_address: string; total_centavos: number | string; notes: string; created_at: string }
type Item = { order_id: string; item_name_snapshot: string; quantity: number; unit_price_centavos: number | string }
type Plan = { id: string; order_id: string; arrangement: string; frequency: string; status: string; terms_snapshot: Record<string, unknown> }
type PaymentReceipt = { receipt_number: string; amount_centavos: number; payment_type: string; customer_name: string; received_at: string; tracking_reference: string; received_by: string }

export function StaffOrderControls({ order, item, plan, balance }: { order: Order; item?: Item; plan?: Plan; balance: number }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null)
  const [idempotencyKey, setIdempotencyKey] = useState('')
  const router = useRouter()
  const payable = ['awaiting_payment', 'confirmed', 'in_progress', 'ready'].includes(order.status) && balance > 0

  async function decide(decision: 'approved' | 'rejected') {
    setBusy(true); setError('')
    const supabase = createClient()
    const functionName = order.order_kind === 'rush' ? 'decide_rush_order' : 'decide_pre_need_request'
    const { error: actionError } = await supabase.rpc(functionName, { p_order_id: order.id, p_decision: decision })
    setBusy(false)
    if (actionError) { setError(actionError.message.slice(0, 180)); return }
    router.refresh()
  }

  async function transition(status: 'in_progress' | 'ready' | 'completed' | 'cancelled') {
    setBusy(true); setError('')
    const supabase = createClient()
    const { error: transitionError } = await supabase.rpc('set_order_status', { p_order_id: order.id, p_status: status })
    setBusy(false)
    if (transitionError) { setError(transitionError.message.slice(0, 180)); return }
    router.refresh()
  }

  async function completeClaim() {
    if (!plan) return
    setBusy(true); setError('')
    const supabase = createClient()
    const { error: claimError } = await supabase.rpc('complete_plan_claim', { p_plan_id: plan.id })
    setBusy(false)
    if (claimError) { setError(claimError.message.slice(0, 180)); return }
    router.refresh()
  }

  async function recordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('')
    const form = new FormData(event.currentTarget)
    const amount = Math.round(Number(form.get('amount')) * 100)
    if (order.order_kind === 'rush' && amount !== balance) { setBusy(false); setError(`Rush Orders require the full remaining cash balance of ${formatPeso(balance)}.`); return }
    const supabase = createClient()
    const key = idempotencyKey || crypto.randomUUID()
    setIdempotencyKey(key)
    const paymentType = order.order_kind === 'rush' ? 'full_payment' : String(form.get('paymentType') ?? 'installment')
    const args = { p_amount_centavos: amount, p_payment_type: paymentType, p_idempotency_key: key, p_note: String(form.get('note') ?? '') }
    const result = order.order_kind === 'rush'
      ? await supabase.rpc('record_cash_payment', { p_order_id: order.id, ...args })
      : await supabase.rpc('record_pre_need_cash_payment', { p_plan_id: plan?.id, ...args })
    setBusy(false)
    if (result.error) {
      const message = result.error.message
      setError(message.includes('gen_random_bytes')
        ? 'Payment was not recorded. The Supabase cash-payment function is missing pgcrypto or cannot find it in its search path.'
        : message.slice(0, 200))
      return
    }
    const data = Array.isArray(result.data) ? result.data[0] : result.data
    if (!data?.receipt_number) { setError('The payment did not return a receipt. Please check the payment history.'); return }
    const { data: authData } = await supabase.auth.getUser()
    setReceipt({ receipt_number: data.receipt_number, amount_centavos: amount, payment_type: paymentType, customer_name: order.customer_name, received_at: new Date().toISOString(), tracking_reference: order.tracking_reference, received_by: authData.user?.email ?? 'Authorized staff' })
    setIdempotencyKey(crypto.randomUUID())
    router.push('/staff/transactions')
  }

  return <div className="mt-4 border-t border-border pt-4">
    {order.status === 'requested' && <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => decide('approved')} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">{order.order_kind === 'rush' ? 'Accept order' : 'Approve request'}</button><button type="button" disabled={busy} onClick={() => decide('rejected')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-60">Reject request</button></div>}
    {order.status === 'confirmed' && <button type="button" disabled={busy} onClick={() => transition('in_progress')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-60">Mark in progress</button>}
    {order.status === 'in_progress' && <button type="button" disabled={busy} onClick={() => transition('ready')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-60">Mark ready</button>}
    {order.status === 'ready' && <button type="button" disabled={busy} onClick={() => transition('completed')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-60">Complete fulfillment</button>}
    {order.status === 'awaiting_payment' && balance === Number(order.total_centavos) && <button type="button" disabled={busy} onClick={() => transition('cancelled')} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-muted-foreground disabled:opacity-60">Cancel unpaid request</button>}
    {plan?.status === 'claim_requested' && <button type="button" disabled={busy} onClick={completeClaim} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">Confirm plan claim</button>}
    {payable && <form onSubmit={recordPayment} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><label className="field-label">Cash received (PHP)<input className="field" name="amount" type="number" step="0.01" min="0.01" max={balance / 100} defaultValue={balance / 100} required /></label>{order.order_kind === 'pre_need' ? <label className="field-label">Payment type<select className="field" name="paymentType"><option value="down_payment">Down payment</option><option value="installment">Installment</option><option value="full_payment">Full payment</option></select></label> : <div><p className="text-xs text-muted-foreground">Rush Order balance</p><p className="mt-1 font-semibold">{formatPeso(balance)}</p></div>}<button type="submit" disabled={busy} className="rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy ? 'Recording…' : 'Record cash'}</button><label className="field-label sm:col-span-2">Cash receipt note<input className="field" name="note" maxLength={300} placeholder="Optional note" /></label></form>}
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    {receipt && <section data-receipt-id={receipt.receipt_number} className="print-receipt mt-4 rounded-xl border border-primary/30 bg-muted p-4" aria-live="polite"><p className="eyebrow">Cash receipt issued</p><p className="mt-1 font-mono text-lg font-semibold">{receipt.receipt_number}</p><p className="mt-2 text-sm">{receipt.customer_name} · {formatPeso(receipt.amount_centavos)}</p><p className="text-xs capitalize text-muted-foreground">{receipt.payment_type.replaceAll('_', ' ')} · {new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' }).format(new Date(receipt.received_at))}</p><button type="button" onClick={() => printReceipt(receipt.receipt_number)} className="mt-3 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold">Print receipt</button><div className="receipt-details"><h2 className="font-serif text-2xl">REST ‘N PAY FUNERAL SERVICES AND MEMORIAL PLAN</h2><p className="mt-1 text-xs uppercase tracking-wider">Cash payment receipt</p><div className="my-5 border-y border-border py-4"><p><span className="text-muted-foreground">Receipt number: </span>{receipt.receipt_number}</p><p className="mt-2"><span className="text-muted-foreground">Date: </span>{new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' }).format(new Date(receipt.received_at))}</p><p className="mt-2"><span className="text-muted-foreground">Received from: </span>{receipt.customer_name}</p><p className="mt-2"><span className="text-muted-foreground">Order reference: </span>{receipt.tracking_reference}</p><p className="mt-2 capitalize"><span className="text-muted-foreground">Payment type: </span>{receipt.payment_type.replaceAll('_', ' ')}</p><p className="mt-2"><span className="text-muted-foreground">Received by: </span>{receipt.received_by}</p><p className="mt-4 text-xl font-semibold">Amount received: {formatPeso(receipt.amount_centavos)}</p></div><p className="text-sm">Payment method: CASH</p><p className="mt-8 text-xs text-muted-foreground">Please keep this receipt for your records.</p></div></section>}
    {order.status !== 'requested' && <p className="mt-3 text-xs text-muted-foreground">Status: <span className="capitalize">{order.status.replaceAll('_', ' ')}</span>{balance > 0 ? ` · Balance ${formatPeso(balance)}` : ' · Paid in full'}</p>}
  </div>
}
