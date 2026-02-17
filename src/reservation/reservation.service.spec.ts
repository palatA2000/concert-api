import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ReservationService } from './reservation.service';

type PrismaMock = {
  $transaction: jest.Mock;
  concert: {
    aggregate: jest.Mock;
  };
  concertReserveTransaction: {
    findMany: jest.Mock;
    count: jest.Mock;
  };
};

describe('ReservationService', () => {
  let service: ReservationService;
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = {
      $transaction: jest.fn(),
      concert: {
        aggregate: jest.fn(),
      },
      concertReserveTransaction: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
    };

    service = new ReservationService(prisma as unknown as PrismaService);
  });

  it('returns reservation transaction history with pagination', async () => {
    const rows = [
      {
        reservedAt: new Date('2026-02-16T00:00:00.000Z'),
        updatedAt: new Date('2026-02-17T00:00:00.000Z'),
        status: ReservationStatus.RESERVE,
        user: { name: 'Alice' },
        concert: { title: 'Rock Live' },
      },
    ];

    prisma.concertReserveTransaction.findMany.mockReturnValue('findMany-query');
    prisma.concertReserveTransaction.count.mockReturnValue('count-query');
    prisma.$transaction.mockResolvedValue([rows, 11]);

    const result = await service.getTransactionHistory({ page: 2, limit: 5 });

    expect(prisma.concertReserveTransaction.findMany).toHaveBeenCalledWith({
      where: {
        concert: {
          isDelete: false,
        },
      },
      select: {
        reservedAt: true,
        updatedAt: true,
        status: true,
        user: {
          select: {
            name: true,
          },
        },
        concert: {
          select: {
            title: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
      take: 5,
      skip: 5,
    });
    expect(prisma.$transaction).toHaveBeenCalledWith([
      'findMany-query',
      'count-query',
    ]);
    expect(result).toEqual({
      data: [
        {
          reservedAt: rows[0].reservedAt,
          updateAt: rows[0].updatedAt,
          name: 'Alice',
          concertTitle: 'Rock Live',
          status: ReservationStatus.RESERVE,
        },
      ],
      pagination: {
        page: 2,
        limit: 5,
        total: 11,
        totalPages: 3,
      },
    });
  });

  it('returns reservation summary for non-deleted concerts', async () => {
    prisma.concert.aggregate.mockReturnValue('aggregate-query');
    prisma.concertReserveTransaction.count
      .mockReturnValueOnce('reserve-count-query')
      .mockReturnValueOnce('cancel-count-query');
    prisma.$transaction.mockResolvedValue([
      { _sum: { totalSeats: 100 } },
      60,
      5,
    ]);

    const result = await service.getSummary();

    expect(prisma.$transaction).toHaveBeenCalledWith([
      'aggregate-query',
      'reserve-count-query',
      'cancel-count-query',
    ]);
    expect(result).toEqual({
      totalSeats: 100,
      reserve: 60,
      cancel: 5,
    });
  });

  it('throws not found when reserving a deleted or missing concert', async () => {
    const tx = {
      concert: {
        findUnique: jest.fn().mockResolvedValue(null),
        updateMany: jest.fn(),
      },
      concertReserveTransaction: {
        findUnique: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    await expect(service.reserve(1, 10)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('throws conflict when reservation already exists with reserve status', async () => {
    const tx = {
      concert: {
        findUnique: jest.fn().mockResolvedValue({ id: 1, isDelete: false }),
        updateMany: jest.fn(),
      },
      concertReserveTransaction: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 9, status: ReservationStatus.RESERVE }),
        update: jest.fn(),
        create: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    await expect(service.reserve(1, 10)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('throws bad request when no seats are available', async () => {
    const tx = {
      concert: {
        findUnique: jest.fn().mockResolvedValue({ id: 1, isDelete: false }),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      concertReserveTransaction: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn(),
        create: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    await expect(service.reserve(1, 10)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('re-activates an existing cancelled reservation', async () => {
    const updatedReservation = { id: 3, status: ReservationStatus.RESERVE };
    const tx = {
      concert: {
        findUnique: jest.fn().mockResolvedValue({ id: 1, isDelete: false }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      concertReserveTransaction: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 3, status: ReservationStatus.CANCELLED }),
        update: jest.fn().mockResolvedValue(updatedReservation),
        create: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await service.reserve(1, 10);

    expect(tx.concertReserveTransaction.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: {
        status: ReservationStatus.RESERVE,
        reservedAt: expect.any(Date),
      },
      include: {
        concert: true,
      },
    });
    expect(tx.concertReserveTransaction.create).not.toHaveBeenCalled();
    expect(result).toEqual(updatedReservation);
  });

  it('creates a new reservation when none exists', async () => {
    const createdReservation = { id: 11, status: ReservationStatus.RESERVE };
    const tx = {
      concert: {
        findUnique: jest.fn().mockResolvedValue({ id: 1, isDelete: false }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      concertReserveTransaction: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn(),
        create: jest.fn().mockResolvedValue(createdReservation),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await service.reserve(1, 10);

    expect(tx.concertReserveTransaction.create).toHaveBeenCalledWith({
      data: {
        concertId: 1,
        userId: 10,
        status: ReservationStatus.RESERVE,
      },
      include: {
        concert: true,
      },
    });
    expect(result).toEqual(createdReservation);
  });

  it('throws not found when cancelling a non-existent reservation', async () => {
    const tx = {
      concert: {
        update: jest.fn(),
      },
      concertReserveTransaction: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    await expect(service.cancel(1, 10)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('throws bad request when reservation already cancelled', async () => {
    const tx = {
      concert: {
        update: jest.fn(),
      },
      concertReserveTransaction: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 2, status: ReservationStatus.CANCELLED }),
        update: jest.fn(),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    await expect(service.cancel(1, 10)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('cancels reservation and increments available seats', async () => {
    const cancelledReservation = { id: 2, status: ReservationStatus.CANCELLED };
    const tx = {
      concert: {
        update: jest.fn().mockResolvedValue({ id: 1 }),
      },
      concertReserveTransaction: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 2, status: ReservationStatus.RESERVE }),
        update: jest.fn().mockResolvedValue(cancelledReservation),
      },
    };
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await service.cancel(1, 10);

    expect(tx.concert.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        availableSeats: { increment: 1 },
      },
    });
    expect(tx.concertReserveTransaction.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: {
        status: ReservationStatus.CANCELLED,
      },
      include: {
        concert: true,
      },
    });
    expect(result).toEqual(cancelledReservation);
  });
});
