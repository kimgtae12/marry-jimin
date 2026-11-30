import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import s from './Lightbox.module.css'

type Props = {
  photos: string[]
  index: number
  onChange: (i: number) => void
  onClose: () => void
  /** 있으면 ↓ 버튼 표시 (관리자 페이지 원본 받기 등) */
  onDownload?: (i: number) => void
  /** 사진 아래 문구 (예: 올린 사람) */
  caption?: string
}

/** 좌우로 이만큼(px) 밀면 다음/이전 사진 */
const SWIPE = 50

/**
 * 사진 크게 보기.
 * 편지 카드에 transform 이 걸려 있어 그 안의 position: fixed 는 화면이 아니라
 * 카드 기준이 되므로, body 로 portal 해서 화면 전체를 덮는다.
 */
export function Lightbox({ photos, index, onChange, onClose, onDownload, caption }: Props) {
  const n = photos.length
  const go = (d: number) => onChange((index + d + n) % n)
  const touch = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onChange((index + 1) % n)
      if (e.key === 'ArrowLeft') onChange((index - 1 + n) % n)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, n, onChange, onClose])

  // 다음 사진 미리 불러오기
  useEffect(() => {
    ;[1, -1].forEach((d) => {
      const img = new Image()
      img.src = photos[(index + d + n) % n]
    })
  }, [index, n, photos])

  return createPortal(
    <div
      className={s.lightbox}
      role="dialog"
      aria-modal="true"
      aria-label="사진 크게 보기"
      onClick={onClose}
      onTouchStart={(e) => {
        const t = e.touches[0]
        touch.current = { x: t.clientX, y: t.clientY }
      }}
      onTouchEnd={(e) => {
        const start = touch.current
        touch.current = null
        if (!start) return
        const t = e.changedTouches[0]
        const dx = t.clientX - start.x
        if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(t.clientY - start.y)) {
          e.preventDefault() // 스와이프 뒤 click(닫기) 방지
          go(dx < 0 ? 1 : -1)
        }
      }}
    >
      <img
        key={photos[index]}
        className={s.photo}
        src={photos[index]}
        alt={`사진 ${index + 1}`}
        onClick={(e) => e.stopPropagation()}
      />

      <button type="button" className={s.close} onClick={onClose} aria-label="닫기">
        ×
      </button>
      {n > 1 && (
        <>
          <button
            type="button"
            className={`${s.nav} ${s.prev}`}
            onClick={(e) => (e.stopPropagation(), go(-1))}
            aria-label="이전 사진"
          >
            ‹
          </button>
          <button
            type="button"
            className={`${s.nav} ${s.next}`}
            onClick={(e) => (e.stopPropagation(), go(1))}
            aria-label="다음 사진"
          >
            ›
          </button>
        </>
      )}
      {onDownload && (
        <button
          type="button"
          className={s.download}
          onClick={(e) => (e.stopPropagation(), onDownload(index))}
          aria-label="이 사진 받기"
        >
          ↓
        </button>
      )}
      <p className={s.counter}>
        {caption && <span className={s.caption}>{caption}</span>}
        {index + 1} / {n}
      </p>
    </div>,
    document.body,
  )
}
