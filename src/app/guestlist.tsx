import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// 공통 스타일을 먼저 — 관리자 레이아웃이 html/body 설정을 덮어쓸 수 있도록
import './styles/global.css'
import { GuestlistPage } from '@/pages/guestlist'
import { AppProviders } from './providers/AppProviders'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <GuestlistPage />
    </AppProviders>
  </StrictMode>,
)
