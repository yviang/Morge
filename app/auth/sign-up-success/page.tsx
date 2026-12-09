import Link from 'next/link'

export default async function SignUpSuccessPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  const destination = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/account'
  const signInHref = `/auth/login?next=${encodeURIComponent(destination)}`

  return <main className="grid min-h-screen place-items-center px-4 py-10"><section className="surface w-full max-w-md p-8"><p className="eyebrow">Account created</p><h1 className="mt-2 font-serif text-3xl">Check your email.</h1><p className="mt-4 leading-relaxed text-muted-foreground">Follow the confirmation link in your email, then sign in to manage your requests and memorial plan.</p><Link href={signInHref} className="mt-6 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Continue to sign in</Link></section></main>
}
