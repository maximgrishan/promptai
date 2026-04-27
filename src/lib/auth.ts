import { supabase } from './supabaseClient'

let cachedUserId: string | null = null

export async function ensureAuth(): Promise<string> {
  if (cachedUserId) return cachedUserId

  const { data: sessionData } = await supabase.auth.getSession()
  const existing = sessionData.session?.user?.id
  if (existing) {
    cachedUserId = existing
    return existing
  }

  const { data, error } = await supabase.auth.signInAnonymously()
  if (error) throw error
  if (!data.user) throw new Error('Failed to create anonymous user')
  cachedUserId = data.user.id
  return data.user.id
}

export function getUserId(): string {
  if (!cachedUserId) throw new Error('Auth not initialized')
  return cachedUserId
}
