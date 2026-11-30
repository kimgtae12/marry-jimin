import { useCallback, useEffect, useState } from 'react'
import { AdminGate } from '@/features/admin-auth'
import { formatPhone, saveBlob } from '@/shared/lib'
import { Lightbox } from '@/shared/ui'
import { buildZip, deleteSnap, downloadOne, fetchSnaps, fileNameOf, signUrls, type SnapRow } from '../api/snapsApi'
import a from '@/shared/ui/AdminLayout/AdminLayout.module.css'
import s from './DarkroomPage.module.css'

/** /darkroom/ — 하객이 올린 게스트스냅 확인·다운로드 (관리자 전용) */
export function DarkroomPage() {
  return (
    <main className={a.page}>
      <AdminGate title="Darkroom">{(signOut) => <SnapBoard onSignOut={signOut} />}</AdminGate>
    </main>
  )
}

function SnapBoard({ onSignOut }: { onSignOut: () => void }) {
  const [rows, setRows] = useState<SnapRow[] | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('') // 진행 중인 작업 문구
  // 크게 보기: 어느 사람의 몇 번째 사진인지
  const [view, setView] = useState<{ row: SnapRow; index: number } | null>(null)

  const load = useCallback(async () => {
    try {
      const list = await fetchSnaps()
      setError('')
      setRows(list)
      setUrls(await signUrls(list.flatMap((r) => r.paths)))
    } catch {
      setError('불러오지 못했어요. 새로고침 해주세요')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const zip = async (targets: SnapRow[], filename: string) => {
    const files = targets.flatMap((r) =>
      r.paths.map((p, i) => ({
        path: p,
        // 전체 받기는 사람별 폴더로 나눔
        name: targets.length > 1 ? `${r.name}_${r.phone.slice(-4)}/${fileNameOf(r, p, i)}` : fileNameOf(r, p, i),
      })),
    )
    if (!files.length) return
    try {
      setBusy(`압축 중... 0 / ${files.length}`)
      const blob = await buildZip(files, (d, t) => setBusy(`압축 중... ${d} / ${t}`))
      saveBlob(blob, filename)
    } catch {
      alert('다운로드에 실패했어요')
    } finally {
      setBusy('')
    }
  }

  const remove = async (row: SnapRow) => {
    if (!confirm(`${row.name} 님이 올린 사진 ${row.paths.length}장을 모두 삭제할까요?\n되돌릴 수 없어요.`)) return
    try {
      setBusy('삭제 중...')
      await deleteSnap(row)
      setRows((prev) => prev?.filter((r) => r.id !== row.id) ?? null)
    } catch {
      alert('삭제에 실패했어요')
    } finally {
      setBusy('')
    }
  }

  const total = rows?.reduce((n, r) => n + r.paths.length, 0) ?? 0

  return (
    <>
      <header className={a.header}>
        <h1>Darkroom</h1>
        <button type="button" className="ui-button ui-button--ghost ui-button--small" onClick={onSignOut}>
          로그아웃
        </button>
      </header>

      <div className={a.toolbar}>
        <p className={a.summary}>
          <b>{rows?.length ?? 0}</b>명 · 사진 <b>{total}</b>장
        </p>
        <span style={{ flex: 1 }} />
        <button type="button" className="ui-button ui-button--small" disabled={!!busy || !total} onClick={() => zip(rows ?? [], 'guest-snap-전체.zip')}>
          전체 ZIP 받기
        </button>
        <button type="button" className="ui-button ui-button--ghost ui-button--small" disabled={!!busy} onClick={() => void load()}>
          새로고침
        </button>
      </div>
      {busy && <p className={s.busy}>{busy}</p>}
      {error && <p className={a.empty}>{error}</p>}
      {rows === null && !error && <p className={a.empty}>불러오는 중...</p>}
      {rows?.length === 0 && <p className={a.empty}>아직 올라온 사진이 없어요</p>}

      <ul className={s.list}>
        {rows?.map((r) => (
          <li key={r.id} className={s.card}>
            <div className={s.who}>
              <div>
                <strong>{r.name}</strong>
                <a href={`tel:${r.phone}`}>{formatPhone(r.phone)}</a>
              </div>
              <time>{new Date(r.created_at).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })}</time>
            </div>
            <ul className={s.photos}>
              {r.paths.map((p, i) => (
                <li key={p}>
                  {urls[p] ? (
                    <button type="button" className={s.open} onClick={() => setView({ row: r, index: i })} aria-label={`${r.name} 사진 ${i + 1} 크게 보기`}>
                      <img src={urls[p]} alt="" loading="lazy" />
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    className={s.dl}
                    aria-label={`사진 ${i + 1} 받기`}
                    onClick={() => downloadOne(p, fileNameOf(r, p, i)).catch(() => alert('다운로드에 실패했어요'))}
                  >
                    ↓
                  </button>
                </li>
              ))}
            </ul>
            <div className={s.actions}>
              <button
                type="button"
                className="ui-button ui-button--ghost ui-button--small"
                disabled={!!busy}
                onClick={() => zip([r], `${r.name}_${r.phone.slice(-4)}.zip`)}
              >
                {r.paths.length}장 ZIP 받기
              </button>
              <button
                type="button"
                className={`ui-button ui-button--ghost ui-button--small ${a.danger}`}
                disabled={!!busy}
                onClick={() => void remove(r)}
              >
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>

      {view && (
        <Lightbox
          photos={view.row.paths.map((p) => urls[p] ?? '')}
          index={view.index}
          caption={view.row.name}
          onChange={(index) => setView({ row: view.row, index })}
          onClose={() => setView(null)}
          onDownload={(i) =>
            downloadOne(view.row.paths[i], fileNameOf(view.row, view.row.paths[i], i)).catch(() => alert('다운로드에 실패했어요'))
          }
        />
      )}
    </>
  )
}
