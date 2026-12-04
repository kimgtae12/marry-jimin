import { useCallback, useEffect, useMemo, useState } from 'react'
import { AdminGate } from '@/features/admin-auth'
import { canShareFiles, formatPhone, isIOS, saveBlob } from '@/shared/lib'
import { Lightbox } from '@/shared/ui'
import { describeDevice, fetchSubmissionLogs, type SubmissionLog } from '@/entities/submission-log'
import { buildZip, deleteSnap, downloadOne, fetchFiles, fetchSnaps, fileNameOf, signUrls, type SnapRow } from '../api/snapsApi'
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
  // '사진 앱에 저장' — 내려받은 사진 묶음 (공유 시트는 한 번에 너무 많으면 실패해서 나눔)
  const [saveSet, setSaveSet] = useState<{ files: File[]; label: string; done: boolean }[] | null>(null)
  // iPhone: 공유 시트 → '이미지 N개 저장' / 그 외(안드로이드·PC): 한 장씩 바로 다운로드
  const viaShare = useMemo(() => isIOS() && canShareFiles(), [])
  // 올린 사람의 접속 기록 (IP·기기) — 신고가 필요할 때 확인용
  const [logs, setLogs] = useState<Record<string, SubmissionLog>>({})

  const load = useCallback(async () => {
    try {
      const list = await fetchSnaps()
      setError('')
      setRows(list)
      const [signed, logMap] = await Promise.all([
        signUrls(list.flatMap((r) => r.paths)),
        fetchSubmissionLogs('guest_snap', list.map((r) => r.id)),
      ])
      setUrls(signed)
      setLogs(logMap)
    } catch {
      setError('불러오지 못했어요. 새로고침 해주세요')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const filesOf = (targets: SnapRow[]) =>
    targets.flatMap((r) =>
      r.paths.map((p, i) => ({
        path: p,
        // 전체 받기는 사람별 폴더로 나눔
        name: targets.length > 1 ? `${r.name}_${r.phone.slice(-4)}/${fileNameOf(r, p, i)}` : fileNameOf(r, p, i),
      })),
    )

  const zip = async (targets: SnapRow[], filename: string) => {
    const files = filesOf(targets)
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

  /** 사진을 받아 둔 뒤, 버튼을 누르면 공유 시트('이미지 N개 저장')를 연다 */
  const prepareSave = async (targets: SnapRow[]) => {
    const files = filesOf(targets)
    if (!files.length) return
    try {
      setBusy(`사진 준비 중... 0 / ${files.length}`)
      const fetched = await fetchFiles(files, (d, t) => setBusy(`사진 준비 중... ${d} / ${t}`))
      const CHUNK = 20
      const chunks = []
      for (let i = 0; i < fetched.length; i += CHUNK) {
        const part = fetched.slice(i, i + CHUNK)
        chunks.push({
          files: part,
          label: fetched.length > CHUNK ? `${i + 1}~${i + part.length}번째 ${part.length}장 저장` : `${part.length}장 저장하기`,
          done: false,
        })
      }
      setSaveSet(chunks)
    } catch {
      alert('사진을 불러오지 못했어요')
    } finally {
      setBusy('')
    }
  }

  const shareChunk = async (i: number) => {
    if (!saveSet) return
    const { files } = saveSet[i]
    try {
      if (viaShare) {
        await navigator.share({ files })
      } else {
        // 다운로드 폴더에 한 장씩 (브라우저가 '여러 파일 다운로드 허용'을 물으면 허용)
        for (const f of files) {
          saveBlob(f, f.name)
          await new Promise((r) => setTimeout(r, 350))
        }
      }
      setSaveSet((prev) => prev?.map((c, j) => (j === i ? { ...c, done: true } : c)) ?? null)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') alert('저장하지 못했어요')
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
        <button type="button" className="ui-button ui-button--small" disabled={!!busy || !total} onClick={() => prepareSave(rows ?? [])}>
          전체 사진 저장
        </button>
        <button
          type="button"
          className="ui-button ui-button--small ui-button--ghost"
          disabled={!!busy || !total}
          onClick={() => zip(rows ?? [], 'guest-snap-전체.zip')}
        >
          전체 ZIP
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
            {logs[r.id]?.ip && (
              <p className={s.trace}>
                IP {logs[r.id].ip} · {describeDevice(logs[r.id].user_agent)}
              </p>
            )}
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
              <button type="button" className="ui-button ui-button--small" disabled={!!busy} onClick={() => prepareSave([r])}>
                {r.paths.length}장 사진 저장
              </button>
              <button
                type="button"
                className="ui-button ui-button--ghost ui-button--small"
                disabled={!!busy}
                onClick={() => zip([r], `${r.name}_${r.phone.slice(-4)}.zip`)}
              >
                ZIP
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

      {saveSet && (
        <div className={s.sheetBackdrop} onClick={() => setSaveSet(null)}>
          <div className={s.sheet} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            {viaShare ? (
              <p>
                사진이 준비됐어요.
                <br />
                버튼을 누르고 <b>'이미지 N개 저장'</b>을 고르면 사진 앱에 저장돼요.
              </p>
            ) : (
              <p>
                사진이 준비됐어요.
                <br />
                버튼을 누르면 <b>다운로드 폴더</b>에 한 장씩 저장돼요. (갤러리에서도 보여요)
                <br />
                '여러 파일 다운로드'를 물어보면 <b>허용</b>을 눌러주세요.
              </p>
            )}
            {saveSet.map((c, i) => (
              <button
                key={i}
                type="button"
                className={`ui-button ${c.done ? 'ui-button--ghost' : ''}`}
                onClick={() => void shareChunk(i)}
              >
                {c.done ? `✓ ${c.label.replace(' 저장하기', '').replace(' 저장', '')} 저장함` : c.label}
              </button>
            ))}
            <button type="button" className="ui-button ui-button--ghost" onClick={() => setSaveSet(null)}>
              닫기
            </button>
          </div>
        </div>
      )}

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
