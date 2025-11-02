import { PrismaClient, BookingStatus } from '@prisma/client';
import { AppError } from '../utils/errors';
import { CacheService } from './cache.service';
import { EventEmitter } from '../utils/eventEmitter';
import { NotificationService } from './notification.service';
import { PaymentService } from './payment.service';

const prisma = new PrismaClient();

export class BookingService {
  private cacheService: CacheService;
  private eventEmitter: EventEmitter;
  private notificationService: NotificationService;
  private paymentService: PaymentService;

  constructor() {
    this.cacheService = new CacheService();
    this.eventEmitter = new EventEmitter();
    this.notificationService = new NotificationService();
    this.paymentService = new PaymentService();
  }

  async createBooking(clientId: string, bookingData: any): Promise<any> {
    // Validate availability
    const isAvailable = await this.checkAvailability(
      bookingData.providerId,
      new Date(bookingData.scheduledDate),
      bookingData.duration
    );

    if (!isAvailable) {
      throw new AppError('Provider is not available at the requested time', 400);
    }

    // Generate confirmation code
    const confirmationCode = this.generateConfirmationCode();

    // Create booking
    const booking = await prisma.booking.create({
      data: {
        clientId,
        providerId: bookingData.providerId,
        serviceId: bookingData.serviceId,
        scheduledDate: new Date(bookingData.scheduledDate),
        duration: bookingData.duration,
        locationType: bookingData.locationType,
        locationAddress: bookingData.locationAddress,
        latitude: bookingData.latitude,
        longitude: bookingData.longitude,
        basePrice: bookingData.basePrice,
        discountAmount: bookingData.discountAmount || 0,
        timeCredits: bookingData.timeCredits || 0,
        totalAmount: bookingData.totalAmount,
        currency: bookingData.currency || 'USD',
        notes: bookingData.notes,
        confirmationCode,
        status: BookingStatus.PENDING
      },
      include: {
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        provider: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        service: true
      }
    });

    // Send notifications
    await this.notificationService.sendBookingCreatedNotification(booking);

    // Emit event
    this.eventEmitter.emit('booking.created', { bookingId: booking.id });

    return booking;
  }

