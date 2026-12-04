import { useEffect, useState } from 'react'
import { fetchGuestbookPage, GuestbookBubble, type GuestbookEntry } from '@/entities/guestbook'
import { GuestbookForm } from '@/features/write-guestbook'
import { Section } from '@/shared/ui'
import s from './Guestbook.module.css'

/** 처음 보여줄 개수이자 '더보기' 한 번에 늘어나는 개수 */
const PAGE_SIZE = 5

export function Guestbook() {
  const [entries, setEntries] = useState<GuestbookEntry[]>([])
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    let alive = true
    fetchGuestbookPage(PAGE_SIZE)
      .then((page) => {
        if (!alive) return
        setEntries(page.entries)
        setTotal(page.total)
        setStatus('ready')
      })
      .catch(() => alive && setStatus('error'))
    return () => {
      alive = false
    }
  }, [])

  const loadMore = async () => {
    const last = entries[entries.length - 1]
    if (!last) return
    setLoadingMore(true)
    try {
      const page = await fetchGuestbookPage(PAGE_SIZE, last.created_at)
      setEntries((prev) => [...prev, ...page.entries])
      setTotal(page.total)
    } catch {
      /* 실패하면 버튼이 그대로 남아 다시 누를 수 있음 */
    } finally {
      setLoadingMore(false)
    }
  }

  const remaining = Math.max(0, total - entries.length)

  return (
    <Section id="guestbook" title="Guest book" subtitle="두 사람에게 따뜻한 마음을 남겨주세요">
      <GuestbookForm
        onCreated={(entry) => {
          setEntries((prev) => [entry, ...prev])
          setTotal((n) => n + 1)
        }}
      />

      <ul className={s.list}>
        {status === 'loading' && <li className={s.empty}>불러오는 중...</li>}
        {status === 'error' && <li className={s.empty}>방명록을 불러오지 못했어요</li>}
        {status === 'ready' && entries.length === 0 && <li className={s.empty}>첫 번째 축하 메시지를 남겨주세요 ♥</li>}
        {entries.map((entry, i) => (
          <GuestbookBubble key={entry.id} entry={entry} align={i % 2 ? 'right' : 'left'} />
        ))}
      </ul>

      {remaining > 0 && (
        <button type="button" className={`ui-button ui-button--ghost ${s.more}`} onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? '불러오는 중...' : `더보기 (${remaining}개 더 있어요)`}
        </button>
      )}
    </Section>
  )
}
