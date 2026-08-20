import { useEffect, useState } from 'react'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { supabase } from './supabaseClient'

function hashHasRecovery(): boolean {
  const hash = window.location.hash.replace(/^#/, '')
  if (!hash) return false
  const params = new URLSearchParams(hash)
  return params.get('type') === 'recovery'
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(() => hashHasRecovery())

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (hashHasRecovery()) setPasswordRecovery(true)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, next) => {
      setSession(next)
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
      if (event === 'SIGNED_OUT') setPasswordRecovery(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const clearPasswordRecovery = () => {
    setPasswordRecovery(false)
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }

  return { session, loading, user: session?.user ?? null, passwordRecovery, clearPasswordRecovery }
}
