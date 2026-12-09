import Link from 'next/link'
import { ArrowRight, HandHeart, ShieldCheck, Wallet } from 'lucide-react'
import { Content } from 'v0-cms/react'
import { cms } from '@/lib/cms'
import { createClient } from '@/lib/supabase/server'
import { CasketCard, type CatalogCasket } from '@/components/casket-card'
import { SiteFrame } from '@/components/site-shell'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()
  const [{ data: caskets }, { data: categories }, home, faqs] = await Promise.all([
    supabase.from('caskets').select('id,name,description,material_design,image_url,price_centavos,stock_available,stock_reserved,stock_sold,category_id').eq('active', true).order('price_centavos').limit(9),
    supabase.from('casket_categories').select('id,name').eq('active', true),
    cms.getEntry('pages', 'home'),
    cms.getEntries('faqs'),
  ])
  const categoryNames = new Map((categories ?? []).map((category) => [category.id, category.name]))
  const content = home?.data
  const featured = (caskets ?? []) as CatalogCasket[]
  const visibleCaskets = featured.slice(0, 6)
  const additionalCaskets = featured.slice(6)
  const faqItems = faqs.filter((faq) => faq.data.status === 'published').sort((a, b) => a.data.sortOrder - b.data.sortOrder)

  return (
    <SiteFrame>
      <main>
        <section className="page-shell grid min-h-[570px] items-center gap-10 py-12 md:grid-cols-[1fr_.92fr] md:py-20">
          <div className="max-w-xl">
            <p className="eyebrow">{content?.eyebrow}</p>
            <h1 className="mt-5 max-w-lg font-serif text-5xl leading-[1.07] font-medium tracking-tight text-balance sm:text-6xl">{content?.headline}</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">{content?.summary}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href={content?.actionHref || '/caskets'} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">{content?.actionLabel || 'Explore caskets'}<ArrowRight aria-hidden="true" size={16} /></Link>
              <Link href="/memorial-plans" className="text-sm font-semibold text-primary underline decoration-border underline-offset-4 hover:decoration-primary">Prepare ahead</Link>
            </div>
            <div className="mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-5 text-sm">
              <div className="flex gap-2"><HandHeart className="mt-0.5 shrink-0 text-primary" size={18} aria-hidden="true" /><span className="leading-relaxed text-muted-foreground">Personal guidance</span></div>
              <div className="flex gap-2"><Wallet className="mt-0.5 shrink-0 text-primary" size={18} aria-hidden="true" /><span className="leading-relaxed text-muted-foreground">Cash-only payments</span></div>
              <div className="flex gap-2"><ShieldCheck className="mt-0.5 shrink-0 text-primary" size={18} aria-hidden="true" /><span className="leading-relaxed text-muted-foreground">Clear receipts</span></div>
            </div>
          </div>
          <div className="relative min-h-[360px] overflow-hidden rounded-[1.6rem] bg-muted sm:min-h-[480px]">
            <img src="/images/casket-showroom.png" alt="A quiet, thoughtfully arranged casket showroom" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/75 via-foreground/15 to-transparent p-6 pt-20 text-primary-foreground sm:p-8 sm:pt-28">
              <p className="max-w-sm font-serif text-2xl leading-snug">A steady hand through the decisions that matter.</p>
            </div>
          </div>
        </section>

        <section className="bg-card py-16 sm:py-20" id="caskets">
          <div className="page-shell">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><p className="eyebrow">Available now</p><h2 className="mt-3 font-serif text-3xl sm:text-4xl">Caskets, chosen with care.</h2><p className="mt-3 max-w-xl text-muted-foreground">Browse current selections and request availability. Our team will confirm every order personally.</p></div>
              <Link href="/caskets" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">View all caskets <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
            {featured.length ? <>
              <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visibleCaskets.map((casket) => <CasketCard key={casket.id} casket={casket} categoryName={categoryNames.get(casket.category_id) ?? 'Casket'} />)}</div>
              {additionalCaskets.length > 0 && <details className="mt-8">
                <summary className="mx-auto w-fit cursor-pointer rounded-full border border-border px-5 py-3 text-sm font-semibold text-primary">Show more caskets</summary>
                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{additionalCaskets.map((casket) => <CasketCard key={casket.id} casket={casket} categoryName={categoryNames.get(casket.category_id) ?? 'Casket'} />)}</div>
              </details>}
            </> : <div className="mt-9 rounded-2xl border border-dashed border-border p-8 text-center"><p className="font-medium">Casket selections are being updated.</p><p className="mt-2 text-sm text-muted-foreground">Please contact us for current availability and pricing.</p><Link href="/contact" className="mt-4 inline-block text-sm font-semibold text-primary underline underline-offset-4">Contact the funeral home</Link></div>}
          </div>
        </section>

        <section className="page-shell section-space grid gap-12 md:grid-cols-[.8fr_1fr]">
          <div><p className="eyebrow">Frequently asked</p><h2 className="mt-3 font-serif text-3xl sm:text-4xl">A little more clarity.</h2><p className="mt-4 max-w-sm leading-relaxed text-muted-foreground">For anything not covered here, our team can walk you through the details.</p></div>
          <div className="divide-y divide-border">{faqItems.map((faq) => <details className="group py-5" key={faq.slug}><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold"><span>{faq.data.question || faq.title}</span><span className="text-xl text-primary transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary><div className="prose-content mt-3 text-sm"><Content markdown={faq.body} /></div></details>)}</div>
        </section>

        <section className="bg-primary py-14 text-primary-foreground sm:py-16">
          <div className="page-shell flex flex-col justify-between gap-6 sm:flex-row sm:items-center"><div><p className="text-xs font-semibold uppercase tracking-[.16em] opacity-75">A plan for the future</p><h2 className="mt-2 max-w-2xl font-serif text-3xl leading-tight sm:text-4xl">Preparing ahead can begin with a simple conversation.</h2></div><Link href="/memorial-plans" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-background px-5 py-3 text-sm font-semibold text-primary sm:self-auto">Explore memorial plans <ArrowRight size={16} aria-hidden="true" /></Link></div>
        </section>
      </main>
    </SiteFrame>
  )
}
