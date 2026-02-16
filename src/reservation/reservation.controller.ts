import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationService } from './reservation.service';

type RequestWithUser = {
  user?: {
    sub?: number;
  };
};

@UseGuards(JwtAuthGuard)
@Controller('reservations')
export class ReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  @Post()
  reserve(@Body() dto: CreateReservationDto, @Req() request: RequestWithUser) {
    const userId = this.getUserId(request);

    return this.reservationService.reserve(dto.concertId, userId);
  }

  @Patch('concerts/:concertId/cancel')
  cancel(
    @Param('concertId', ParseIntPipe) concertId: number,
    @Req() request: RequestWithUser,
  ) {
    const userId = this.getUserId(request);

    return this.reservationService.cancel(concertId, userId);
  }

  private getUserId(request: RequestWithUser) {
    const userId = request.user?.sub;

    if (!userId) {
      throw new UnauthorizedException('Invalid token payload');
    }

    return userId;
  }
}
