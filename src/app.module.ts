import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ConcertModule } from './concert/concert.module';
import { PrismaModule } from './prisma/prisma.module';
import { ReservationModule } from './reservation/reservation.module';

@Module({
  imports: [PrismaModule, AuthModule, ConcertModule, ReservationModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
