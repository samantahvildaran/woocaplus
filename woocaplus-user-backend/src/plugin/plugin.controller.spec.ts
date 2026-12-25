import { PluginController } from './plugin.controller';

describe('PluginController', () => {
  it('can be constructed with its delegated services', () => {
    const controller = new PluginController({} as any, {} as any, {} as any);
    expect(controller).toBeDefined();
  });
});
