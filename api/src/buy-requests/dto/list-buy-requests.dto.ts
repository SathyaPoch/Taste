import { IsEnum, IsOptional } from 'class-validator';
import { BuyRequestStatus } from '@prisma/client';

export class ListBuyRequestsDto {
  @IsOptional() @IsEnum(BuyRequestStatus) status?: BuyRequestStatus;
}
