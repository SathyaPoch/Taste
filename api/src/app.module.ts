import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { ListingsModule } from './listings/listings.module';
import { BuyRequestsModule } from './buy-requests/buy-requests.module';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { ReviewsModule } from './reviews/reviews.module';
import { FarmerVerificationsModule } from './farmer-verifications/farmer-verifications.module';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule, ListingsModule, BuyRequestsModule, ChatModule, ReviewsModule, FarmerVerificationsModule],
})
export class AppModule {}
