import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { CurrentUser } from '../common/current-user';
import type { RequestUser } from '../common/current-user';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateListingDto } from './dto/create-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { ListingsService } from './listings.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '@prisma/client';

class ListListingsQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 10;
  @IsOptional() @IsString() cropName?: string;
  @IsOptional() @IsString() location?: string;
}

@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Get() findAll(@Query() query: ListListingsQuery) { return this.listings.findAll(query); }
  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(UserRole.FARMER) create(@Body() dto: CreateListingDto, @CurrentUser() actor: RequestUser) { return this.listings.create(dto, actor); }
  @Get(':id') findOne(@Param('id') id: string) { return this.listings.findOne(id); }
  @Patch(':id') @UseGuards(JwtAuthGuard) update(@Param('id') id: string, @Body() dto: UpdateListingDto, @CurrentUser() actor: RequestUser) { return this.listings.update(id, dto, actor); }
  @Delete(':id') @UseGuards(JwtAuthGuard) @HttpCode(HttpStatus.NO_CONTENT) remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.listings.remove(id, actor); }
}
