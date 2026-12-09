'use client'

import { ArrowUpRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function SignOutButton({ className, showIcon = false }: { className?: string; showIcon?: boolean } = {}) {
  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.assign('/')
  }
  return <button type="button" onClick={signOut} className={className ?? 'rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted'}>{showIcon && <ArrowUpRight size={14} aria-hidden="true" />}Sign out</button>
}
