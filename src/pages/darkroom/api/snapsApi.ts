import { zipSync } from 'fflate'
import { adminClient } from '@/shared/api'

const BUCKET = 'guest-snaps'
const URL_TTL = 60 * 60 // 1시간

export type SnapRow = {
  id: string
  name: string
  phone: string
  paths: string[]
  created_at: string
}

const client = () => {
  if (!adminClient) throw new Error('Supabase 가 설정되지 않았습니다')
  return adminClient
}

export async function fetchSnaps(): Promise<SnapRow[]> {
  const { data, error } = await client()
    .from('guest_snap')
    .select('id,name,phone,paths,created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

/** 미리보기용 서명 URL (path → url) */
export async function signUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {}
  const { data, error } = await client().storage.from(BUCKET).createSignedUrls(paths, URL_TTL)
  if (error) throw error
  const map: Record<string, string> = {}
  for (const d of data ?? []) if (d.path && d.signedUrl) map[d.path] = d.signedUrl
  return map
}

/** 한 장 바로 내려받기 (Content-Disposition: attachment) */
export async function downloadOne(path: string, filename: string) {
  const { data, error } = await client().storage.from(BUCKET).createSignedUrl(path, URL_TTL, { download: filename })
  if (error) throw error
  window.location.href = data.signedUrl
}

/** 원본 사진들을 File 로 내려받기 */
export async function fetchFiles(
  files: { path: string; name: string }[],
  onProgress?: (done: number, total: number) => void,
): Promise<File[]> {
  const out: File[] = []
  let done = 0
  for (const f of files) {
    const { data, error } = await client().storage.from(BUCKET).download(f.path)
    if (error) throw error
    out.push(new File([data], f.name.split('/').pop() ?? f.name, { type: data.type || 'image/jpeg' }))
    onProgress?.(++done, files.length)
  }
  return out
}

/** 여러 장을 ZIP 하나로 (사진은 이미 압축돼 있어 무압축 저장) */
export async function buildZip(
  files: { path: string; name: string }[],
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const fetched = await fetchFiles(files, onProgress)
  const entries: Record<string, Uint8Array> = {}
  for (let i = 0; i < files.length; i++) entries[files[i].name] = new Uint8Array(await fetched[i].arrayBuffer())
  const zipped = zipSync(entries, { level: 0 })
  return new Blob([zipped.buffer as ArrayBuffer], { type: 'application/zip' })
}

/** 사진 파일과 기록을 함께 삭제 */
export async function deleteSnap(row: SnapRow) {
  const c = client()
  const { error: e1 } = await c.storage.from(BUCKET).remove(row.paths)
  if (e1) throw e1
  const { error: e2 } = await c.from('guest_snap').delete().eq('id', row.id)
  if (e2) throw e2
}

/** 파일 이름: 이름_뒷4자리_01.jpg */
export const fileNameOf = (row: SnapRow, path: string, i: number) => {
  const ext = path.split('.').pop() ?? 'jpg'
  const safe = row.name.replace(/[\\/:*?"<>|]/g, '_')
  return `${safe}_${row.phone.slice(-4)}_${String(i + 1).padStart(2, '0')}.${ext}`
}
