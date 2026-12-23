import { LeadForm } from '@/components/wego/LeadForm';
import { BOOKING_FIELDS } from '@/lib/wego/forms';

export const metadata = { title: 'Bookings', description: 'Book WISE² roster talent, studio sessions, live broadcasts, podcast recordings and media production.' };

export default function BookingsPage() {
  return (
    <>
      <section className="phead">
        <div className="wrap">
          <p className="eyebrow"><i />Bookings</p>
          <h1>Book the <em>room.</em></h1>
          <p className="lede">Roster talent, studio sessions, live broadcasts, podcast recordings and media production. One inquiry, one point of contact.</p>
        </div>
      </section>
      <section className="sec" aria-label="Booking inquiry">
        <div className="wrap formwrap">
          <aside>
            <p className="eyebrow" style={{ marginBottom: 20 }}><i />Booking inquiry</p>
            <h2 className="h2">We go <em>live.</em></h2>
            <p className="mt24">Tell us what you need and when. We confirm availability and send a quote.</p>
            <p className="note">Inquiries are not confirmed bookings until we reply. Prefer email? hello@wise2.net</p>
          </aside>
          <LeadForm kind="booking" fields={BOOKING_FIELDS} submit="Send booking inquiry" subject="Booking inquiry" />
        </div>
      </section>
    </>
  );
}
