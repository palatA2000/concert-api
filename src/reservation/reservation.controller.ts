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
import { AdminRoleGuard } from '../auth/guards/admin-role.guard';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { GetReservationHistoryDto } from './dto/get-reservation-history.dto';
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

  @UseGuards(AdminRoleGuard)
  @Get('summary')
  summary() {
    return this.reservationService.getSummary();
  }

  @UseGuards(AdminRoleGuard)
  @Get('history')
  history(@Query() query: GetReservationHistoryDto) {
    return this.reservationService.getTransactionHistory(query);
  }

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
