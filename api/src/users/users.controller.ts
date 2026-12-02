import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, RequestUser } from '../common/current-user';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get() findAll(@CurrentUser() actor: RequestUser) { return this.users.findAll(actor); }
  @Post() create(@Body() dto: CreateUserDto, @CurrentUser() actor: RequestUser) { return this.users.create(dto, actor); }
  @Patch(':id/revoke-farmer') revokeFarmer(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.users.revokeFarmer(id, actor); }
  @Get(':id') findOne(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.users.findOne(id, actor); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() actor: RequestUser) { return this.users.update(id, dto, actor); }
  @Delete(':id') @HttpCode(HttpStatus.NO_CONTENT) remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) { return this.users.remove(id, actor); }
}
