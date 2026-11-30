/**
 * 화면에서는 아이디/비밀번호로 로그인하지만, 실제 확인은 Supabase Auth 가 서버에서 한다.
 * (비밀번호를 코드에 넣으면 누구나 볼 수 있으므로)
 *
 * - 아이디 X  → 이메일 `X.marry-jimin@example.com`
 * - 비밀번호 P → `P#mj`  (Supabase 최소 길이 6자 때문에 짧은 비밀번호도 쓰도록 덧붙임)
 *
 * 새 관리자: Supabase → Authentication → Users → Add user 에 위 규칙으로 변환한 값을 넣고
 * (Auto Confirm 체크), admins 표에 등록 — supabase/migrations/20261130010000_admin.sql 맨 아래 참고
 */
export const toAdminEmail = (id: string) => `${id.trim().toLowerCase()}.marry-jimin@example.com`
export const toAdminPassword = (pw: string) => `${pw}#mj`
