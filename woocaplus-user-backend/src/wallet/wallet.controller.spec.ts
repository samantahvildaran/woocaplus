import { JwtService } from '@nestjs/jwt';
import { WalletController } from './wallet.controller';

describe('WalletController wallet charging', () => {
  it('charges the authenticated user wallet directly for now', async () => {
    const walletService = { chargeWallet: jest.fn() };
    const jwt = {
      verify: jest.fn().mockReturnValue({ sub: 'tenant-a' }),
    } as unknown as JwtService;
    const controller = new WalletController(
      walletService as any,
      {} as any,
      jwt,
    );

    await controller.chargeOwnWallet('Bearer panel-token', { amount: 1000 });
    expect(walletService.chargeWallet).toHaveBeenCalledWith(
      'tenant-a',
      1000,
      'شارژ کیف پول',
      undefined,
    );
  });
});
