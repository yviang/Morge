import type { Metadata } from 'next'
import { TrackOrderForm } from '@/components/track-order-form'
import { SiteFrame } from '@/components/site-shell'

export const metadata: Metadata = { title: 'Track a Rush Order', description: 'Securely check an immediate casket request using its reference and matching phone number.' }

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const params = await searchParams
  const reference = typeof params.reference === 'string' && /^[a-fA-F0-9]{16}$/.test(params.reference) ? params.reference.toUpperCase() : ''
  return <SiteFrame><main className="page-shell section-space max-w-2xl"><p className="eyebrow">Private request lookup</p><h1 className="mt-3 font-serif text-4xl sm:text-5xl">Track your request.</h1><p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">Enter the reference we gave you and the phone number on the request. Both are required to protect your details.</p><div className="mt-8"><TrackOrderForm initialReference={reference} /></div></main></SiteFrame>
}
