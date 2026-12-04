import { useState, type FormEvent } from 'react'
import { createGuestbook, type GuestbookEntry } from '@/entities/guestbook'
import { useToast } from '@/shared/ui'
import s from './GuestbookForm.module.css'

const MAX = 200

/** DB 금지어 트리거(reject_banned_words)가 거부한 경우 */
const isBannedWord = (err: unknown) => {
  const e = err as { code?: string; message?: string } | null
  return e?.code === 'P0001' || /banned_word/.test(e?.message ?? '')
}

export function GuestbookForm({ onCreated }: { onCreated: (entry: GuestbookEntry) => void }) {
  const toast = useToast()
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !message.trim() || pending) return
    setPending(true)
    try {
      const entry = await createGuestbook({ name: name.trim(), message: message.trim() })
      onCreated(entry)
      setMessage('')
      toast('축하 메시지가 등록되었어요')
    } catch (err) {
      toast(isBannedWord(err) ? '사용할 수 없는 단어가 포함되어 있어요. 내용을 수정해 주세요' : '등록에 실패했어요. 잠시 후 다시 시도해 주세요')
    } finally {
      setPending(false)
    }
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
      />
      <div className={s.messageRow}>
        <textarea
          className="ui-input"
          placeholder="두 사람에게 축하의 말을 남겨주세요"
          value={message}
          maxLength={MAX}
          rows={2}
          onChange={(e) => setMessage(e.target.value)}
          aria-label="메시지"
        />
        <button className="ui-button" disabled={pending || !name.trim() || !message.trim()}>
          {pending ? '...' : '남기기'}
        </button>
      </div>
      <p className={s.notice}>남기신 글은 모두에게 보이며, 악용 방지를 위해 접속 정보(IP)가 기록돼요</p>
    </form>
  )
}
