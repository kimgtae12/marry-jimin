/** 대시보드에서 REST 주소(…/rest/v1/)를 그대로 복사해 넣어도 동작하도록 기본 주소만 남긴다 */
const normalizeUrl = (url?: string) => url?.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '') || undefined

export const env = {
  supabaseUrl: normalizeUrl(import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || undefined,
} as const
