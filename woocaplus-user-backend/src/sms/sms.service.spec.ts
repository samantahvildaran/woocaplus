import axios from 'axios';
import * as crypto from 'crypto';
import { HttpException, ServiceUnavailableException } from '@nestjs/common';
import { SmsService } from './sms.service';

describe('SmsService OTP lifecycle', () => {
  let repository: any;
  let service: SmsService;

  beforeEach(() => {
    repository = { findOne: jest.fn(), save: jest.fn(), delete: jest.fn() };
    const values: Record<string, string> = {
      IRANPAYAMAK_API_KEY: 'provider-key',
      IRANPAYAMAK_LINE_NUMBER: '5000',
      IRANPAYAMAK_OTP_PATTERN_CODE: 'otp-pattern',
      OTP_HASH_SECRET: 'test-secret',
    };
    service = new SmsService(
      { get: jest.fn((key: string) => values[key]) } as any,
      repository,
    );
    jest
      .spyOn(axios, 'post')
      .mockResolvedValue({ data: { status: 'success' } });
  });

  afterEach(() => jest.restoreAllMocks());

  it('normalizes Persian digits, saves only an accepted delivery, and never stores the code', async () => {
    repository.findOne.mockResolvedValue(null);
    const result = await service.sendOtp('۰۹۱۲۳۴۵۶۷۸۹');
    expect(result).toEqual({ success: true, expiresIn: 180, cooldownIn: 60 });
    expect(axios.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ recipient: '09123456789' }),
      expect.any(Object),
    );
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        mobile: '09123456789',
        codeHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        attemptCount: 0,
      }),
    );
    expect(repository.save.mock.calls[0][0].code).toBeUndefined();
  });

  it('does not create a usable OTP when the provider rejects the request', async () => {
    repository.findOne.mockResolvedValue(null);
    jest.spyOn(axios, 'post').mockResolvedValue({ data: { status: 'error' } });
    await expect(service.sendOtp('09123456789')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('retries a transient provider timeout once before accepting delivery', async () => {
    repository.findOne.mockResolvedValue(null);
    jest
      .spyOn(axios, 'post')
      .mockRejectedValueOnce({
        isAxiosError: true,
        code: 'ECONNABORTED',
        message: 'timeout',
      })
      .mockResolvedValueOnce({ data: { success: true } });
    await expect(service.sendOtp('09123456789')).resolves.toEqual(
      expect.objectContaining({ success: true }),
    );
    expect(axios.post).toHaveBeenCalledTimes(2);
    expect(repository.save).toHaveBeenCalledTimes(1);
  });

  it('enforces resend cooldown without contacting the provider', async () => {
    repository.findOne.mockResolvedValue({
      lastSentAt: new Date(),
      mobile: '09123456789',
      purpose: 'register',
    });
    await expect(service.sendOtp('09123456789')).rejects.toBeInstanceOf(
      HttpException,
    );
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('invalidates an OTP after the configured number of wrong attempts', async () => {
    const codeHash = crypto
      .createHmac('sha256', 'test-secret')
      .update('1234')
      .digest('hex');
    const otp = {
      id: 'otp-1',
      mobile: '09123456789',
      purpose: 'register',
      codeHash,
      expiresAt: new Date(Date.now() + 60_000),
      used: false,
      attemptCount: 4,
    };
    repository.findOne.mockResolvedValue(otp);
    await expect(service.verifyOtp('09123456789', '9999')).resolves.toBe(false);
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        attemptCount: 5,
        used: false,
        verifyLockedUntil: expect.any(Date),
      }),
    );
  });

  it('marks a verified OTP used so it cannot be reused', async () => {
    const codeHash = crypto
      .createHmac('sha256', 'test-secret')
      .update('1234')
      .digest('hex');
    const otp = {
      id: 'otp-1',
      mobile: '09123456789',
      purpose: 'register',
      codeHash,
      expiresAt: new Date(Date.now() + 60_000),
      used: false,
      attemptCount: 0,
    };
    repository.findOne.mockResolvedValue(otp);
    await expect(service.verifyOtp('09123456789', '1234')).resolves.toBe(true);
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({ used: true }),
    );
  });

  it('reports expiry distinctly and invalidates the expired record', async () => {
    repository.findOne.mockResolvedValue({
      id: 'otp-1',
      mobile: '09123456789',
      purpose: 'register',
      codeHash: 'hash',
      expiresAt: new Date(Date.now() - 1),
      used: false,
      attemptCount: 0,
    });
    await expect(service.verifyOtpStatus('09123456789', '1234')).resolves.toBe(
      'expired',
    );
    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({ used: true }),
    );
  });
});
