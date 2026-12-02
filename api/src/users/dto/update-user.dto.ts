import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional() @IsString() @IsNotEmpty() @MinLength(1) @MaxLength(100) name?: string;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(32) phone?: string;
  @IsOptional() @IsEmail() @MaxLength(254) email?: string | null;
  @IsOptional() @IsString() @MaxLength(200) location?: string | null;
  @IsOptional() @IsString() @MaxLength(500) bio?: string | null;
  @IsOptional() @IsString() @MaxLength(150) businessName?: string | null;
  @IsOptional() @IsString() @MaxLength(1_400_000) @Matches(/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/]+={0,2}$/i) avatarData?: string | null;
}
