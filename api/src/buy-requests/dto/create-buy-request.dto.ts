import { Type } from 'class-transformer';
import { IsDateString, IsNumber, IsUUID, Min, IsOptional } from 'class-validator';

export class CreateBuyRequestDto {
  @IsUUID() listingId!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity!: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) offeredPricePerUnit!: number;
  @IsOptional() @IsDateString() deliveryDate?: string;
}
