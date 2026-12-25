import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { SyncQueueService } from './sync-queue.service';

describe('SyncQueueService failure behavior', () => {
  it('fails closed when Redis queue is disabled', async () => {
    const service = new SyncQueueService({} as any, {} as any, {} as any);
    await expect(service.enqueue('token', 'user')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('rejects a queue request whose tenant does not own the active site token', async () => {
    const plugin = {
      getActiveTokenById: jest.fn().mockResolvedValue({
        id: 'token-a',
        userId: 'tenant-a',
        siteUrl: 'https://tenant-a.example',
      }),
    };
    const service = new SyncQueueService(plugin as any, {} as any, {} as any);
    (service as any).queue = { getJob: jest.fn() };

    await expect(service.enqueue('token-a', 'tenant-b')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect((service as any).queue.getJob).not.toHaveBeenCalled();
  });

  it('persists the tenant from the validated site token', async () => {
    const plugin = {
      getActiveTokenById: jest.fn().mockResolvedValue({
        id: 'token-a',
        userId: 'tenant-a',
        siteUrl: 'https://tenant-a.example',
      }),
    };
    const created = jest.fn((value) => value);
    const saved = jest.fn().mockResolvedValue({ id: 'run-a' });
    const queue = { getJob: jest.fn().mockResolvedValue(null), add: jest.fn() };
    const service = new SyncQueueService(
      plugin as any,
      { create: created, save: saved, update: jest.fn() } as any,
      { queued: { inc: jest.fn() } } as any,
    );
    (service as any).queue = queue;

    await service.enqueue('token-a', 'tenant-a', 'job-a');

    expect(created).toHaveBeenCalledWith(
      expect.objectContaining({ apiTokenId: 'token-a', userId: 'tenant-a' }),
    );
    expect(queue.add).toHaveBeenCalledWith(
      'sync-site',
      { apiTokenId: 'token-a', runId: 'run-a' },
      expect.objectContaining({ jobId: 'job-a' }),
    );
  });
});
