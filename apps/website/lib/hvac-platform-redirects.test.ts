import { hvacPlatformNextRedirects } from '@wise2/hvac-platform';

describe('hvac platform redirects', () => {
  it('exports legacy canonicalization rules for Next.js', () => {
    const sources = hvacPlatformNextRedirects().map((r) => r.source);
    expect(sources).toContain('/wisespec');
    expect(sources).toContain('/hvac/wisespec');
    expect(sources).toContain('/wise-hvac-demo/field-tech');
  });
});