'use client'

import { createClient } from '@/lib/supabase/client'

export function SignOutButton() {
  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.assign('/')
  }
  return <button type="button" onClick={signOut} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">Sign out</button>
}
