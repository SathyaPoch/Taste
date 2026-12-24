import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user';
import type { RequestUser } from '../common/current-user';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpsertReviewDto } from './dto/upsert-review.dto';
import { ReviewsService } from './reviews.service';

@Controller('listings/:listingId/reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get() findForListing(@Param('listingId') listingId: string) {
    return this.reviews.findForListing(listingId);
  }

  @Post() @UseGuards(JwtAuthGuard) upsertForListing(
    @Param('listingId') listingId: string,
    @Body() dto: UpsertReviewDto,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.reviews.upsertForListing(listingId, dto, actor);
  }
}
