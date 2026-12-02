import { IsEnum, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { UserRole } from '@prisma/client';

export class CreateUserDto {
  @IsString() @IsNotEmpty() @MinLength(1) @MaxLength(100) name!: string;
  @IsString() @IsNotEmpty() @MaxLength(32) phone!: string;
  @IsEnum(UserRole) role!: UserRole;
}
