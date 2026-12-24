import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isDemoAuthRouteEnabled,
  isLocalDemoHost,
  resolveDemoPersonaUserId,
  sanitizeDemoRedirect,
} from './demo-auth-security.ts';

describe('demo-auth-security', () => {
  it('allows localhost hosts only', () => {
    assert.equal(isLocalDemoHost('localhost'), true);
    assert.equal(isLocalDemoHost('127.0.0.1'), true);
    assert.equal(isLocalDemoHost('evil.com'), false);
  });

  it('sanitizes redirect paths', () => {
    assert.equal(sanitizeDemoRedirect('/office/jobs/abc'), '/office/jobs/abc');
    assert.equal(sanitizeDemoRedirect('/field-tech'), '/field-tech');
    assert.equal(sanitizeDemoRedirect('https://evil.com/office'), '/office');
    assert.equal(sanitizeDemoRedirect('/api/evil'), '/office');
  });

  it('resolves demo personas', () => {
    assert.equal(resolveDemoPersonaUserId('tech'), 'hvac-suite-demo-tech');
    assert.equal(resolveDemoPersonaUserId('bogus'), null);
  });

  it('refuses production unconditionally', () => {
    const env = process.env as Record<string, string | undefined>;
    const prevNode = env.NODE_ENV;
    const prevDemo = env.WISE_HVAC_DEMO_MODE;
    env.NODE_ENV = 'production';
    env.WISE_HVAC_DEMO_MODE = 'true';
    try {
      assert.equal(isDemoAuthRouteEnabled(), false);
    } finally {
      if (prevNode === undefined) delete env.NODE_ENV;
      else env.NODE_ENV = prevNode;
      if (prevDemo === undefined) delete env.WISE_HVAC_DEMO_MODE;
      else env.WISE_HVAC_DEMO_MODE = prevDemo;
    }
  });
});