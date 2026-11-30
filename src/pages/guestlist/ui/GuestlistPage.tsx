import { useCallback, useEffect, useMemo, useState } from 'react'
import type { RsvpMeal, RsvpSide } from '@/entities/rsvp'
import { AdminGate } from '@/features/admin-auth'
import { saveBlob } from '@/shared/lib'
import { InAppNotice } from '@/shared/ui'
import a from '@/shared/ui/AdminLayout/AdminLayout.module.css'
import { deleteRsvp, fetchRsvps, type RsvpRow } from '../api/rsvpListApi'
import s from './GuestlistPage.module.css'

const SIDE: Record<RsvpSide, string> = { groom: '신랑측', bride: '신부측' }
const MEAL: Record<RsvpMeal, string> = { yes: '식사', no: '안 함', undecided: '미정' }
type Filter = 'all' | RsvpSide

const when = (iso: string) => new Date(iso).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })

/** /guestlist/ — 참석여부 회신 확인 (관리자 전용) */
export function GuestlistPage() {
  return (
    <main className={a.page}>
      <AdminGate title="Guest list">{(signOut) => <RsvpBoard onSignOut={signOut} />}</AdminGate>
    </main>
  )
}

function RsvpBoard({ onSignOut }: { onSignOut: () => void }) {
  const [rows, setRows] = useState<RsvpRow[] | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const load = useCallback(async () => {
    try {
      const list = await fetchRsvps()
      setError('')
      setRows(list)
    } catch {
      setError('불러오지 못했어요. 새로고침 해주세요')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const shown = useMemo(() => (rows ?? []).filter((r) => filter === 'all' || r.side === filter), [rows, filter])

  // 측별 합계 (참석 인원은 동반 포함 headcount 합)
  const stats = useMemo(() => {
    const of = (side: Filter) => {
      const list = (rows ?? []).filter((r) => side === 'all' || r.side === side)
      const yes = list.filter((r) => r.attending)
      return {
        replies: list.length,
        people: yes.reduce((n, r) => n + r.headcount, 0),
        meals: yes.filter((r) => r.meal === 'yes').reduce((n, r) => n + r.headcount, 0),
        absent: list.length - yes.length,
      }
    }
    return { all: of('all'), groom: of('groom'), bride: of('bride') }
  }, [rows])

  const exportCsv = () => {
    const head = ['측', '이름', '참석', '인원', '식사', '회신 시각']
    const body = shown.map((r) => [
      SIDE[r.side],
      r.name,
      r.attending ? '참석' : '불참',
      r.attending ? r.headcount : 0,
      r.attending ? MEAL[r.meal] : '-',
      when(r.created_at),
    ])
    const csv = [head, ...body].map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n')
    // 엑셀에서 한글이 깨지지 않도록 BOM
    saveBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), `참석여부_${filter === 'all' ? '전체' : SIDE[filter]}.csv`)
  }

  const remove = async (r: RsvpRow) => {
    if (!confirm(`${r.name} 님의 회신을 삭제할까요?`)) return
    try {
      await deleteRsvp(r.id)
      setRows((prev) => prev?.filter((x) => x.id !== r.id) ?? null)
    } catch {
      alert('삭제에 실패했어요')
    }
  }

  return (
    <>
      <header className={a.header}>
        <h1>Guest list</h1>
        <button type="button" className="ui-button ui-button--ghost ui-button--small" onClick={onSignOut}>
          로그아웃
        </button>
      </header>

      <InAppNotice what="엑셀(CSV) 파일" />

      <div className={s.stats}>
        {(['all', 'groom', 'bride'] as const).map((k) => (
          <div key={k}>
            <span>{k === 'all' ? '전체' : SIDE[k]}</span>
            <strong>{stats[k].people}명</strong>
            <small>
              회신 {stats[k].replies} · 식사 {stats[k].meals} · 불참 {stats[k].absent}
            </small>
          </div>
        ))}
      </div>

      <div className={a.toolbar}>
        <div className={s.tabs} role="tablist">
          {(['all', 'groom', 'bride'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>
              {k === 'all' ? '전체' : SIDE[k]}
            </button>
          ))}
        </div>
        <span style={{ flex: 1 }} />
        <button type="button" className="ui-button ui-button--small" disabled={!shown.length} onClick={exportCsv}>
          엑셀(CSV) 받기
        </button>
        <button type="button" className="ui-button ui-button--ghost ui-button--small" onClick={() => void load()}>
          새로고침
        </button>
      </div>

      {error && <p className={a.empty}>{error}</p>}
      {rows === null && !error && <p className={a.empty}>불러오는 중...</p>}
      {rows !== null && !shown.length && <p className={a.empty}>아직 회신이 없어요</p>}

      {shown.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>측</th>
                <th>이름</th>
                <th>참석</th>
                <th>인원</th>
                <th>식사</th>
                <th>회신</th>
                <th aria-label="삭제" />
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} data-absent={!r.attending || undefined}>
                  <td>{SIDE[r.side]}</td>
                  <td className={s.name}>{r.name}</td>
                  <td>{r.attending ? '참석' : '불참'}</td>
                  <td>{r.attending ? r.headcount : '-'}</td>
                  <td>{r.attending ? MEAL[r.meal] : '-'}</td>
                  <td className={s.time}>{when(r.created_at)}</td>
                  <td>
                    <button type="button" className={s.del} aria-label={`${r.name} 삭제`} onClick={() => void remove(r)}>
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
