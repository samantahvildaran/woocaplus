import { BadRequestException } from '@nestjs/common';
import { IntentService } from './intent.service';

describe('IntentService validation', () => {
  const rules: any = {
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => v),
    findOne: jest.fn(),
  };
  const executions: any = {};
  const offers: any = {};
  const carts: any = {};

  beforeEach(() => jest.clearAllMocks());

  it('rejects an intent rule with no signals', async () => {
    const service = new IntentService(rules, executions, offers, carts);
    await expect(
      service.create('tenant-a', {
        name: 'Empty',
        signals: {},
        configuration: {},
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects clearing all signals during edit', async () => {
    rules.findOne.mockResolvedValue({
      id: 'r1',
      userId: 'tenant-a',
      name: 'Rule',
      signals: { abandonedCart: true },
      configuration: {},
    });
    const service = new IntentService(rules, executions, offers, carts);
    await expect(
      service.update('tenant-a', 'r1', { signals: {} }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
