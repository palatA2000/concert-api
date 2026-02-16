import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AdminRoleGuard } from '../auth/guards/admin-role.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateConcertDto } from './dto/create-concert.dto';
import { UpdateConcertDto } from './dto/update-concert.dto';
import { ConcertService } from './concert.service';

type RequestWithUser = {
  user?: {
    sub?: number;
  };
};

@UseGuards(JwtAuthGuard)
@Controller('concerts')
export class ConcertController {
  constructor(private readonly concertService: ConcertService) {}

  @UseGuards(AdminRoleGuard)
  @Post()
  create(@Body() dto: CreateConcertDto) {
    return this.concertService.create(dto);
  }

  @Get()
  findAll() {
    return this.concertService.findAll();
  }

  @Get('active')
  findActive(@Req() request: RequestWithUser) {
    const userId = this.getUserId(request);

    return this.concertService.findActiveForCustomer(userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.concertService.findOne(id);
  }

  @UseGuards(AdminRoleGuard)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateConcertDto) {
    return this.concertService.update(id, dto);
  }

  @UseGuards(AdminRoleGuard)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.concertService.remove(id);
  }

  private getUserId(request: RequestWithUser) {
    const userId = request.user?.sub;

    if (!userId) {
      throw new UnauthorizedException('Invalid token payload');
    }

    return userId;
  }
}
