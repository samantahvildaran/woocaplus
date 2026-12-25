import { MessagingService } from './messaging.service';

describe('MessagingService tenant isolation', () => {
  it('does not send when the queued tenant does not own the recipient and campaign', async () => {
    const service = Object.create(MessagingService.prototype);
    service.recipients = { findOne: jest.fn().mockResolvedValue(null) };
    service.campaigns = { findOne: jest.fn() };
    service.sms = { sendBroadcast: jest.fn() };

    await service.processDelivery('tenant-a', 'recipient-b', 'campaign-b');

    expect(service.recipients.findOne).toHaveBeenCalledWith({
      where: {
        id: 'recipient-b',
        campaignId: 'campaign-b',
        userId: 'tenant-a',
      },
    });
    expect(service.campaigns.findOne).toHaveBeenCalledWith({
      where: { id: 'campaign-b', userId: 'tenant-a' },
    });
    expect(service.sms.sendBroadcast).not.toHaveBeenCalled();
  });

  it('looks up both recipient and campaign with the queue tenant before sending', async () => {
    const service = Object.create(MessagingService.prototype);
    service.recipients = {
      findOne: jest.fn().mockResolvedValue({
        id: 'recipient-a',
        status: 'pending',
        mobile: '09120000000',
      }),
      update: jest.fn(),
    };
    service.campaigns = {
      findOne: jest.fn().mockResolvedValue({ id: 'campaign-a', body: 'hello' }),
    };
    service.attempts = {
      count: jest.fn().mockResolvedValue(0),
      save: jest.fn(),
      create: jest.fn((value) => value),
    };
    service.sms = { sendBroadcast: jest.fn().mockResolvedValue(true) };

    await service.processDelivery('tenant-a', 'recipient-a', 'campaign-a');

    expect(service.campaigns.findOne).toHaveBeenCalledWith({
      where: { id: 'campaign-a', userId: 'tenant-a' },
    });
    expect(service.sms.sendBroadcast).toHaveBeenCalledWith(
      '09120000000',
      'hello',
    );
  });
});
