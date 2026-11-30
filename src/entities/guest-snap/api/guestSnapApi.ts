import { supabase } from '@/shared/api'
import { compressImage } from '@/shared/lib'
import type { NewGuestSnap, UploadProgress, UploadResult } from '../model/types'

const BUCKET = 'guest-snaps'
/** 동시에 올리는 장수 — 모바일 회선에서 너무 많으면 오히려 느려짐 */
const CONCURRENCY = 3

export const isGuestSnapEnabled = () => supabase !== null

const randomId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

const extOf = (type: string) =>
  ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' })[type] ??
  'jpg'

/**
 * 사진을 줄여서 비공개 버킷에 올리고, 이름·연락처와 파일 경로를 한 줄로 남긴다.
 * (버킷/테이블 모두 insert 만 허용 — 하객은 다른 사람 사진·연락처를 볼 수 없음)
 */
export async function uploadGuestSnap(
  { name, phone, files }: NewGuestSnap,
  onProgress?: (p: UploadProgress) => void,
): Promise<UploadResult> {
  if (!supabase) throw new Error('Supabase 가 설정되지 않았습니다')
  const client = supabase

  // 같은 사람이 올린 사진은 한 폴더에 (날짜_이름_랜덤)
  const day = new Date().toISOString().slice(0, 10)
  const folder = `${day}/${randomId()}`
  const paths: string[] = []
  let done = 0
  onProgress?.({ done, total: files.length })

  const queue = files.map((file, i) => ({ file, i }))
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      try {
        const blob = await compressImage(job.file)
        const type = blob.type || job.file.type || 'image/jpeg'
        const path = `${folder}/${String(job.i + 1).padStart(2, '0')}.${extOf(type)}`
        const { error } = await client.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false })
        if (!error) paths.push(path)
      } finally {
        onProgress?.({ done: ++done, total: files.length })
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker))

  if (!paths.length) throw new Error('사진을 올리지 못했습니다')
  paths.sort()
  const { error } = await client.from('guest_snap').insert({ name, phone, paths, agreed: true })
  if (error) throw error
  return { uploaded: paths.length, failed: files.length - paths.length }
}
