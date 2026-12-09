import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { formatPeso } from '@/components/casket-card'
import { PreNeedEnrollmentForm } from '@/components/pre-need-enrollment-form'
import { SiteFrame } from '@/components/site-shell'

export const metadata: Metadata = { title: 'Memorial plans', description: 'Review funeral-home configured memorial plan options and request enrollment.' }
export const dynamic = 'force-dynamic'

type Plan = { id: string; name: string; description: string; price_centavos: number | string; down_payment_centavos: number | string; arrangement: 'ownership' | 'reservation'; frequency: 'weekly' | 'monthly'; reservation_validity_days: number | null; claim_terms: string; installment_count: number | null }

export default async function MemorialPlansPage() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  const { data } = await supabase.from('memorial_packages').select('id,name,description,price_centavos,down_payment_centavos,arrangement,frequency,reservation_validity_days,claim_terms,installment_count').eq('active', true).order('price_centavos')
  const plans = (data ?? []) as Plan[]
  const { data: inclusions } = plans.length ? await supabase.from('package_inclusions').select('package_id,label,sort_order').in('package_id', plans.map((plan) => plan.id)).order('sort_order') : { data: [] }
  const byPlan = new Map<string, string[]>((inclusions ?? []).reduce((items, item) => {
    const current = items.get(item.package_id) ?? []
    current.push(item.label)
    items.set(item.package_id, current)
    return items
  }, new Map<string, string[]>()))

  return (
    <SiteFrame>
      <main className="page-shell section-space">
        <div className="max-w-2xl"><p className="eyebrow">Memorial plans</p><h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">Prepare at a pace that feels right.</h1><p className="mt-5 leading-relaxed text-muted-foreground">Plan prices, down payments, schedules, and claim terms are configured by the funeral home. Send an enrollment request and a staff member will confirm your agreement before collecting any cash payment.</p></div>
        {plans.length ? <div className="mt-10 grid gap-5 lg:grid-cols-2">{plans.map((plan) => {
          const remainder = Math.max(0, Number(plan.price_centavos) - Number(plan.down_payment_centavos))
          const count = plan.installment_count ?? 0
          const base = count ? Math.floor(remainder / count) : 0
          const extra = count ? remainder % count : 0
          return <article className="surface flex flex-col p-6 sm:p-8" key={plan.id}>
            <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow">{plan.arrangement === 'ownership' ? 'Casket ownership' : 'Casket reservation'}</p><h2 className="mt-2 font-serif text-2xl">{plan.name}</h2></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize text-muted-foreground">{plan.frequency} schedule</span></div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{plan.description}</p>
            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-border py-4"><div><p className="text-xs text-muted-foreground">Plan total</p><p className="mt-1 text-lg font-semibold">{formatPeso(plan.price_centavos)}</p></div><div><p className="text-xs text-muted-foreground">Configured down payment</p><p className="mt-1 text-lg font-semibold">{formatPeso(plan.down_payment_centavos)}</p></div></div>
            {count > 0 ? <div className="mt-4 rounded-lg bg-muted p-3 text-sm"><p className="font-medium">{count} {plan.frequency} installments after the down payment</p><p className="mt-1 text-muted-foreground">{formatPeso(base)} each, with the first {extra} payment{extra === 1 ? '' : 's'} adjusted by one centavo.</p></div> : <p className="mt-4 text-sm text-destructive">Enrollment is not available until the schedule is configured.</p>}
            {byPlan.get(plan.id)?.length ? <div className="mt-5"><p className="text-sm font-semibold">Included</p><ul className="mt-2 grid gap-2 text-sm text-muted-foreground">{byPlan.get(plan.id)?.map((label) => <li key={label} className="flex gap-2"><span className="text-primary" aria-hidden="true">✓</span>{label}</li>)}</ul></div> : null}
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{plan.arrangement === 'reservation' ? `Reservation validity: ${plan.reservation_validity_days ? `${plan.reservation_validity_days} days` : 'to be confirmed with the funeral home'}. ` : ''}{plan.claim_terms}</p>
            <div className="mt-auto pt-3"><PreNeedEnrollmentForm plan={plan} isAuthenticated={Boolean(auth.user)} /></div>
          </article>
        })}</div> : <div className="mt-10 rounded-2xl border border-dashed border-border p-8 text-center"><p className="font-medium">Memorial plans are being prepared.</p><p className="mt-2 text-sm text-muted-foreground">Contact us to discuss future planning options.</p></div>}
      </main>
    </SiteFrame>
  )
}
