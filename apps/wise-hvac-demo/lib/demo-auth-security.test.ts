import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isLocalDemoHost,
  resolveDemoPersonaUserId,
  sanitizeDemoRedirect,
} from './demo-auth-security';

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
});