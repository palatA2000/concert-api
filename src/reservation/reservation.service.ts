import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GetReservationHistoryDto } from './dto/get-reservation-history.dto';

@Injectable()
export class ReservationService {
  constructor(private readonly prisma: PrismaService) {}

  async getTransactionHistory(query: GetReservationHistoryDto) {
    const page = query.page;
    const limit = query.limit;
    const skip = (page - 1) * limit;

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.concertReserveTransaction.findMany({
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
        take: limit,
        skip: skip,
      }),
      this.prisma.concertReserveTransaction.count({
        where: {
          concert: {
            isDelete: false,
          },
        },
      }),
    ]);

    const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

    return {
      data: rows.map((row) => ({
        reservedAt: row.reservedAt,
        updateAt: row.updatedAt,
        name: row.user.name,
        concertTitle: row.concert.title,
        status: row.status,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getSummary() {
    const [seatAggregate, reserveCount, cancelCount] =
      await this.prisma.$transaction([
        this.prisma.concert.aggregate({
          where: { isDelete: false },
          _sum: { totalSeats: true },
        }),
        this.prisma.concertReserveTransaction.count({
          where: {
            status: ReservationStatus.RESERVE,
            concert: {
              is: {
                isDelete: false,
              },
            },
          },
        }),
        this.prisma.concertReserveTransaction.count({
          where: {
            status: ReservationStatus.CANCELLED,
            concert: {
              is: {
                isDelete: false,
              },
            },
          },
        }),
      ]);

    return {
      totalSeats: seatAggregate._sum.totalSeats ?? 0,
      reserve: reserveCount,
      cancel: cancelCount,
    };
  }

  async reserve(concertId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const concert = await tx.concert.findUnique({
        where: { id: concertId },
        select: { id: true, isDelete: true },
      });

      if (!concert || concert.isDelete) {
        throw new NotFoundException(`Concert ${concertId} not found`);
      }

      const existingReservation = await tx.concertReserveTransaction.findUnique(
        {
          where: {
            concertId_userId: {
              concertId,
              userId,
            },
          },
          select: { id: true, status: true },
        },
      );

      if (existingReservation?.status === ReservationStatus.RESERVE) {
        throw new ConflictException('You already reserved this concert');
      }

      const updateSeatResult = await tx.concert.updateMany({
        where: {
          id: concertId,
          isDelete: false,
          availableSeats: { gt: 0 },
        },
        data: {
          availableSeats: { decrement: 1 },
        },
      });

      if (updateSeatResult.count === 0) {
        throw new BadRequestException('No available seats');
      }

      if (existingReservation) {
        return tx.concertReserveTransaction.update({
          where: { id: existingReservation.id },
          data: {
            status: ReservationStatus.RESERVE,
            reservedAt: new Date(),
          },
          include: {
            concert: true,
          },
        });
      }

      return tx.concertReserveTransaction.create({
        data: {
          concertId,
          userId,
          status: ReservationStatus.RESERVE,
        },
        include: {
          concert: true,
        },
      });
    });
  }

  async cancel(concertId: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const existingReservation = await tx.concertReserveTransaction.findUnique(
        {
          where: {
            concertId_userId: {
              concertId,
              userId,
            },
          },
          select: { id: true, status: true },
        },
      );

      if (!existingReservation) {
        throw new NotFoundException('Reservation not found');
      }

      if (existingReservation.status === ReservationStatus.CANCELLED) {
        throw new BadRequestException('Reservation already cancelled');
      }

      await tx.concert.update({
        where: { id: concertId },
        data: {
          availableSeats: { increment: 1 },
        },
      });

      return tx.concertReserveTransaction.update({
        where: { id: existingReservation.id },
        data: {
          status: ReservationStatus.CANCELLED,
        },
        include: {
          concert: true,
        },
      });
    });
  }
}
