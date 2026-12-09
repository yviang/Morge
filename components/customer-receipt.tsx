'use client'

import { printReceipt } from '@/lib/print-receipt'
import { formatPeso } from '@/components/casket-card'

type Receipt = { id: string; receipt_number: string; issued_at: string; receipt_snapshot: Record<string, unknown> }

export function CustomerReceipt({ receipt }: { receipt: Receipt }) {
  const amount = Number(receipt.receipt_snapshot.amount_centavos ?? 0)
  const paymentType = String(receipt.receipt_snapshot.payment_type ?? '').replaceAll('_', ' ')
  const customer = String(receipt.receipt_snapshot.customer_name ?? 'Customer')
  const reference = String(receipt.receipt_snapshot.order_reference ?? '')
  const date = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' }).format(new Date(receipt.issued_at))

  return <article data-receipt-id={receipt.id} className="print-receipt rounded-lg border border-border p-4"><p className="font-mono text-sm font-semibold">{receipt.receipt_number}</p><p className="mt-1 text-xs text-muted-foreground">{date}</p><p className="mt-3 font-semibold">{formatPeso(amount)}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{paymentType}</p><button type="button" onClick={() => printReceipt(receipt.id)} className="mt-3 rounded-full border border-border px-4 py-2 text-sm font-semibold">Print receipt</button><div className="receipt-details"><h2 className="font-serif text-2xl">REST ‘N PAY FUNERAL SERVICES AND MEMORIAL PLAN</h2><p className="mt-1 text-xs uppercase tracking-wider">Cash payment receipt</p><div className="my-5 border-y border-border py-4"><p><span className="text-muted-foreground">Receipt number: </span>{receipt.receipt_number}</p><p className="mt-2"><span className="text-muted-foreground">Date: </span>{date}</p><p className="mt-2"><span className="text-muted-foreground">Received from: </span>{customer}</p><p className="mt-2"><span className="text-muted-foreground">Order reference: </span>{reference}</p><p className="mt-2 capitalize"><span className="text-muted-foreground">Payment type: </span>{paymentType}</p><p className="mt-4 text-xl font-semibold">Amount received: {formatPeso(amount)}</p></div><p className="text-sm">Payment method: CASH</p><p className="mt-8 text-xs text-muted-foreground">Please keep this receipt for your records.</p></div></article>
}
