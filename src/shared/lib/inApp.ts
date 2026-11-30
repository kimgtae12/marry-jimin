const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent)

/** 카카오톡 인앱 브라우저 — 파일 다운로드(blob)가 막혀 있다 */
export const isKakaoInApp = () => /KAKAOTALK/i.test(ua())
/** 그 밖의 인앱 브라우저 (인스타그램, 네이버, 라인, 페이스북 등) */
export const isInAppBrowser = () => isKakaoInApp() || /Instagram|NAVER|Line\/|FBAN|FBAV|DaumApps/i.test(ua())

/**
 * 현재 페이지를 기본 브라우저(Safari/Chrome)로 다시 연다.
 * - 카카오톡: 공식 스킴 kakaotalk://web/openExternal
 * - 안드로이드 기타 인앱: Chrome intent
 * @returns 시도했으면 true (iOS 기타 인앱은 방법이 없어 false)
 */
export function openInExternalBrowser(url = location.href): boolean {
  if (isKakaoInApp()) {
    location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`
    return true
  }
  if (/Android/i.test(ua())) {
    const u = new URL(url)
    location.href = `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;end`
    return true
  }
  return false
}

/** 공유 시트로 사진 파일을 보낼 수 있는지 (→ '사진 앱에 저장') */
export function canShareFiles(): boolean {
  try {
    return !!navigator.canShare?.({ files: [new File([new Blob()], 'x.jpg', { type: 'image/jpeg' })] })
  } catch {
    return false
  }
}

/** iPhone/iPad — 공유 시트에 '이미지 저장'이 있는 건 iOS 뿐 (안드로이드 공유 시트엔 없음) */
export const isIOS = () =>
  /iPhone|iPad|iPod/i.test(ua()) || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1 && /Macintosh/.test(ua()))
