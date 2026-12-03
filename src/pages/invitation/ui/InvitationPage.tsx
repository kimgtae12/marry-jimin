import { wedding } from '@/entities/wedding'
import { BgmToggle } from '@/features/toggle-bgm'
import { AccountAccordion } from '@/widgets/account'
import { Gallery } from '@/widgets/gallery'
import { Greeting } from '@/widgets/greeting'
import { GuestSnap } from '@/widgets/guest-snap'
import { Guestbook } from '@/widgets/guestbook'
import { Hero } from '@/widgets/hero'
import { LetterEnvelope } from '@/widgets/letter-envelope'
import { Location } from '@/widgets/location'
import { Rsvp } from '@/widgets/rsvp'
import { WeddingCalendar } from '@/widgets/wedding-calendar'

export function InvitationPage() {
  return (
    <LetterEnvelope
      caption={wedding.intro.quote.join('\n')}
      captionSource={wedding.intro.quoteSource}
      overlay={<BgmToggle />}
    >
      <Hero />
      <Greeting />
      <WeddingCalendar />
      <Gallery id="studio" title="Studio" subtitle="웨딩 촬영 날의 우리" photos={wedding.studio} />
      <Gallery id="gallery" title="Snapshot" subtitle="평범한 날의 우리" photos={wedding.gallery} />
      <Location />
      <Guestbook />
      <GuestSnap />
      <AccountAccordion />
      <Rsvp />
    </LetterEnvelope>
  )
}
