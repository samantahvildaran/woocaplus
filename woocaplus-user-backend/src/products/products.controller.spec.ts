import { BadRequestException } from '@nestjs/common';
import { ProductsController } from './products.controller';

describe('ProductsController security boundary', () => {
  const pluginService = {
    verifyToken: jest.fn(),
  };
  const productsService = {
    syncProducts: jest.fn(),
    getProducts: jest.fn(),
  };
  const controller = new ProductsController(
    productsService as any,
    pluginService as any,
  );

  beforeEach(() => jest.clearAllMocks());

  it('requires an exact site identity before accepting product sync data', async () => {
    await expect(
      controller.syncProducts('Bearer token', '', { products: [] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(pluginService.verifyToken).not.toHaveBeenCalled();
  });

  it('uses the site-bound plugin token tenant for reads', async () => {
    pluginService.verifyToken.mockResolvedValue({ user: { id: 'tenant-a' } });
    productsService.getProducts.mockResolvedValue({ data: [] });

    await controller.getProducts(
      'Bearer token',
      'https://tenant-a.example',
      '2',
      '25',
    );

    expect(pluginService.verifyToken).toHaveBeenCalledWith(
      'token',
      'https://tenant-a.example',
    );
    expect(productsService.getProducts).toHaveBeenCalledWith('tenant-a', 2, 25);
  });

  it('rejects unbounded pagination before querying tenant data', async () => {
    await expect(
      controller.getProducts(
        'Bearer token',
        'https://tenant-a.example',
        '1',
        '101',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(pluginService.verifyToken).not.toHaveBeenCalled();
  });
});
