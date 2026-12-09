'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { SignOutButton } from '@/components/sign-out-button'

export function SiteAuthActions() {
  const [ready, setReady] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session))
      setReady(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (!ready) return <div className="h-10 w-40" aria-hidden="true" />

  return (
    <div className="flex items-center gap-3 text-sm">
      {isAuthenticated ? (
        <>
          <Link href="/account" className="font-medium text-foreground hover:text-primary">My account</Link>
          <SignOutButton />
        </>
      ) : (
        <>
          <Link href="/auth/login" className="font-medium text-foreground hover:text-primary">Sign in</Link>
          <Link href="/auth/sign-up" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 font-medium text-primary-foreground transition hover:opacity-90">
            Create account <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </>
      )}
    </div>
  )
}
