import Link from 'next/link'

export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams
  const allowedCode = typeof params.error === 'string' && /^[a-z0-9_-]{1,64}$/.test(params.error) ? params.error : ''
  return <main className="grid min-h-screen place-items-center px-4 py-10"><section className="surface w-full max-w-md p-8"><p className="eyebrow">Sign-in issue</p><h1 className="mt-2 font-serif text-3xl">We could not complete that step.</h1><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Please return to sign in and try again. If the issue continues, contact the funeral home.</p>{allowedCode && <p className="mt-3 font-mono text-xs text-muted-foreground">Reference: {allowedCode}</p>}<Link href="/auth/login" className="mt-6 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Back to sign in</Link></section></main>
}
