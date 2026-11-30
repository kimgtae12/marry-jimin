import { useState } from 'react'
import { wedding } from '@/entities/wedding'
import { PhotoFrame, Section } from '@/shared/ui'
import s from './Gallery.module.css'
import { Lightbox } from './Lightbox'

const PLACEHOLDER_COUNT = 9

export function Gallery() {
  const photos = wedding.gallery
  const [active, setActive] = useState<number | null>(null)

  return (
    <Section id="gallery" title="Gallery">
      <ul className={s.grid}>
        {photos.length
          ? photos.map((p, i) => (
              <li key={p.src}>
                <button type="button" onClick={() => setActive(i)} aria-label={`사진 ${i + 1} 크게 보기`}>
                  <PhotoFrame src={p.thumb} alt={`갤러리 사진 ${i + 1}`} className={s.thumb} />
                </button>
              </li>
            ))
          : Array.from({ length: PLACEHOLDER_COUNT }, (_, i) => (
              <li key={i}>
                <PhotoFrame alt="" label={`${i + 1}`} className={s.thumb} />
              </li>
            ))}
      </ul>
      {!photos.length && <p className={s.notice}>사진은 곧 업데이트 됩니다</p>}

      {active !== null && (
        <Lightbox photos={photos.map((p) => p.src)} index={active} onChange={setActive} onClose={() => setActive(null)} />
      )}
    </Section>
  )
}
