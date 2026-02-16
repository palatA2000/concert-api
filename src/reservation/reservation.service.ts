import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReservationService {
  constructor(private readonly prisma: PrismaService) {}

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
