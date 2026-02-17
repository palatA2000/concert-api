import { UnauthorizedException } from '@nestjs/common';
import { ConcertController } from './concert.controller';
import { ConcertService } from './concert.service';

type ConcertServiceMock = {
  create: jest.Mock;
  findAll: jest.Mock;
  findActiveForCustomer: jest.Mock;
  findOne: jest.Mock;
  update: jest.Mock;
  remove: jest.Mock;
};

describe('ConcertController', () => {
  let controller: ConcertController;
  let concertService: ConcertServiceMock;

  beforeEach(() => {
    concertService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findActiveForCustomer: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    controller = new ConcertController(
      concertService as unknown as ConcertService,
    );
  });

  it('delegates create to service', async () => {
    const dto = { title: 'Show', description: 'Desc', totalSeats: 20 };
    concertService.create.mockResolvedValue({ id: 1 });

    const result = await controller.create(dto);

    expect(concertService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual({ id: 1 });
  });

  it('delegates findAll to service', async () => {
    const query = { page: 2, limit: 5 };
    concertService.findAll.mockResolvedValue({
      data: [{ id: 1 }],
      pagination: {
        page: 2,
        limit: 5,
        total: 12,
        totalPages: 3,
      },
    });

    const result = await controller.findAll(query);

    expect(concertService.findAll).toHaveBeenCalledWith(query);
    expect(result).toEqual({
      data: [{ id: 1 }],
      pagination: {
        page: 2,
        limit: 5,
        total: 12,
        totalPages: 3,
      },
    });
  });

  it('delegates findActive to service with user id from request payload', async () => {
    const query = { page: 1, limit: 10 };
    concertService.findActiveForCustomer.mockResolvedValue({
      data: [{ id: 1 }],
      pagination: {
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      },
    });

    const result = await controller.findActive(query, { user: { sub: 9 } });

    expect(concertService.findActiveForCustomer).toHaveBeenCalledWith(9, query);
    expect(result).toEqual({
      data: [{ id: 1 }],
      pagination: {
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      },
    });
  });

  it('throws unauthorized when user id is missing in findActive', async () => {
    expect(() => controller.findActive({ page: 1, limit: 10 }, {})).toThrow(
      UnauthorizedException,
    );
  });

  it('delegates findOne to service', async () => {
    concertService.findOne.mockResolvedValue({ id: 5 });

    const result = await controller.findOne(5);

    expect(concertService.findOne).toHaveBeenCalledWith(5);
    expect(result).toEqual({ id: 5 });
  });

  it('delegates update to service', async () => {
    const dto = { title: 'Updated' };
    concertService.update.mockResolvedValue({ id: 1, title: 'Updated' });

    const result = await controller.update(1, dto);

    expect(concertService.update).toHaveBeenCalledWith(1, dto);
    expect(result).toEqual({ id: 1, title: 'Updated' });
  });

  it('delegates remove to service', async () => {
    concertService.remove.mockResolvedValue({ id: 1, isDelete: true });

    const result = await controller.remove(1);

    expect(concertService.remove).toHaveBeenCalledWith(1);
    expect(result).toEqual({ id: 1, isDelete: true });
  });
});
