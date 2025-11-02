import { Router } from 'express';
import { ReviewController } from '../controllers/review.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validationMiddleware } from '../middleware/validation.middleware';
import { errorHandler } from '../middleware/error.middleware';

const router = Router();
const reviewController = new ReviewController();

router.use(authMiddleware);

router.post('/', validationMiddleware, reviewController.createReview.bind(reviewController));
router.get('/service/:serviceId', reviewController.getServiceReviews.bind(reviewController));
router.get('/user/:userId', reviewController.getUserReviews.bind(reviewController));
router.get('/:id', reviewController.getReviewById.bind(reviewController));
router.put('/:id', validationMiddleware, reviewController.updateReview.bind(reviewController));
router.delete('/:id', reviewController.deleteReview.bind(reviewController));
router.post('/:id/reply', validationMiddleware, reviewController.replyToReview.bind(reviewController));
router.post('/:id/report', validationMiddleware, reviewController.reportReview.bind(reviewController));
router.post('/:id/helpful', reviewController.markAsHelpful.bind(reviewController));

router.use(errorHandler);

export default router;
