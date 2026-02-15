import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateConcertDto } from './dto/create-concert.dto';
import { UpdateConcertDto } from './dto/update-concert.dto';

@Injectable()
export class ConcertService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateConcertDto) {
    return this.prisma.concert.create({
      data: {
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        totalSeats: dto.totalSeats,
        availableSeats: dto.totalSeats,
        isDelete: false,
      },
    });
  }

  async findAll() {
    return this.prisma.concert.findMany({
      where: { isDelete: false },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  async findOne(id: number) {
    const concert = await this.prisma.concert.findUnique({
      where: { id },
    });

    if (!concert) {
      throw new NotFoundException(`Concert ${id} not found`);
    }

    return concert;
  }

  async update(id: number, dto: UpdateConcertDto) {
    const existingConcert = await this.findOne(id);

    const nextTotalSeats = dto.totalSeats ?? existingConcert.totalSeats;
    const reservedSeats =
      existingConcert.totalSeats - existingConcert.availableSeats;

    if (nextTotalSeats < reservedSeats) {
      throw new BadRequestException(
        `totalSeats must be at least ${reservedSeats} (current reserved seats)`,
      );
    }
    const availableSeatsDelta = nextTotalSeats - existingConcert.totalSeats;

    const data: Prisma.ConcertUpdateInput = {
      title: dto.title?.trim(),
      description:
        dto.description !== undefined
          ? dto.description.trim() || null
          : undefined,
      totalSeats: nextTotalSeats,
      availableSeats: existingConcert.availableSeats + availableSeatsDelta,
    };

    return this.prisma.concert.update({
      where: { id },
      data,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return await this.prisma.concert.update({
      where: { id },
      data: {
        isDelete: true,
      },
    });
  }
}
