import {
  BaseAuthController,
  type RequestWithUserId,
} from '../common/base-auth.controller';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminRoleGuard } from '../auth/guards/admin-role.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateConcertDto } from './dto/create-concert.dto';
import { GetConcertsQueryDto } from './dto/get-concerts-query.dto';
import { UpdateConcertDto } from './dto/update-concert.dto';
import { ConcertService } from './concert.service';

@UseGuards(JwtAuthGuard)
@Controller('concerts')
export class ConcertController extends BaseAuthController {
  constructor(private readonly concertService: ConcertService) {
    super();
  }

  @UseGuards(AdminRoleGuard)
  @Post()
  create(@Body() dto: CreateConcertDto) {
    return this.concertService.create(dto);
  }

  @Get()
  findAll(@Query() query: GetConcertsQueryDto) {
    return this.concertService.findAll(query);
  }

  @Get('active')
  findActive(
    @Query() query: GetConcertsQueryDto,
    @Req() request: RequestWithUserId,
  ) {
    const userId = this.getUserId(request);

    return this.concertService.findActiveForCustomer(userId, query);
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
}
