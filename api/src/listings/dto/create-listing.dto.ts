import { IsDateString, IsNumber, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateListingDto {
  @IsString() @MinLength(1) @MaxLength(100) cropName!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0.001) quantity!: number;
  @IsString() @MinLength(1) @MaxLength(20) unit!: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) pricePerUnit!: number;
  @IsString() @MinLength(1) @MaxLength(200) location!: string;
  @IsDateString() availableAt!: string;
  @IsString() @MaxLength(7_500_000) @Matches(/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/]+={0,2}$/i) imageData!: string;
}
