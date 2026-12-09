'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { SignOutButton } from '@/components/sign-out-button'

const navigation = [
  { href: '/account#profile', label: 'Overview' },
  { href: '/account#requests', label: 'Rush Orders' },
  { href: '/account#plans', label: 'Memorial plans' },
  { href: '/account#payments', label: 'Payments and receipts' },
]

export function CustomerNavigation({
  fullName,
  email,
  role,
  isStaff,
}: {
  fullName?: string | null
  email?: string | null
  role: string
  isStaff: boolean
}) {
  const [activeSection, setActiveSection] = useState('profile')
  const displayName = fullName || email || 'Customer'
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  useEffect(() => {
    function updateActiveSection() {
      setActiveSection(window.location.hash.slice(1) || 'profile')
    }

    updateActiveSection()
    window.addEventListener('hashchange', updateActiveSection)
    return () => window.removeEventListener('hashchange', updateActiveSection)
  }, [])

  return (
    <aside className="flex flex-col bg-primary px-4 py-6 text-primary-foreground lg:sticky lg:top-0 lg:h-screen lg:min-h-screen lg:w-72 lg:shrink-0 lg:px-5">
      <Link href="/" className="inline-flex w-fit flex-col px-2" aria-label="Rest ‘N Pay Funeral Services and Memorial Plan home">
        <span className="font-serif text-2xl tracking-[0.12em]">REST ‘N PAY</span>
        <span className="mt-1 text-[0.65rem] tracking-[0.12em] text-primary-foreground/65">FUNERAL SERVICES AND MEMORIAL PLAN</span>
      </Link>

      <p className="mt-8 px-2 text-[0.65rem] font-semibold tracking-[0.2em] text-primary-foreground/65 lg:mt-12">MY ACCOUNT</p>
      <nav aria-label="Customer account navigation" className="mt-3 grid grid-cols-2 gap-1 lg:block">
        {navigation.map((item) => {
          const active = activeSection === item.href.split('#')[1]
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'location' : undefined}
              className={`flex min-h-11 items-center rounded-sm border-l-[3px] px-3 py-3 text-sm transition-colors ${
                active
                  ? 'border-accent bg-white/15 text-primary-foreground'
                  : 'border-transparent text-primary-foreground/80 hover:border-accent hover:bg-white/10 hover:text-primary-foreground'
              }`}
            >
              {item.label}
            </Link>
          )
        })}
        {isStaff && (
          <Link
            href="/staff"
            className="flex min-h-11 items-center rounded-sm border-l-[3px] border-transparent px-3 py-3 text-sm text-primary-foreground/80 transition-colors hover:border-accent hover:bg-white/10 hover:text-primary-foreground"
          >
            Staff dashboard
          </Link>
        )}
      </nav>

      <div className="mt-6 border-t border-primary-foreground/20 pt-5 lg:mt-auto">
        <div className="flex items-center gap-3 px-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent font-serif text-sm text-accent-foreground">
            {initials}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{displayName}</span>
            <span className="mt-0.5 block text-xs capitalize text-primary-foreground/65">{role}</span>
          </span>
        </div>
        <SignOutButton className="mt-4 flex w-full items-center rounded-none border-0 px-2 text-xs font-normal text-primary-foreground/70 hover:bg-white/10 hover:text-primary-foreground" />
      </div>
    </aside>
  )
}
