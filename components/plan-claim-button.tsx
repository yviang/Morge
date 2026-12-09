'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function PlanClaimButton({ planId }: { planId: string }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function requestClaim() {
    setBusy(true)
    setMessage('')
    const supabase = createClient()
    const { error } = await supabase.rpc('request_plan_claim', { p_plan_id: planId })
    setBusy(false)
    setMessage(error ? error.message.slice(0, 180) : 'Claim request sent to the funeral home.')
    if (!error) router.refresh()
  }

  return <div className="mt-4"><button type="button" onClick={requestClaim} disabled={busy} className="rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary disabled:opacity-60">{busy ? 'Sending…' : 'Request a claim'}</button>{message && <p role="status" className="mt-2 text-xs text-muted-foreground">{message}</p>}</div>
}
