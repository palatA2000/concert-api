import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ConcertModule } from './concert/concert.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [PrismaModule, AuthModule, ConcertModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
