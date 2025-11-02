import { Request, Response, NextFunction } from 'express';
import { ReviewService } from '../services/review.service';
import { logger } from '../utils/logger';

export class ReviewController {
  private reviewService: ReviewService;

  constructor() {
    this.reviewService = new ReviewService();
  }

  createReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { bookingId } = req.params;
      const reviewData = req.body;

      const review = await this.reviewService.createReview(userId, bookingId, reviewData);

      res.status(201).json({
        success: true,
        message: 'Review created successfully',
        data: review,
      });
    } catch (error) {
      next(error);
    }
  };

  updateReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { reviewId } = req.params;
      const updateData = req.body;

      const review = await this.reviewService.updateReview(reviewId, userId, updateData);

      res.json({
        success: true,
        message: 'Review updated successfully',
        data: review,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { reviewId } = req.params;

      await this.reviewService.deleteReview(reviewId, userId);

      res.json({
        success: true,
        message: 'Review deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  getReviewById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { reviewId } = req.params;

      const review = await this.reviewService.getReviewById(reviewId);

      res.json({
        success: true,
        data: review,
      });
    } catch (error) {
      next(error);
    }
  };

  getServiceReviews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { serviceId } = req.params;
      const { page = 1, limit = 20, sortBy = 'recent', rating } = req.query;

      const result = await this.reviewService.getServiceReviews(
        serviceId,
        {
          page: Number(page),
          limit: Number(limit),
          sortBy: sortBy as string,
          rating: rating ? Number(rating) : undefined,
        }
      );

      res.json({
        success: true,
        data: result.reviews,
        pagination: result.pagination,
        stats: result.stats,
      });
    } catch (error) {
      next(error);
    }
  };

  getProviderReviews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { providerId } = req.params;
      const { page = 1, limit = 20, sortBy = 'recent' } = req.query;

      const result = await this.reviewService.getProviderReviews(
        providerId,
        {
          page: Number(page),
          limit: Number(limit),
          sortBy: sortBy as string,
        }
      );

      res.json({
        success: true,
        data: result.reviews,
        pagination: result.pagination,
        stats: result.stats,
      });
    } catch (error) {
      next(error);
    }
  };

  getUserReviews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { page = 1, limit = 20 } = req.query;

      const result = await this.reviewService.getUserReviews(
        userId,
        {
          page: Number(page),
          limit: Number(limit),
        }
      );

      res.json({
        success: true,
        data: result.reviews,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  };

  addReviewResponse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { reviewId } = req.params;
      const { response } = req.body;

      const review = await this.reviewService.addReviewResponse(reviewId, userId, response);

      res.json({
        success: true,
        message: 'Response added successfully',
        data: review,
      });
    } catch (error) {
      next(error);
    }
  };

  markReviewHelpful = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { reviewId } = req.params;

      await this.reviewService.markReviewHelpful(reviewId, userId);

      res.json({
        success: true,
        message: 'Review marked as helpful',
      });
    } catch (error) {
      next(error);
    }
  };

  unmarkReviewHelpful = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { reviewId } = req.params;

      await this.reviewService.unmarkReviewHelpful(reviewId, userId);

      res.json({
        success: true,
        message: 'Review unmarked as helpful',
      });
    } catch (error) {
      next(error);
    }
  };

  reportReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const { reviewId } = req.params;
      const { reason, details } = req.body;

      await this.reviewService.reportReview(reviewId, userId, reason, details);

      res.json({
        success: true,
        message: 'Review reported successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  getReviewStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { serviceId } = req.params;

      const stats = await this.reviewService.getReviewStats(serviceId);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  };
}
