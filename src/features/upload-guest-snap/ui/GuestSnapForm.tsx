import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { isGuestSnapEnabled, uploadGuestSnap, type UploadProgress } from '@/entities/guest-snap'
import { useToast } from '@/shared/ui'
import s from './GuestSnapForm.module.css'

/** 한 번에 올릴 수 있는 장수 */
const MAX_FILES = 30

const digits = (v: string) => v.replace(/\D/g, '').slice(0, 11)
/** 010-1234-5678 형태로 보여주기 */
const formatPhone = (v: string) => {
  const d = digits(v)
  if (d.length < 4) return d
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`
  return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`
}
const isValidPhone = (v: string) => /^01\d{8,9}$/.test(digits(v))

export function GuestSnapForm() {
  const toast = useToast()
  const enabled = isGuestSnapEnabled()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [agreed, setAgreed] = useState(false)
  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [result, setResult] = useState<{ uploaded: number; failed: number } | null>(null)

  // 선택한 사진 미리보기
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews])

  const pending = progress !== null
  const canSubmit = enabled && !pending && name.trim() && isValidPhone(phone) && files.length > 0 && agreed

  const pick = (list: FileList | null) => {
    if (!list) return
    const images = [...list].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    const next = [...files, ...images]
    if (next.length > MAX_FILES) toast(`한 번에 ${MAX_FILES}장까지 올릴 수 있어요`)
    setFiles(next.slice(0, MAX_FILES))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    setProgress({ done: 0, total: files.length })
    try {
      const r = await uploadGuestSnap({ name: name.trim(), phone: digits(phone), files }, setProgress)
      setResult(r)
      setFiles([])
    } catch {
      toast('사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요')
    } finally {
      setProgress(null)
    }
  }

  if (result) {
    return (
      <div className={s.done}>
        <p>
          사진 {result.uploaded}장이 전달되었어요.
          <br />
          소중한 순간을 나눠주셔서 감사합니다 ♥
        </p>
        {result.failed > 0 && <p className={s.warn}>{result.failed}장은 올리지 못했어요. 다시 시도해 주세요.</p>}
        <button type="button" className="ui-button ui-button--ghost" onClick={() => setResult(null)}>
          사진 더 올리기
        </button>
      </div>
    )
  }

  return (
    <form className={s.form} onSubmit={handleSubmit}>
      <input
        className="ui-input"
        placeholder="이름"
        value={name}
        maxLength={20}
        onChange={(e) => setName(e.target.value)}
        aria-label="이름"
        disabled={pending}
      />
      <input
        className="ui-input"
        placeholder="휴대폰 번호"
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        value={formatPhone(phone)}
        onChange={(e) => setPhone(digits(e.target.value))}
        aria-label="휴대폰 번호"
        disabled={pending}
      />

      <label className={`ui-button ui-button--ghost ${s.picker}`} aria-disabled={pending}>
        <input
          type="file"
          accept="image/*"
          multiple
          hidden
          disabled={pending}
          onChange={(e) => {
            pick(e.target.files)
            e.target.value = '' // 같은 사진을 다시 고를 수 있도록
          }}
        />
        {files.length ? `사진 추가하기 (${files.length}/${MAX_FILES})` : '사진 선택하기'}
      </label>

      {files.length > 0 && (
        <ul className={s.previews}>
          {previews.map((src, i) => (
            <li key={src}>
              <img src={src} alt={`선택한 사진 ${i + 1}`} />
              {!pending && (
                <button
                  type="button"
                  aria-label={`사진 ${i + 1} 빼기`}
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <label className={s.consent}>
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} disabled={pending} />
        <span>
          <strong>[필수] 개인정보 수집·이용 동의</strong>
          <br />
          수집 항목: 이름, 휴대폰 번호, 접속 정보(IP) / 목적: 사진 원본 확인, 감사 인사 연락, 악용 방지 / 보관: 예식 후 3개월 뒤 파기
        </span>
      </label>

      <button className="ui-button" disabled={!canSubmit}>
        {pending ? `올리는 중... ${progress.done} / ${progress.total}` : '사진 보내기'}
      </button>
      {!enabled && <p className={s.notice}>게스트스냅은 준비 중이에요</p>}
      <p className={s.notice}>올려주신 사진과 연락처는 신랑·신부만 볼 수 있어요</p>
    </form>
  )
}
