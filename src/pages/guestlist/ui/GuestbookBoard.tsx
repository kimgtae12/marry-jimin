import { useCallback, useEffect, useState } from 'react'
import { describeDevice, fetchSubmissionLogs, type SubmissionLog } from '@/entities/submission-log'
import a from '@/shared/ui/AdminLayout/AdminLayout.module.css'
import { deleteGuestbook, fetchGuestbookAll, type GuestbookRow } from '../api/guestbookAdminApi'
import s from './GuestlistPage.module.css'

const when = (iso: string) => new Date(iso).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })

/** 방명록 관리 — 전체 글 + 접속 기록, 문제 글 삭제 */
export function GuestbookBoard() {
  const [rows, setRows] = useState<GuestbookRow[] | null>(null)
  const [logs, setLogs] = useState<Record<string, SubmissionLog>>({})
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const list = await fetchGuestbookAll()
      setError('')
      setRows(list)
      setLogs(await fetchSubmissionLogs('guestbook', list.map((r) => r.id)))
    } catch {
      setError('불러오지 못했어요. 새로고침 해주세요')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const remove = async (r: GuestbookRow) => {
    if (!confirm(`${r.name} 님의 글을 삭제할까요?\n(접속 기록과 작성 내용은 신고용으로 따로 보관돼요)`)) return
    try {
      await deleteGuestbook(r.id)
      setRows((prev) => prev?.filter((x) => x.id !== r.id) ?? null)
    } catch {
      alert('삭제에 실패했어요')
    }
  }

  return (
    <>
      <div className={a.toolbar}>
        <span className={a.summary}>{rows ? `${rows.length}개의 글` : ''}</span>
        <span style={{ flex: 1 }} />
        <button type="button" className="ui-button ui-button--ghost ui-button--small" onClick={() => void load()}>
          새로고침
        </button>
      </div>

      {error && <p className={a.empty}>{error}</p>}
      {rows === null && !error && <p className={a.empty}>불러오는 중...</p>}
      {rows?.length === 0 && <p className={a.empty}>아직 방명록이 없어요</p>}

      <ul className={s.notes}>
        {rows?.map((r) => (
          <li key={r.id}>
            <div className={s.noteHead}>
              <strong>{r.name}</strong>
              <time>{when(r.created_at)}</time>
              <button type="button" className={s.del} aria-label={`${r.name} 글 삭제`} onClick={() => void remove(r)}>
                ×
              </button>
            </div>
            <p className={s.noteBody}>{r.message}</p>
            {logs[r.id]?.ip && (
              <p className={s.trace}>
                IP {logs[r.id].ip} · {describeDevice(logs[r.id].user_agent)}
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
