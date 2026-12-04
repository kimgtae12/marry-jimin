import { adminClient } from '@/shared/api'

export type SubmissionTarget = 'guestbook' | 'guest_snap' | 'rsvp'
export type SubmissionLog = { ip: string | null; user_agent: string | null }

/** 관리자 전용 — 글/사진을 남긴 접속 기록 (row_id → 기록) */
export async function fetchSubmissionLogs(target: SubmissionTarget, ids: string[]): Promise<Record<string, SubmissionLog>> {
  if (!adminClient || !ids.length) return {}
  const { data, error } = await adminClient
    .from('submission_log')
    .select('row_id, ip, user_agent')
    .eq('target', target)
    .in('row_id', ids)
  // 기록 표가 아직 없거나(마이그레이션 전) 실패해도 화면은 그대로 보여준다
  if (error) return {}
  const map: Record<string, SubmissionLog> = {}
  for (const r of data ?? []) map[r.row_id as string] = { ip: r.ip, user_agent: r.user_agent }
  return map
}

/** 'iPhone · Safari' 처럼 기기를 짧게 */
export function describeDevice(ua: string | null): string {
  if (!ua) return ''
  const os = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : '기타'
  const app = /KAKAOTALK/i.test(ua) ? '카카오톡' : /NAVER/.test(ua) ? '네이버' : /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : ''
  return app ? `${os} · ${app}` : os
}
