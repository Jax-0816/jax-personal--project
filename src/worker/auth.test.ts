import { describe, expect, it } from 'vitest';
import { canUsePrivateApi } from './auth';

describe('canUsePrivateApi', () => {
  it('allows local development only when the explicit development flag is enabled', () => {
    expect(canUsePrivateApi(new Request('http://localhost/api/app/items'), { developmentBypass: true })).toBe(true);
    expect(canUsePrivateApi(new Request('https://knowledge.example/api/app/items'), { developmentBypass: true })).toBe(false);
  });

  it('requires an Access assertion outside local development', () => {
    expect(canUsePrivateApi(new Request('https://knowledge.example/api/app/items'), { developmentBypass: false })).toBe(false);
    expect(canUsePrivateApi(new Request('https://knowledge.example/api/app/items', {
      headers: { 'Cf-Access-Jwt-Assertion': 'signed-token' },
    }), { developmentBypass: false })).toBe(true);
  });
});
