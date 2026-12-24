import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runDemoAuthGet } from './demo-auth-get.ts';

describe('demo-auth route handler (runDemoAuthGet)', () => {
  it('returns 404 with no cookies in production', () => {
    const env = process.env as Record<string, string | undefined>;
    const prevNode = env.NODE_ENV;
    const prevDemo = env.WISE_HVAC_DEMO_MODE;
    const prevJwt = env.JWT_SECRET;
    env.NODE_ENV = 'production';
    env.WISE_HVAC_DEMO_MODE = 'true';
    env.JWT_SECRET = 'test-secret';

    try {
      const result = runDemoAuthGet(
        new Request('http://localhost:3024/wise-hvac-demo/api/dev/demo-auth?persona=owner'),
      );
      assert.equal(result.kind, 'json');
      if (result.kind === 'json') {
        assert.equal(result.status, 404);
        assert.equal(result.body.error, 'Not available');
      }
    } finally {
      if (prevNode === undefined) delete env.NODE_ENV;
      else env.NODE_ENV = prevNode;
      if (prevDemo === undefined) delete env.WISE_HVAC_DEMO_MODE;
      else env.WISE_HVAC_DEMO_MODE = prevDemo;
      if (prevJwt === undefined) delete env.JWT_SECRET;
      else env.JWT_SECRET = prevJwt;
    }
  });
});