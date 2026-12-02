import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';
import { ListingStatus } from '@prisma/client';

export class UpdateListingDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) cropName?: string;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity?: number;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(20) unit?: string;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) pricePerUnit?: number;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(200) location?: string;
  @IsOptional() @IsDateString() availableAt?: string;
  @IsOptional() @IsString() @MaxLength(7_500_000) @Matches(/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/]+={0,2}$/i) imageData?: string;
  @IsOptional() @IsEnum(ListingStatus) status?: ListingStatus;
}
