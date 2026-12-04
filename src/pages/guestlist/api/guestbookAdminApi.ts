import { adminClient } from '@/shared/api'

export type GuestbookRow = { id: string; name: string; message: string; created_at: string }

const client = () => {
  if (!adminClient) throw new Error('Supabase 가 설정되지 않았습니다')
  return adminClient
}

export async function fetchGuestbookAll(): Promise<GuestbookRow[]> {
  const { data, error } = await client()
    .from('guestbook')
    .select('id,name,message,created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

/** 삭제해도 접속 기록(submission_log)에는 작성 당시 내용이 남는다 */
export async function deleteGuestbook(id: string) {
  const { data, error } = await client().from('guestbook').delete().eq('id', id).select('id')
  if (error) throw error
  // 삭제 권한(마이그레이션) 이 없으면 오류 없이 0건 — 실패로 알림
  if (!data?.length) throw new Error('not deleted')
}
