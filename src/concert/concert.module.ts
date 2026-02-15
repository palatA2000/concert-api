import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ConcertController } from './concert.controller';
import { ConcertService } from './concert.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [ConcertController],
  providers: [ConcertService],
})
export class ConcertModule {}
