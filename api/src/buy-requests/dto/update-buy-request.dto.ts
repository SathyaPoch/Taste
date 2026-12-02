import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { BuyRequestStatus } from '@prisma/client';

export class UpdateBuyRequestDto {
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity?: number;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) offeredPricePerUnit?: number;
  @IsOptional() @IsDateString() deliveryDate?: string;
  @IsOptional() @IsEnum(BuyRequestStatus) status?: BuyRequestStatus;
}
