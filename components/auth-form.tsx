'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

function getRequestedPath(fallback: string) {
  const requestedPath = new URLSearchParams(window.location.search).get('next')
  if (!requestedPath) return fallback
  const target = new URL(requestedPath, window.location.origin)
  return target.origin === window.location.origin
    ? `${target.pathname}${target.search}${target.hash}`
    : fallback
}

function signUpRedirect() {
  const configured = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL
  const redirect = configured ? new URL(configured) : new URL('/auth/callback', window.location.origin)
  const success = new URL('/auth/sign-up-success', window.location.origin)
  success.searchParams.set('next', getRequestedPath('/account'))
  redirect.searchParams.set('next', `${success.pathname}${success.search}`)
  return redirect.toString()
}

function authErrorMessage(code: string | undefined, signingUp: boolean) {
  if (code === 'weak_password') return 'Choose a stronger password with at least 8 characters.'
  if (code === 'email_not_confirmed') return 'Please confirm your email address before signing in.'
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') return 'Too many attempts. Please wait a little and try again.'
  if (!signingUp && (code === 'invalid_credentials' || code === 'user_not_found')) return 'Invalid email or password.'
  if (signingUp && code === 'email_address_invalid') return 'Enter a valid email address.'
  if (signingUp) return 'If this email can be registered, confirmation instructions will be sent.'
  return 'We could not complete sign-in. Please try again.'
}

export function AuthForm({ mode, nextPath }: { mode: 'login' | 'sign-up'; nextPath?: string }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const router = useRouter()
  const signingUp = mode === 'sign-up'
  const alternateAuthHref = nextPath
    ? `${signingUp ? '/auth/login' : '/auth/sign-up'}?next=${encodeURIComponent(nextPath)}`
    : signingUp ? '/auth/login' : '/auth/sign-up'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setIsError(false)
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const supabase = createClient()
    if (signingUp) {
      const name = String(form.get('name') ?? '').trim()
      const phone = String(form.get('phone') ?? '').trim()
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, phone },
          emailRedirectTo: signUpRedirect(),
        },
      })
      setBusy(false)
      if (error) { setIsError(true); setMessage(authErrorMessage(error.code, true)); return }
      if (data.session) { router.replace(getRequestedPath('/account')); router.refresh(); return }
      setMessage('Check your email to confirm your account, then sign in.')
      return
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setBusy(false)
      setIsError(true)
      setMessage(authErrorMessage(error.code, false))
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle()
    setBusy(false)
    if (profileError) {
      setIsError(true)
      setMessage('Signed in, but we could not load your account role. Please try again or contact the administrator.')
      return
    }

    const destination = profile?.role === 'administrator' || profile?.role === 'cashier'
      ? '/staff'
      : getRequestedPath('/account')
    router.replace(destination)
    router.refresh()
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      {signingUp && <><label className="field-label">Full name<input className="field" name="name" autoComplete="name" minLength={2} maxLength={120} required /></label><label className="field-label">Phone number<input className="field" name="phone" type="tel" autoComplete="tel" minLength={8} maxLength={24} required /></label></>}
      <label className="field-label">Email address<input className="field" name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label className="field-label">Password<input className="field" name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'} minLength={8} maxLength={72} required /></label>
      {message && <p className={isError ? 'text-sm text-destructive' : 'text-sm text-primary'} role={isError ? 'alert' : 'status'}>{message}</p>}
      <button type="submit" disabled={busy} className="mt-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">{busy ? 'Please wait…' : signingUp ? 'Create account' : 'Sign in'}</button>
      <p className="text-center text-sm text-muted-foreground">{signingUp ? 'Already have an account?' : 'New to Rest ‘N Pay?'}{' '}<Link className="font-semibold text-primary underline underline-offset-4" href={alternateAuthHref}>{signingUp ? 'Sign in' : 'Create an account'}</Link></p>
    </form>
  )
}
