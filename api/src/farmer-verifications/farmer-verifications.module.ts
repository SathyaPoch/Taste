import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { FarmerVerificationsController } from './farmer-verifications.controller';
import { FarmerVerificationsService } from './farmer-verifications.service';

@Module({ imports: [AuthModule], controllers: [FarmerVerificationsController], providers: [FarmerVerificationsService] })
export class FarmerVerificationsModule {}
