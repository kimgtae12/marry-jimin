import { isInAppBrowser, isKakaoInApp, openInExternalBrowser } from '@/shared/lib'
import s from './InAppNotice.module.css'

/** 인앱 브라우저(카톡 등)에선 파일 다운로드가 막혀 있어 외부 브라우저로 열도록 안내 */
export function InAppNotice({ what }: { what: string }) {
  if (!isInAppBrowser()) return null
  return (
    <div className={s.banner}>
      <p>
        {isKakaoInApp() ? '카카오톡' : '앱 안'} 브라우저에서는 {what}을(를) 받을 수 없어요.
        <br />
        Safari·Chrome 에서 열면 받을 수 있어요. (다시 로그인 필요)
      </p>
      <button
        type="button"
        className="ui-button ui-button--small"
        onClick={() => {
          if (!openInExternalBrowser()) alert('⋯ 메뉴에서 "다른 브라우저로 열기"를 눌러주세요')
        }}
      >
        외부 브라우저로 열기
      </button>
    </div>
  )
}
