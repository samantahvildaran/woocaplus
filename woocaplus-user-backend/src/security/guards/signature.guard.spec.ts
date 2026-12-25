import { UnauthorizedException } from '@nestjs/common';
import { SignatureGuard } from './signature.guard';

describe('SignatureGuard', () => {
  const createContext = (headers: Record<string, string>) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          headers,
          body: { customers: [] },
          method: 'POST',
          path: '/plugin/sync/customers',
        }),
      }),
    }) as any;

  it('binds validation and signing policy to the supplied token and site', async () => {
    const security = {
      checkRateLimit: jest.fn().mockReturnValue(true),
      verifyTimestamp: jest.fn(),
      verifyNonce: jest.fn(),
      verifySignature: jest.fn(),
      verifyIp: jest.fn(),
    } as any;
    const plugin = {
      verifyToken: jest.fn().mockResolvedValue({ user: { id: 'tenant-a' } }),
      getActiveTokenByValue: jest.fn().mockResolvedValue({
        token: 'token-a',
        userId: 'tenant-a',
        secretKey: null,
      }),
      getActiveToken: jest.fn(),
    } as any;
    const guard = new SignatureGuard(security, plugin);

    await expect(
      guard.canActivate(
        createContext({
          authorization: 'Bearer token-a',
          'x-site-url': 'https://tenant-a.example',
        }),
      ),
    ).resolves.toBe(true);

    expect(plugin.verifyToken).toHaveBeenCalledWith(
      'token-a',
      'https://tenant-a.example',
    );
    expect(plugin.getActiveTokenByValue).toHaveBeenCalledWith('token-a');
    expect(plugin.getActiveToken).not.toHaveBeenCalled();
  });

  it('rejects signed sync requests without an exact site identity', async () => {
    const guard = new SignatureGuard({} as any, {} as any);

    await expect(
      guard.canActivate(createContext({ authorization: 'Bearer token-a' })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token record owned by another tenant', async () => {
    const security = { checkRateLimit: jest.fn().mockReturnValue(true) } as any;
    const plugin = {
      verifyToken: jest.fn().mockResolvedValue({ user: { id: 'tenant-a' } }),
      getActiveTokenByValue: jest.fn().mockResolvedValue({
        token: 'token-a',
        userId: 'tenant-b',
        secretKey: null,
      }),
    } as any;
    const guard = new SignatureGuard(security, plugin);

    await expect(
      guard.canActivate(
        createContext({
          authorization: 'Bearer token-a',
          'x-site-url': 'https://tenant-a.example',
        }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
