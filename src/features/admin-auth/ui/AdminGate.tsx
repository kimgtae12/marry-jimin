import { useState, type FormEvent, type ReactNode } from 'react'
import { useAdminSession } from '../model/useAdminSession'
import s from './AdminGate.module.css'

type Props = {
  title: string
  children: (signOut: () => void) => ReactNode
}

/** 로그인해야 children 을 보여준다 */
export function AdminGate({ title, children }: Props) {
  const { state, signIn, signOut } = useAdminSession()
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (state === 'loading') return <p className={s.center}>불러오는 중...</p>
  if (state === 'signed-in') return <>{children(() => void signOut())}</>

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!id || !pw || pending) return
    setPending(true)
    setError('')
    try {
      await signIn(id, pw)
    } catch {
      setError('아이디 또는 비밀번호가 맞지 않아요')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className={s.login} onSubmit={submit}>
      <h1>{title}</h1>
      <input
        className="ui-input"
        placeholder="아이디"
        autoComplete="username"
        autoCapitalize="none"
        value={id}
        onChange={(e) => setId(e.target.value)}
      />
      <input
        className="ui-input"
        placeholder="비밀번호"
        type="password"
        autoComplete="current-password"
        value={pw}
        onChange={(e) => setPw(e.target.value)}
      />
      {error && <p className={s.error}>{error}</p>}
      <button className="ui-button" disabled={pending || !id || !pw}>
        {pending ? '확인 중...' : '들어가기'}
      </button>
    </form>
  )
}
