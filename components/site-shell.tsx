import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

const links = [
  { href: '/caskets', label: 'Caskets' },
  { href: '/memorial-plans', label: 'Memorial plans' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/about', label: 'About' },
]

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-background">
      <div className="page-shell flex min-h-18 flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4">
        <Link href="/" className="flex items-center gap-3" aria-label="Eloria Funeral Home home">
          <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">E</span>
          <span className="leading-tight">
            <span className="block font-serif text-lg font-semibold tracking-[0.16em]">ELORIA</span>
            <span className="block text-xs tracking-wide text-muted-foreground">FUNERAL HOME</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground md:order-none md:w-auto">
          {links.map((link) => <Link key={link.href} href={link.href} className="transition-colors hover:text-foreground">{link.label}</Link>)}
          <Link href="/track" className="transition-colors hover:text-foreground">Track a request</Link>
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/auth/login" className="font-medium text-foreground hover:text-primary">Sign in</Link>
          <Link href="/auth/sign-up" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 font-medium text-primary-foreground transition hover:opacity-90">
            Create account <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </div>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card py-8">
      <div className="page-shell flex flex-col gap-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>ELORIA FUNERAL HOME · Compassionate guidance for every family.</p>
        <div className="flex flex-wrap gap-5">
          <Link href="/contact" className="hover:text-foreground">Contact</Link>
          <Link href="/track" className="hover:text-foreground">Track a request</Link>
          <Link href="/auth/login" className="hover:text-foreground">Staff sign in</Link>
        </div>
      </div>
    </footer>
  )
}

export function SiteFrame({ children }: { children: React.ReactNode }) {
  return <><SiteHeader />{children}<SiteFooter /></>
}
