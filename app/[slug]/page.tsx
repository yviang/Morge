import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Content } from 'v0-cms/react'
import { SiteFrame } from '@/components/site-shell'
import { cms } from '@/lib/cms'

const allowedPages = ['about', 'how-it-works', 'contact']

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  if (!allowedPages.includes(slug)) return {}
  const page = await cms.getEntry('pages', slug)
  return page?.data.status === 'published' ? { title: page.title, description: page.data.description } : {}
}

export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!allowedPages.includes(slug)) notFound()
  const page = await cms.getEntry('pages', slug)
  if (!page || page.data.status !== 'published') notFound()

  return (
    <SiteFrame>
      <main className="page-shell section-space max-w-4xl">
        <p className="eyebrow">{page.data.eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-balance sm:text-5xl">{page.data.headline || page.title}</h1>
        {page.data.summary && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{page.data.summary}</p>}
        {slug === 'contact' && <div className="mt-7 grid gap-4 sm:grid-cols-2">{page.data.phone && <div className="surface p-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Phone</p><a className="mt-2 block text-lg font-semibold text-primary" href={`tel:${page.data.phone.replace(/[^+0-9]/g, '')}`}>{page.data.phone}</a></div>}{page.data.address && <div className="surface p-5"><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Address</p><p className="mt-2 whitespace-pre-line">{page.data.address}</p></div>}</div>}
        <article className="prose-content mt-8 border-t border-border pt-6"><Content markdown={page.body} /></article>
        {page.data.actionLabel && page.data.actionHref && <a href={page.data.actionHref} className="mt-7 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">{page.data.actionLabel}</a>}
      </main>
    </SiteFrame>
  )
}
