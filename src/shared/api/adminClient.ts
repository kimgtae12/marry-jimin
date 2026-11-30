import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from '@/shared/config'

/**
 * 관리자 페이지 전용 클라이언트 — 로그인 세션을 탭이 닫힐 때까지(sessionStorage)만 유지.
 * 청첩장 본문 클라이언트(세션 없음)와 분리.
 */
export const adminClient: SupabaseClient | null =
  env.supabaseUrl && env.supabaseAnonKey
    ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
        auth: { persistSession: true, storage: window.sessionStorage, storageKey: 'marry-jimin-admin' },
      })
    : null
