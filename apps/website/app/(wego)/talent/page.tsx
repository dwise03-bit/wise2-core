import Link from 'next/link';
import { Roster } from '@/components/wego/Sections';

export const metadata = { title: 'Roster', description: 'The WISE² in-house roster: Wise Two Records signed talent and artists in development through The Hive.' };

export default function TalentPage() {
  return (
    <>
      <section className="phead">
        <div className="wrap">
          <p className="eyebrow"><i />Roster</p>
          <h1>In-house <em>talent.</em></h1>
          <p className="lede">Artists, producers and hosts managed by WISE² and released on Wise Two Records. The roster is opening now. Book roster talent or apply to join.</p>
          <div className="ctas"><Link href="/bookings" className="btn primary">Book talent <span className="arr">→</span></Link><Link href="/join" className="btn">Apply to the roster</Link></div>
        </div>
      </section>
      <Roster />
    </>
  );
}
