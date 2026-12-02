import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsString() @IsNotEmpty() @MaxLength(32) phone!: string;
  @IsString() @IsNotEmpty() @MaxLength(72) password!: string;
}
