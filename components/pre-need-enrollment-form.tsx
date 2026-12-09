'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatPeso } from '@/components/casket-card'

type PackageInfo = { id: string; price_centavos: number | string; down_payment_centavos: number | string; installment_count: number | null; frequency: 'weekly' | 'monthly'; arrangement: 'ownership' | 'reservation' }

export function PreNeedEnrollmentForm({ plan, isAuthenticated }: { plan: PackageInfo; isAuthenticated: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')
  const router = useRouter()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const supabase = createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) {
      window.location.href = '/auth/login'
      return
    }
    const startDate = form.get('startDate')
    const { data, error: requestError } = await supabase.rpc('create_pre_need_request', {
      p_package_id: plan.id,
      p_start_date: String(startDate ?? ''),
    })
    setBusy(false)
    if (requestError) {
      setError(requestError.message.slice(0, 220))
      return
    }
    const result = Array.isArray(data) ? data[0] : data
    if (!result?.tracking_reference) {
      setError('We could not create the request. Please contact the funeral home.')
      return
    }
    setReference(result.tracking_reference)
    router.refresh()
  }

  const minDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date())
  const remaining = Math.max(0, Number(plan.price_centavos) - Number(plan.down_payment_centavos))
  const installment = plan.installment_count ? Math.floor(remaining / plan.installment_count) : 0
  const extraCentavos = plan.installment_count ? remaining % plan.installment_count : 0

  if (reference) return <div className="mt-5 rounded-xl bg-muted p-4" role="status"><p className="font-semibold">Enrollment request received.</p><p className="mt-1 text-sm text-muted-foreground">Staff will review the configured terms before any payment is accepted.</p><p className="mt-3 font-mono font-semibold tracking-wider">{reference}</p><Link href="/account" className="mt-3 inline-block text-sm font-semibold text-primary underline underline-offset-4">View your account</Link></div>

  return (
    <form onSubmit={submit} className="mt-5 grid gap-3 border-t border-border pt-4">
      <label className="field-label">Preferred first payment date<input className="field" type="date" name="startDate" min={minDate} required /></label>
      <p className="text-xs leading-relaxed text-muted-foreground">The request must be reviewed by staff. The installment estimate uses the funeral home&apos;s configured payment schedule; final terms are confirmed before acceptance.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={busy || !plan.installment_count} className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy ? 'Sending request…' : 'Request enrollment'}</button>
      {!isAuthenticated && (
        <p className="text-center text-xs text-muted-foreground">
          Enrollment requires an account.{' '}
          <Link href="/auth/login" className="font-semibold text-primary underline underline-offset-4">Sign in</Link>
          {' or '}
          <Link href="/auth/sign-up" className="font-semibold text-primary underline underline-offset-4">create an account</Link>.
        </p>
      )}
    </form>
  )
}
