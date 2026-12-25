import { normalizeIranMobile } from './iran-mobile.util';

describe('normalizeIranMobile', () => {
  it.each([
    ['09121234567', '09121234567'],
    ['۹۱۲۱۲۳۴۵۶۷', '09121234567'],
    ['۰۹۱۲۱۲۳۴۵۶۷', '09121234567'],
    ['٠٩١٢١٢٣٤٥٦٧', '09121234567'],
    ['+98 912 123 4567', '09121234567'],
    ['0098-912-123-4567', '09121234567'],
  ])('normalizes %s', (input, expected) =>
    expect(normalizeIranMobile(input)).toBe(expected),
  );

  it.each(['', '0912123456', '08121234567', 'not-a-phone', '+9891212345678'])(
    'rejects %s',
    (input) => {
      expect(normalizeIranMobile(input)).toBe('');
    },
  );
});
