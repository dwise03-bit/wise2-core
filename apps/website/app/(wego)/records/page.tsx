import { LeadForm } from '@/components/wego/LeadForm';
import { RecordsBand, StudioSection } from '@/components/wego/Sections';
import { ACCESS_FIELDS, COMMISSION_FIELDS } from '@/lib/wego/forms';

export const metadata = { title: 'Wise Two Records', description: 'Wise Two Records, the label under WISE² Management: originals from the in-house roster, client music production, and the invite-only WISE² Studio.' };

export default function RecordsPage() {
  return (
    <>
      <section className="phead">
        <div className="wrap">
          <p className="eyebrow gold"><i />Wise Two Records</p>
          <h1>We get it <em className="gold">out the mud.</em></h1>
          <p className="lede">The label under WISE² Management. Originals from the in-house roster, music made to order for clients, and the WISE² Studio where all of it gets made.</p>
          <div className="ctas">
            <a href="#access" className="btn primary">Request Studio access <span className="arr">→</span></a>
            <a href="#commission" className="btn">Commission music</a>
          </div>
        </div>
      </section>
      <StudioSection />
      <section className="sec" id="access" aria-label="Request Studio access">
        <div className="wrap formwrap">
          <aside>
            <p className="eyebrow violet" style={{ marginBottom: 20 }}><i />Invite-only waitlist</p>
            <h2 className="h2">Request <em>access.</em></h2>
            <p className="mt24">The WISE² Studio opens to a tight roster first. Tell us who you are and what you want to make.</p>
            <p className="note">Waitlist only. No payment, no commitment. Submissions go to the in-house team.</p>
          </aside>
          <LeadForm kind="access" fields={ACCESS_FIELDS} submit="Request access" subject="WISE² Studio access request" />
        </div>
      </section>
      <RecordsBand />
      <section className="sec" id="commission" aria-label="Commission music">
        <div className="wrap formwrap">
          <aside>
            <p className="eyebrow gold" style={{ marginBottom: 20 }}><i />Client music production</p>
            <h2 className="h2">Commission <em>music.</em></h2>
            <p className="mt24">Ads, sonic logos, podcast intros, stream packages and artist work, made to fit your brand, your audience and where the music will live.</p>
            <p className="note">We reply with questions, a scope and a quote. Nothing is billed until you approve.</p>
          </aside>
          <LeadForm kind="commission" fields={COMMISSION_FIELDS} submit="Send the brief" subject="Music commission brief" />
        </div>
      </section>
    </>
  );
}
