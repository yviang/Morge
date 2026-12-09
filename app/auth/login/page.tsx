import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { AuthForm } from '@/components/auth-form'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return <main className="auth-background grid min-h-screen place-items-center px-4 py-10"><section className="surface w-full max-w-md p-6 sm:p-9"><Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16} aria-hidden="true" /> Back to home</Link><p className="eyebrow mt-8">Welcome back</p><h1 className="mt-2 font-serif text-3xl">Sign in to your account.</h1><p className="mt-3 mb-7 text-sm leading-relaxed text-muted-foreground">View requests, plans, payment history, and receipts. Staff can use this sign-in as well.</p><AuthForm mode="login" nextPath={next} /></section></main>
}
