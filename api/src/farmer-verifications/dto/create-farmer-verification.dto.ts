import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateNested } from 'class-validator';

class FarmerVerificationDocumentDto {
  @IsString() @MinLength(1) @MaxLength(255) name!: string;
  @IsIn(['application/pdf', 'image/png', 'image/jpeg']) mimeType!: string;
  @IsString() @MaxLength(14_000_000) @Matches(/^data:(application\/pdf|image\/(png|jpeg));base64,[A-Za-z0-9+/]+={0,2}$/i) dataUrl!: string;
}

export class CreateFarmerVerificationDto {
  @IsString() @MinLength(1) @MaxLength(100) firstName!: string;
  @IsString() @MinLength(1) @MaxLength(100) lastName!: string;
  @IsOptional() @IsEmail() @MaxLength(254) email?: string;
  @IsString() @MinLength(1) @MaxLength(150) businessName!: string;
  @IsString() @MinLength(1) @MaxLength(200) farmLocation!: string;
  @IsArray() @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => FarmerVerificationDocumentDto) documents!: FarmerVerificationDocumentDto[];
  @IsOptional() @IsString() @MaxLength(500) comments?: string;
}
