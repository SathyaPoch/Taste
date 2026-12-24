import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user';
import type { RequestUser } from '../common/current-user';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BuyRequestsService } from './buy-requests.service';
import { CreateBuyRequestDto } from './dto/create-buy-request.dto';
import { ListBuyRequestsDto } from './dto/list-buy-requests.dto';
import { UpdateBuyRequestDto } from './dto/update-buy-request.dto';

@Controller('buy-requests')
@UseGuards(JwtAuthGuard)
export class BuyRequestsController {
  constructor(private readonly requests: BuyRequestsService) {}

  @Get() findAll(@Query() query: ListBuyRequestsDto, @CurrentUser() actor: RequestUser) { return this.requests.findAll(query.status, actor); }
  @Post() create(@Body() dto: CreateBuyRequestDto, @CurrentUser() actor: RequestUser) { return this.requests.create(dto, actor); }
  @Get(':id') findOne(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.requests.findOne(id, actor); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateBuyRequestDto, @CurrentUser() actor: RequestUser) { return this.requests.update(id, dto, actor); }
  @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT) remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.requests.remove(id, actor); }
}
