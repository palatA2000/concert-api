import {
  BaseAuthController,
  type RequestWithUserId,
} from '../common/base-auth.controller';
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
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../auth/guards/admin-role.guard';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { GetReservationHistoryDto } from './dto/get-reservation-history.dto';
import { ReservationService } from './reservation.service';

@UseGuards(JwtAuthGuard)
@Controller('reservations')
export class ReservationController extends BaseAuthController {
  constructor(private readonly reservationService: ReservationService) {
    super();
  }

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
  reserve(
    @Body() dto: CreateReservationDto,
    @Req() request: RequestWithUserId,
  ) {
    const userId = this.getUserId(request);

    return this.reservationService.reserve(dto.concertId, userId);
  }

  @Patch('concerts/:concertId/cancel')
  cancel(
    @Param('concertId', ParseIntPipe) concertId: number,
    @Req() request: RequestWithUserId,
  ) {
    const userId = this.getUserId(request);

    return this.reservationService.cancel(concertId, userId);
  }
}
