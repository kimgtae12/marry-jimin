import { adminClient } from '@/shared/api'
import type { RsvpMeal, RsvpSide } from '@/entities/rsvp'

export type RsvpRow = {
  id: string
  side: RsvpSide
  name: string
  attending: boolean
  headcount: number
  meal: RsvpMeal
  created_at: string
}

const client = () => {
  if (!adminClient) throw new Error('Supabase 가 설정되지 않았습니다')
  return adminClient
}

export async function fetchRsvps(): Promise<RsvpRow[]> {
  const { data, error } = await client()
    .from('rsvp')
    .select('id,side,name,attending,headcount,meal,created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function deleteRsvp(id: string) {
  const { error } = await client().from('rsvp').delete().eq('id', id)
  if (error) throw error
}
