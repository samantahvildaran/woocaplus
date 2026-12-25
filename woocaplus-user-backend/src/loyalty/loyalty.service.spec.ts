import { BadRequestException } from '@nestjs/common';
import { LoyaltyService } from './loyalty.service';

describe('LoyaltyService core calculations', () => {
  // These helpers are deliberately tested without repositories so the pricing
  // and tier-boundary rules remain deterministic and fast to regress-test.
  const service = Object.create(LoyaltyService.prototype) as LoyaltyService;

  it('converts only complete point units to money', () => {
    expect((service as any).calculateMoneyValue(250, 100, 1_500)).toBe(3_000);
    expect((service as any).calculateMoneyValue(99, 100, 1_500)).toBe(0);
    expect((service as any).calculateMoneyValue(-10, 100, 1_500)).toBe(0);
  });

  it('never converts points from an incomplete or invalid rate', () => {
    expect((service as any).calculateMoneyValue(8, 0, 5_000)).toBe(0);
    expect((service as any).calculateMoneyValue(8, 3, 0)).toBe(0);
    expect((service as any).calculateMoneyValue(8, 3.5, 5_000)).toBe(0);
    expect((service as any).calculateMoneyValue(8, 3, 5_000.123)).toBe(0);
  });

  it('rejects non-integer, excessive, and over-precision rate inputs', () => {
    expect(() => (service as any).validatePointRate(1.5, 5_000)).toThrow(
      BadRequestException,
    );
    expect(() => (service as any).validatePointRate(1_000_001, 5_000)).toThrow(
      BadRequestException,
    );
    expect(() => (service as any).validatePointRate(3, 5_000.123)).toThrow(
      BadRequestException,
    );
    expect(() => (service as any).validatePointRate(3, 5_000, 'IRR')).toThrow(
      BadRequestException,
    );
  });

  it('rejects an inverted tier point range', () => {
    expect(() =>
      (service as any).validateTierInput({ fromPoints: 500, toPoints: 499 }),
    ).toThrow(BadRequestException);
  });

  it('accepts an open-ended tier and validates its rewards', () => {
    expect(() =>
      (service as any).validateTierInput({
        fromPoints: 500,
        rewards: [{ type: 'discount', value: 10 }],
      }),
    ).not.toThrow();
  });
});
