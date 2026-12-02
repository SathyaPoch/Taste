import { IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export class UpsertReviewDto {
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsString() @MinLength(1) @MaxLength(2000) text!: string;
  @IsOptional() @IsString() @MaxLength(4_500_000) @Matches(/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/]+={0,2}$/i) imageData?: string;
}
