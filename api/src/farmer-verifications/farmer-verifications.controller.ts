import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user';
import type { RequestUser } from '../common/current-user';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateFarmerVerificationDto } from './dto/create-farmer-verification.dto';
import { UpdateFarmerVerificationDto } from './dto/update-farmer-verification.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '@prisma/client';
import { FarmerVerificationsService } from './farmer-verifications.service';

@Controller('farmer-verifications')
@UseGuards(JwtAuthGuard)
export class FarmerVerificationsController {
  constructor(private readonly verifications: FarmerVerificationsService) {}

  @Get() @UseGuards(RolesGuard) @Roles(UserRole.ADMIN) findAll(@CurrentUser() actor: RequestUser) { return this.verifications.findAll(actor); }
  @Get('me') findMine(@CurrentUser() actor: RequestUser) { return this.verifications.findMine(actor); }
  @Post() create(@Body() dto: CreateFarmerVerificationDto, @CurrentUser() actor: RequestUser) { return this.verifications.create(dto, actor); }
  @Patch(':id') @UseGuards(RolesGuard) @Roles(UserRole.ADMIN) update(@Param('id') id: string, @Body() dto: UpdateFarmerVerificationDto, @CurrentUser() actor: RequestUser) {
    return this.verifications.update(id, dto, actor);
  }
}
