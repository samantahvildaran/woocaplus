import { isAllowedCorsOrigin } from './main';

describe('CORS origin matcher', () => {
  const configured = ['http://localhost:3002', 'https://example.com'];

  it.each([
    'https://woocaplus.ir',
    'https://panel.woocaplus.ir',
    'https://api.woocaplus.ir',
    'https://admin.backend.my.woocaplus.ir',
    'http://panel.woocaplus.ir:3002',
  ])('allows trusted WooCaPlus origin %s', (origin) => {
    expect(isAllowedCorsOrigin(origin, configured)).toBe(true);
  });

  it.each([
    'https://evilwoocaplus.ir',
    'https://woocaplus.ir.evil.example',
    'file://woocaplus.ir',
    'not-a-url',
  ])('rejects untrusted origin %s', (origin) => {
    expect(isAllowedCorsOrigin(origin, configured)).toBe(false);
  });

  it('continues to allow explicitly configured origins', () => {
    expect(isAllowedCorsOrigin('http://localhost:3002', configured)).toBe(true);
  });
});
