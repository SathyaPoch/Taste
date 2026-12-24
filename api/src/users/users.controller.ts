import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user';
import type { RequestUser } from '../common/current-user';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '@prisma/client';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get() @UseGuards(RolesGuard) @Roles(UserRole.ADMIN) findAll(@CurrentUser() actor: RequestUser) { return this.users.findAll(actor); }
  @Post() @UseGuards(RolesGuard) @Roles(UserRole.ADMIN) create(@Body() dto: CreateUserDto, @CurrentUser() actor: RequestUser) { return this.users.create(dto, actor); }
  @Patch(':id/revoke-farmer') @UseGuards(RolesGuard) @Roles(UserRole.ADMIN) revokeFarmer(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.users.revokeFarmer(id, actor); }
  @Get(':id') findOne(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.users.findOne(id, actor); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() actor: RequestUser) { return this.users.update(id, dto, actor); }
  @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT) remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.users.remove(id, actor); }
}
