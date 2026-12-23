'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { BRAND } from '@/lib/wego/content';

export type Field =
  | { name: string; label: string; type?: 'text' | 'email' | 'url' | 'date'; required?: boolean; placeholder?: string; full?: boolean; hint?: string }
  | { name: string; label: string; type: 'textarea'; required?: boolean; placeholder?: string; full?: boolean; hint?: string }
  | { name: string; label: string; type: 'select'; options: string[]; required?: boolean; full?: boolean; hint?: string }
  | { name: string; label: string; type: 'pills'; options: string[]; multiple?: boolean; full?: boolean; hint?: string };

/**
 * Lead form. Posts to the self-hosted /api/inquiries handler (JSONL on the
 * WISE² server). Works without JavaScript (plain form POST). If the handler is
 * unreachable, the visitor gets a prefilled mailto to hello@wise2.net so no
 * lead is lost.
 */
export function LeadForm({ kind, fields, submit, subject }: { kind: string; fields: Field[]; submit: string; subject: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'fail'>('idle');
  const [ref, setRef] = useState('');
  const [mailto, setMailto] = useState('');

  // No-JS fallback: the handler redirects back with ?sent=<ref> or ?error=1.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const sent = q.get('sent');
    if (sent && sent.startsWith('W2-')) { setRef(sent); setState('ok'); }
    else if (q.get('error')) { setMailto(`mailto:${BRAND.email}?subject=${encodeURIComponent(subject)}`); setState('fail'); }
  }, [subject]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const data: Record<string, string> = {};
    fd.forEach((v, k) => { data[k] = data[k] ? `${data[k]}, ${v}` : String(v); });
    const body = Object.entries(data).filter(([k]) => k !== 'company_website' && k !== 'kind').map(([k, v]) => `${k}: ${v}`).join('\n');
    setMailto(`mailto:${BRAND.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    setState('sending');
    try {
      const r = await fetch('/api/inquiries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'failed');
      setRef(j.ref);
      setState('ok');
      form.reset();
    } catch {
      setState('fail');
    }
  }

  if (state === 'ok') {
    return (
      <div className="lead card" role="status" style={{ padding: 32 }}>
        <p className="ok">Received. Reference {ref}.</p>
        <p className="mt8" style={{ color: 'var(--muted)' }}>The in-house team reads every submission and replies from {BRAND.email}.</p>
      </div>
    );
  }

  return (
    <form className="lead" method="post" action="/api/inquiries" onSubmit={onSubmit} id="form">
      <input type="hidden" name="kind" value={kind} />
      <label className="hp" aria-hidden="true">Leave empty<input type="text" name="company_website" tabIndex={-1} autoComplete="off" /></label>
      {fields.map((f) => {
        const cls = f.full || f.type === 'textarea' || f.type === 'pills' ? 'full' : undefined;
        if (f.type === 'pills') {
          return (
            <fieldset key={f.name} className={cls}>
              <legend>{f.label}{f.hint && <i> · {f.hint}</i>}</legend>
              {f.options.map((o) => (
                <label key={o} className="pill"><input type={f.multiple ? 'checkbox' : 'radio'} name={f.name} value={o} /><span>{o}</span></label>
              ))}
            </fieldset>
          );
        }
        return (
          <label key={f.name} className={cls}>
            <span>{f.label}{'required' in f && f.required ? '' : <i> · optional</i>}</span>
            {f.type === 'textarea' ? (
              <textarea name={f.name} required={f.required} placeholder={f.placeholder} maxLength={4000} />
            ) : f.type === 'select' ? (
              <select name={f.name} required={f.required} defaultValue="">
                <option value="" disabled>Choose one</option>
                {f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input name={f.name} type={f.type || 'text'} required={f.required} placeholder={f.placeholder} maxLength={300} autoComplete={f.type === 'email' ? 'email' : f.name === 'name' ? 'name' : undefined} />
            )}
          </label>
        );
      })}
      <div className="full row">
        <button type="submit" className="btn gold" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : submit} <span className="arr">→</span></button>
        <span className="fine">Goes straight to the in-house team. Prefer email? <a className="link" href={`mailto:${BRAND.email}?subject=${encodeURIComponent(subject)}`}>{BRAND.email}</a></span>
      </div>
      {state === 'fail' && (
        <p className="full err" role="alert">
          Our form server didn’t answer. Your details are ready to send by email: <a className="link" href={mailto}>Email {BRAND.email}</a>
        </p>
      )}
    </form>
  );
}
