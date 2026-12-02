import { IsEnum } from 'class-validator';
import { FarmerVerificationStatus } from '@prisma/client';

export class UpdateFarmerVerificationDto {
  @IsEnum(FarmerVerificationStatus) status!: FarmerVerificationStatus;
}
