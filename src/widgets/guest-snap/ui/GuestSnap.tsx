import { GuestSnapForm } from '@/features/upload-guest-snap'
import { Section } from '@/shared/ui'

/** 하객이 찍은 사진을 신랑·신부에게 보내는 곳 */
export function GuestSnap() {
  return (
    <Section id="guest-snap" title="Guest Snap" subtitle="두 사람의 하루를 담은 사진을 나눠주세요">
      <GuestSnapForm />
    </Section>
  )
}
