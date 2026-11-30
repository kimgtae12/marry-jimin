import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { adminClient } from '@/shared/api'
import { toAdminEmail, toAdminPassword } from './credentials'

type State = 'loading' | 'signed-out' | 'signed-in'

export function useAdminSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [state, setState] = useState<State>(adminClient ? 'loading' : 'signed-out')

  useEffect(() => {
    if (!adminClient) return
    adminClient.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setState(data.session ? 'signed-in' : 'signed-out')
    })
    const { data } = adminClient.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setState(s ? 'signed-in' : 'signed-out')
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signIn = async (id: string, pw: string) => {
    if (!adminClient) throw new Error('Supabase 가 설정되지 않았습니다')
    const { error } = await adminClient.auth.signInWithPassword({
      email: toAdminEmail(id),
      password: toAdminPassword(pw),
    })
    if (error) throw error
  }
  const signOut = () => adminClient?.auth.signOut()

  return { session, state, signIn, signOut }
}
