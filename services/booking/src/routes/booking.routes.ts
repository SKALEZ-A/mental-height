import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  createBookingSchema,
  updateBookingSchema,
  cancelBookingSchema,
  rescheduleBookingSchema,
} from '../schemas/booking.schemas';

const router = Router();
const bookingController = new BookingController();

// All routes require authentication
router.use(authenticate);

// Create booking
router.post(
  '/',
  validate(createBookingSchema),
  bookingController.createBooking.bind(bookingController)
);

// Get user bookings
router.get(
  '/my-bookings',
  bookingController.getUserBookings.bind(bookingController)
);

// Get provider bookings
router.get(
  '/provider/:providerId',
  bookingController.getProviderBookings.bind(bookingController)
);

// Get booking by ID
router.get(
  '/:bookingId',
  bookingController.getBookingById.bind(bookingController)
);

// Update booking
router.patch(
  '/:bookingId',
  validate(updateBookingSchema),
  bookingController.updateBooking.bind(bookingController)
);

// Cancel booking
router.post(
  '/:bookingId/cancel',
  validate(cancelBookingSchema),
  bookingController.cancelBooking.bind(bookingController)
);

// Reschedule booking
router.post(
  '/:bookingId/reschedule',
  validate(rescheduleBookingSchema),
  bookingController.rescheduleBooking.bind(bookingController)
);

// Confirm booking
router.post(
  '/:bookingId/confirm',
  bookingController.confirmBooking.bind(bookingController)
);

// Complete booking
router.post(
  '/:bookingId/complete',
  bookingController.completeBooking.bind(bookingController)
);

// Get booking statistics
router.get(
  '/stats/overview',
  bookingController.getBookingStats.bind(bookingController)
);

export default router;
