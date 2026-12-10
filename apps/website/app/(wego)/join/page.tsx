import { LeadForm } from '@/components/wego/LeadForm';
import { SecHead, Steps } from '@/components/wego/Sections';
import { APPLY_FIELDS } from '@/lib/wego/forms';

export const metadata = { title: 'The Hive · Apply to the roster', description: 'Apply to join the WISE² in-house roster and get signed to Wise Two Records. Apply, try out in a Studio session, get signed.' };

export default function JoinPage() {
  return (
    <>
      <section className="phead">
        <div className="wrap">
          <p className="eyebrow gold"><i />The Hive · Talent</p>
          <h1>Get signed to <em className="gold">Wise Two Records.</em></h1>
          <p className="lede">The Hive is how talent comes into WISE². Artists, producers, writers, vocalists and hosts apply, try out in a Studio session with the in-house team, and the ones who make the cut join the roster.</p>
          <div className="ctas"><a href="#apply" className="btn gold">Apply to the roster <span className="arr">→</span></a></div>
        </div>
      </section>
      <section className="sec" aria-label="How it works">
        <div className="wrap">
          <SecHead eyebrow="How it works for artists" title={<>Apply. Try out. <em>Get signed.</em></>} lede="Client work and originals both run through the same in-house studio, release channels and credits." />
          <Steps />
        </div>
      </section>
      <section className="sec" id="apply" aria-label="Application">
        <div className="wrap formwrap">
          <aside>
            <p className="eyebrow gold" style={{ marginBottom: 20 }}><i />Application</p>
            <h2 className="h2">We get it <em>out the mud.</em></h2>
            <p className="mt24">No connections needed. No fee to apply. Show us the work and the hunger.</p>
            <p className="note">Signing terms, including revenue share, are set per artist at signing. Revenue share: TBD.</p>
          </aside>
          <LeadForm kind="apply" fields={APPLY_FIELDS} submit="Send application" subject="Roster application · Wise Two Records" />
        </div>
      </section>
    </>
  );
}