  async getBookings(userId: string, options: any): Promise<any> {
    const { page, limit, filters } = options;
    const skip = (page - 1) * limit;

    const where: any = {
      OR: [
        { clientId: userId },
        { providerId: userId }
      ]
    };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.startDate && filters.endDate) {
      where.scheduledDate = {
        gte: new Date(filters.startDate),
        lte: new Date(filters.endDate)
      };
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          client: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          provider: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          service: true
        },
        orderBy: { scheduledDate: 'desc' },
        skip,
        take: limit
      }),
      prisma.booking.count({ where })
    ]);

    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getBookingById(bookingId: string, userId: string): Promise<any> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        OR: [
          { clientId: userId },
          { providerId: userId }
        ]
      },
      include: {
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phoneNumber: true
          }
        },
        provider: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phoneNumber: true
          }
        },
        service: true,
        payments: true,
        escrow: true,
        reviews: true
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    return booking;
  }

  async updateBooking(bookingId: string, userId: string, updateData: any): Promise<any> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        OR: [
          { clientId: userId },
          { providerId: userId }
        ]
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new AppError('Only pending bookings can be updated', 400);
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: updateData,
      include: {
        client: true,
        provider: true,
        service: true
      }
    });

    this.eventEmitter.emit('booking.updated', { bookingId });

    return updatedBooking;
  }

  async cancelBooking(bookingId: string, userId: string, reason?: string): Promise<void> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        OR: [
          { clientId: userId },
          { providerId: userId }
        ]
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.status === BookingStatus.COMPLETED || booking.status === BookingStatus.CANCELLED) {
      throw new AppError('Booking cannot be cancelled', 400);
    }

    // Calculate cancellation fee if applicable
    const hoursUntilBooking = (booking.scheduledDate.getTime() - Date.now()) / (1000 * 60 * 60);
    let cancellationFee = 0;

    if (hoursUntilBooking < 24) {
      cancellationFee = Number(booking.totalAmount) * 0.25;
    }

    await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.CANCELLED,
        cancelledAt: new Date(),
        notes: reason ? `${booking.notes || ''}\nCancellation reason: ${reason}` : booking.notes
      }
    });

    // Process refund if payment was made
    if (booking.paymentStatus === 'PAID') {
      await this.paymentService.processRefund(bookingId, cancellationFee);
    }

    // Send notifications
    await this.notificationService.sendBookingCancelledNotification(booking, userId);

    this.eventEmitter.emit('booking.cancelled', { bookingId, userId, reason });
  }

  async confirmBooking(bookingId: string, userId: string): Promise<void> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        providerId: userId
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new AppError('Only pending bookings can be confirmed', 400);
    }

    await prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CONFIRMED }
    });

    await this.notificationService.sendBookingConfirmedNotification(booking);

    this.eventEmitter.emit('booking.confirmed', { bookingId });
  }

  async completeBooking(bookingId: string, userId: string, notes?: string): Promise<void> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        providerId: userId
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.status !== BookingStatus.IN_PROGRESS && booking.status !== BookingStatus.CONFIRMED) {
      throw new AppError('Booking cannot be completed', 400);
    }

    await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.COMPLETED,
        completedAt: new Date(),
        notes: notes ? `${booking.notes || ''}\nCompletion notes: ${notes}` : booking.notes
      }
    });

    // Release escrow if applicable
    if (booking.paymentStatus === 'PAID') {
      await this.paymentService.releaseEscrow(bookingId);
    }

    await this.notificationService.sendBookingCompletedNotification(booking);

    this.eventEmitter.emit('booking.completed', { bookingId });
  }

  async rescheduleBooking(bookingId: string, userId: string, rescheduleData: any): Promise<any> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        OR: [
          { clientId: userId },
          { providerId: userId }
        ]
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.status === BookingStatus.COMPLETED || booking.status === BookingStatus.CANCELLED) {
      throw new AppError('Booking cannot be rescheduled', 400);
    }

    // Check new availability
    const isAvailable = await this.checkAvailability(
      booking.providerId,
      rescheduleData.scheduledDate,
      rescheduleData.duration || booking.duration
    );

    if (!isAvailable) {
      throw new AppError('Provider is not available at the requested time', 400);
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        scheduledDate: rescheduleData.scheduledDate,
        duration: rescheduleData.duration || booking.duration
      },
      include: {
        client: true,
        provider: true,
        service: true
      }
    });

    await this.notificationService.sendBookingRescheduledNotification(updatedBooking);

    this.eventEmitter.emit('booking.rescheduled', { bookingId });

    return updatedBooking;
  }

  async markNoShow(bookingId: string, userId: string): Promise<void> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        providerId: userId
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    await prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.NO_SHOW }
    });

    await this.notificationService.sendNoShowNotification(booking);

    this.eventEmitter.emit('booking.no_show', { bookingId });
  }

  async getBookingTimeline(bookingId: string, userId: string): Promise<any[]> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        OR: [
          { clientId: userId },
          { providerId: userId }
        ]
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    const timeline = [
      {
        event: 'created',
        timestamp: booking.createdAt,
        description: 'Booking created'
      }
    ];

    if (booking.status === BookingStatus.CONFIRMED) {
      timeline.push({
        event: 'confirmed',
        timestamp: booking.updatedAt,
        description: 'Booking confirmed by provider'
      });
    }

    if (booking.completedAt) {
      timeline.push({
        event: 'completed',
        timestamp: booking.completedAt,
        description: 'Service completed'
      });
    }

    if (booking.cancelledAt) {
      timeline.push({
        event: 'cancelled',
        timestamp: booking.cancelledAt,
        description: 'Booking cancelled'
      });
    }

    return timeline.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  async getClientBookings(clientId: string, options: any): Promise<any> {
    const { page, limit, status } = options;
    const skip = (page - 1) * limit;

    const where: any = { clientId };
    if (status) {
      where.status = status;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          provider: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          service: true
        },
        orderBy: { scheduledDate: 'desc' },
        skip,
        take: limit
      }),
      prisma.booking.count({ where })
    ]);

    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getProviderBookings(providerId: string, options: any): Promise<any> {
    const { page, limit, status } = options;
    const skip = (page - 1) * limit;

    const where: any = { providerId };
    if (status) {
      where.status = status;
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          client: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          service: true
        },
        orderBy: { scheduledDate: 'desc' },
        skip,
        take: limit
      }),
      prisma.booking.count({ where })
    ]);

    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async createDispute(bookingId: string, userId: string, disputeData: any): Promise<any> {
    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        OR: [
          { clientId: userId },
          { providerId: userId }
        ]
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    const againstUserId = booking.clientId === userId ? booking.providerId : booking.clientId;

    const dispute = await prisma.dispute.create({
      data: {
        bookingId,
        raisedById: userId,
        againstUserId,
        category: disputeData.category,
        description: disputeData.description,
        evidence: disputeData.evidence || [],
        desiredOutcome: disputeData.desiredOutcome
      }
    });

    await prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.DISPUTED }
    });

    await this.notificationService.sendDisputeCreatedNotification(dispute);

    this.eventEmitter.emit('dispute.created', { disputeId: dispute.id, bookingId });

    return dispute;
  }

  private async checkAvailability(providerId: string, date: Date, duration: number): Promise<boolean> {
    const endTime = new Date(date.getTime() + duration * 60000);

    const conflictingBookings = await prisma.booking.findMany({
      where: {
        providerId,
        status: {
          in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS]
        },
        OR: [
          {
            AND: [
              { scheduledDate: { lte: date } },
              { scheduledDate: { gte: endTime } }
            ]
          },
          {
            AND: [
              { scheduledDate: { gte: date } },
              { scheduledDate: { lte: endTime } }
            ]
          }
        ]
      }
    });

    return conflictingBookings.length === 0;
  }

  private generateConfirmationCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }
}
