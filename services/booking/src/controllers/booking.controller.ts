import { Request, Response, NextFunction } from 'express';
import { BookingService } from '../services/booking.service';
import { AppError } from '../utils/errors';
import logger from '../utils/logger';

export class BookingController {
  private bookingService: BookingService;

  constructor() {
    this.bookingService = new BookingService();
  }

  createBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const bookingData = req.body;
      const clientId = (req as any).user.id;

      const booking = await this.bookingService.createBooking(clientId, bookingData);

      logger.info(`Booking created: ${booking.id}`);
      res.status(201).json({ success: true, data: booking });
    } catch (error) {
      next(error);
    }
  };

  getBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user.id;
      const { page = 1, limit = 20, status, startDate, endDate } = req.query;

      const filters = {
        status: status as string,
        startDate: startDate as string,
        endDate: endDate as string
      };

      const bookings = await this.bookingService.getBookings(userId, {
        page: Number(page),
        limit: Number(limit),
        filters
      });

      res.json({ success: true, data: bookings });
    } catch (error) {
      next(error);
    }
  };

  getBookingById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      const booking = await this.bookingService.getBookingById(id, userId);

      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      res.json({ success: true, data: booking });
    } catch (error) {
      next(error);
    }
  };

  updateBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const userId = (req as any).user.id;

      const booking = await this.bookingService.updateBooking(id, userId, updateData);

      logger.info(`Booking updated: ${id}`);
      res.json({ success: true, data: booking });
    } catch (error) {
      next(error);
    }
  };

  cancelBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;
      const { reason } = req.body;

      await this.bookingService.cancelBooking(id, userId, reason);

      logger.info(`Booking cancelled: ${id}`);
      res.json({ success: true, message: 'Booking cancelled successfully' });
    } catch (error) {
      next(error);
    }
  };

  confirmBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      await this.bookingService.confirmBooking(id, userId);

      logger.info(`Booking confirmed: ${id}`);
      res.json({ success: true, message: 'Booking confirmed successfully' });
    } catch (error) {
      next(error);
    }
  };

  completeBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;
      const { notes } = req.body;

      await this.bookingService.completeBooking(id, userId, notes);

      logger.info(`Booking completed: ${id}`);
      res.json({ success: true, message: 'Booking completed successfully' });
    } catch (error) {
      next(error);
    }
  };

  rescheduleBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { scheduledDate, duration } = req.body;
      const userId = (req as any).user.id;

      const booking = await this.bookingService.rescheduleBooking(id, userId, {
        scheduledDate: new Date(scheduledDate),
        duration
      });

      logger.info(`Booking rescheduled: ${id}`);
      res.json({ success: true, data: booking });
    } catch (error) {
      next(error);
    }
  };

  markNoShow = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      await this.bookingService.markNoShow(id, userId);

      logger.info(`Booking marked as no-show: ${id}`);
      res.json({ success: true, message: 'Booking marked as no-show' });
    } catch (error) {
      next(error);
    }
  };

  getBookingTimeline = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = (req as any).user.id;

      const timeline = await this.bookingService.getBookingTimeline(id, userId);

      res.json({ success: true, data: timeline });
    } catch (error) {
      next(error);
    }
  };

  getClientBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { clientId } = req.params;
      const { page = 1, limit = 20, status } = req.query;

      const bookings = await this.bookingService.getClientBookings(clientId, {
        page: Number(page),
        limit: Number(limit),
        status: status as string
      });

      res.json({ success: true, data: bookings });
    } catch (error) {
      next(error);
    }
  };

  getProviderBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { providerId } = req.params;
      const { page = 1, limit = 20, status } = req.query;

      const bookings = await this.bookingService.getProviderBookings(providerId, {
        page: Number(page),
        limit: Number(limit),
        status: status as string
      });

      res.json({ success: true, data: bookings });
    } catch (error) {
      next(error);
    }
  };

  createDispute = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const disputeData = req.body;
      const userId = (req as any).user.id;

      const dispute = await this.bookingService.createDispute(id, userId, disputeData);

      logger.info(`Dispute created for booking: ${id}`);
      res.status(201).json({ success: true, data: dispute });
    } catch (error) {
      next(error);
    }
  };
}
