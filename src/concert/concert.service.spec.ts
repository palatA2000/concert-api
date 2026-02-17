import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ConcertService } from './concert.service';

type PrismaMock = {
  $transaction: jest.Mock;
  concert: {
    create: jest.Mock;
    findMany: jest.Mock;
    count: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
  };
};

describe('ConcertService', () => {
  let service: ConcertService;
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = {
      $transaction: jest.fn(),
      concert: {
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    service = new ConcertService(prisma as unknown as PrismaService);
  });

  it('creates concert with normalized data', async () => {
    const dto = {
      title: '  Summer Fest  ',
      description: '  Big event  ',
      totalSeats: 100,
    };
    const created = { id: 1, ...dto, availableSeats: 100, isDelete: false };
    prisma.concert.create.mockResolvedValue(created);

    const result = await service.create(dto);

    expect(prisma.concert.create).toHaveBeenCalledWith({
      data: {
        title: 'Summer Fest',
        description: 'Big event',
        totalSeats: 100,
        availableSeats: 100,
        isDelete: false,
      },
    });
    expect(result).toEqual(created);
  });

  it('returns paginated active concerts ordered by createdAt and id', async () => {
    prisma.concert.findMany.mockReturnValue('findMany-query');
    prisma.concert.count.mockReturnValue('count-query');
    prisma.$transaction.mockResolvedValue([[{ id: 1 }], 7]);

    const result = await service.findAll({ page: 2, limit: 3 });

    expect(prisma.concert.findMany).toHaveBeenCalledWith({
      where: { isDelete: false },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 3,
      skip: 3,
    });
    expect(prisma.concert.count).toHaveBeenCalledWith({
      where: { isDelete: false },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith([
      'findMany-query',
      'count-query',
    ]);
    expect(result).toEqual({
      data: [{ id: 1 }],
      pagination: {
        page: 2,
        limit: 3,
        total: 7,
        totalPages: 3,
      },
    });
  });

  it('returns paginated active customer concerts with isReserved and isOutOfSeat flags', async () => {
    const createdAt = new Date('2026-02-17T00:00:00.000Z');
    prisma.concert.findMany.mockReturnValue('findMany-active-query');
    prisma.concert.count.mockReturnValue('count-active-query');
    prisma.$transaction.mockResolvedValue([
      [
        {
          id: 1,
          title: 'A',
          description: null,
          totalSeats: 10,
          availableSeats: 0,
          isDelete: false,
          createdAt,
          updatedAt: createdAt,
          reservations: [{ id: 99 }],
        },
        {
          id: 2,
          title: 'B',
          description: null,
          totalSeats: 10,
          availableSeats: 3,
          isDelete: false,
          createdAt,
          updatedAt: createdAt,
          reservations: [],
        },
      ],
      8,
    ]);

    const result = await service.findActiveForCustomer(7, {
      page: 2,
      limit: 2,
    });

    expect(prisma.concert.findMany).toHaveBeenCalledWith({
      where: { isDelete: false },
      include: {
        reservations: {
          where: {
            userId: 7,
            status: ReservationStatus.RESERVE,
          },
          select: { id: true },
          take: 1,
        },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 2,
      skip: 2,
    });
    expect(prisma.concert.count).toHaveBeenCalledWith({
      where: { isDelete: false },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith([
      'findMany-active-query',
      'count-active-query',
    ]);
    expect(result).toEqual({
      data: [
        expect.objectContaining({
          id: 1,
          isReserved: true,
          isOutOfSeat: true,
        }),
        expect.objectContaining({
          id: 2,
          isReserved: false,
          isOutOfSeat: false,
        }),
      ],
      pagination: {
        page: 2,
        limit: 2,
        total: 8,
        totalPages: 4,
      },
    });
  });

  it('maps isReserved and isOutOfSeat flags for active rows', async () => {
    const createdAt = new Date('2026-02-17T00:00:00.000Z');
    prisma.$transaction.mockResolvedValue([
      [
        {
          id: 1,
          title: 'A',
          description: null,
          totalSeats: 10,
          availableSeats: 0,
          isDelete: false,
          createdAt,
          updatedAt: createdAt,
          reservations: [{ id: 99 }],
        },
        {
          id: 2,
          title: 'B',
          description: null,
          totalSeats: 10,
          availableSeats: 3,
          isDelete: false,
          createdAt,
          updatedAt: createdAt,
          reservations: [],
        },
      ],
      2,
    ]);

    const result = await service.findActiveForCustomer(7, {
      page: 1,
      limit: 10,
    });

    expect(result).toEqual({
      data: [
        expect.objectContaining({
          id: 1,
          isReserved: true,
          isOutOfSeat: true,
        }),
        expect.objectContaining({
          id: 2,
          isReserved: false,
          isOutOfSeat: false,
        }),
      ],
      pagination: {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      },
    });
  });

  it('throws not found when concert does not exist', async () => {
    prisma.concert.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates concert and recalculates available seats', async () => {
    const currentConcert = {
      id: 1,
      title: 'Old title',
      description: null,
      totalSeats: 10,
      availableSeats: 4,
      isDelete: false,
      createdAt: new Date('2026-02-17T00:00:00.000Z'),
      updatedAt: new Date('2026-02-17T00:00:00.000Z'),
    };
    jest.spyOn(service, 'findOne').mockResolvedValue(currentConcert);
    prisma.concert.update.mockResolvedValue({
      ...currentConcert,
      title: 'New title',
      description: null,
      totalSeats: 12,
      availableSeats: 6,
    });

    await service.update(1, {
      title: '  New title ',
      description: '  ',
      totalSeats: 12,
    });

    expect(prisma.concert.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        title: 'New title',
        description: null,
        totalSeats: 12,
        availableSeats: 6,
      },
    });
  });

  it('throws bad request when new total seats is less than currently reserved seats', async () => {
    jest.spyOn(service, 'findOne').mockResolvedValue({
      id: 1,
      title: 'Show',
      description: null,
      totalSeats: 10,
      availableSeats: 2,
      isDelete: false,
      createdAt: new Date('2026-02-17T00:00:00.000Z'),
      updatedAt: new Date('2026-02-17T00:00:00.000Z'),
    });

    await expect(service.update(1, { totalSeats: 7 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.concert.update).not.toHaveBeenCalled();
  });

  it('soft deletes concert by marking isDelete true', async () => {
    jest.spyOn(service, 'findOne').mockResolvedValue({
      id: 2,
      title: 'Old show',
      description: null,
      totalSeats: 10,
      availableSeats: 10,
      isDelete: false,
      createdAt: new Date('2026-02-17T00:00:00.000Z'),
      updatedAt: new Date('2026-02-17T00:00:00.000Z'),
    });
    prisma.concert.update.mockResolvedValue({ id: 2, isDelete: true });

    const result = await service.remove(2);

    expect(prisma.concert.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: { isDelete: true },
    });
    expect(result).toEqual({ id: 2, isDelete: true });
  });
});
