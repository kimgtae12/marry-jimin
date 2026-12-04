import { localStore, supabase } from '@/shared/api'
import type { GuestbookEntry, NewGuestbookEntry } from '../model/types'

const TABLE = 'guestbook'
const LOCAL_KEY = 'marry-jimin:guestbook'

export type GuestbookPage = { entries: GuestbookEntry[]; total: number }

/**
 * 최신순으로 size 개씩. before(마지막으로 받은 글의 created_at)보다 오래된 글만 가져와서
 * 그 사이 새 글이 올라와도 목록이 밀리거나 겹치지 않는다.
 */
export async function fetchGuestbookPage(size: number, before?: string): Promise<GuestbookPage> {
  if (!supabase) {
    const all = localStore.list<GuestbookEntry>(LOCAL_KEY)
    const rest = before ? all.filter((e) => e.created_at < before) : all
    return { entries: rest.slice(0, size), total: all.length }
  }

  let query = supabase
    .from(TABLE)
    .select('id, name, message, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(size)
  if (before) query = query.lt('created_at', before)
  const { data, count, error } = await query
  if (error) throw error
  return { entries: data as GuestbookEntry[], total: count ?? 0 }
}

export async function createGuestbook(entry: NewGuestbookEntry): Promise<GuestbookEntry> {
  if (!supabase) {
    const local: GuestbookEntry = {
      ...entry,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    }
    localStore.prepend(LOCAL_KEY, local)
    return local
  }

  const { data, error } = await supabase
    .from(TABLE)
    .insert(entry)
    .select('id, name, message, created_at')
    .single()
  if (error) throw error
  return data as GuestbookEntry
}
