import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ConcertController } from './concert.controller';
import { ConcertService } from './concert.service';

@Module({
  imports: [PrismaModule],
  controllers: [ConcertController],
  providers: [ConcertService],
})
export class ConcertModule {}
