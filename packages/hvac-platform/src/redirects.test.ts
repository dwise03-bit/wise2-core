import { describe, expect, it } from 'vitest';
import { hvacPlatformNextRedirects } from './redirects';
import { HVAC_FIELD_TECH_CANONICAL, HVAC_WISESPEC_CANONICAL } from './routes';

describe('hvacPlatformNextRedirects', () => {
  const rules = hvacPlatformNextRedirects();
  const bySource = (source: string) => rules.find((r) => r.source === source);

  it('canonicalizes legacy WiseSpec entry points to /hvac/', () => {
    expect(bySource('/hvac/wisespec')?.destination).toBe(HVAC_WISESPEC_CANONICAL);
    expect(bySource('/wisespec')?.destination).toBe(HVAC_WISESPEC_CANONICAL);
    expect(bySource('/hvac/wisespec')?.permanent).toBe(true);
  });

  it('preserves asset paths under /hvac when redirecting /wisespec/*', () => {
    expect(bySource('/wisespec/:path*')?.destination).toBe('/hvac/:path*');
    expect(bySource('/hvac/wisespec/:path*')?.destination).toBe('/hvac/:path*');
  });

  it('canonicalizes Field Tech demo path', () => {
    expect(bySource('/wise-hvac-demo/field-tech')?.destination).toBe(HVAC_FIELD_TECH_CANONICAL);
  });
});