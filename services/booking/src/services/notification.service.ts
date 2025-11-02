import axios from 'axios';
import { logger } from '../utils/logger';

interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
}

export class NotificationService {
  private notificationServiceUrl: string;

  constructor() {
    this.notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3005';
  }

  async sendBookingCreated(
    userId: string,
    bookingId: string,
    serviceName: string,
    startTime: Date
  ): Promise<void> {
    try {
      await this.sendNotification({
        userId,
        type: 'BOOKING_CREATED',
        title: 'Booking Confirmed',
        message: `Your booking for ${serviceName} has been confirmed for ${startTime.toLocaleString()}`,
        data: { bookingId, serviceName, startTime: startTime.toISOString() },
      });
    } catch (error) {
      logger.error('Failed to send booking created notification:', error);
    }
  }

  async sendBookingCancelled(
    userId: string,
    bookingId: string,
    serviceName: string,
    reason?: string
  ): Promise<void> {
    try {
      await this.sendNotification({
        userId,
        type: 'BOOKING_CANCELLED',
        title: 'Booking Cancelled',
        message: `Your booking for ${serviceName} has been cancelled${reason ? `: ${reason}` : ''}`,
        data: { bookingId, serviceName, reason },
      });
    } catch (error) {
      logger.error('Failed to send booking cancelled notification:', error);
    }
  }

  async sendBookingRescheduled(
    userId: string,
    bookingId: string,
    serviceName: string,
    newStartTime: Date
  ): Promise<void> {
    try {
      await this.sendNotification({
        userId,
        type: 'BOOKING_RESCHEDULED',
        title: 'Booking Rescheduled',
        message: `Your booking for ${serviceName} has been rescheduled to ${newStartTime.toLocaleString()}`,
        data: { bookingId, serviceName, newStartTime: newStartTime.toISOString() },
      });
    } catch (error) {
      logger.error('Failed to send booking rescheduled notification:', error);
    }
  }

  async sendBookingReminder(
    userId: string,
    bookingId: string,
    serviceName: string,
    startTime: Date
  ): Promise<void> {
    try {
      await this.sendNotification({
        userId,
        type: 'BOOKING_REMINDER',
        title: 'Upcoming Booking',
        message: `Reminder: Your booking for ${serviceName} is scheduled for ${startTime.toLocaleString()}`,
        data: { bookingId, serviceName, startTime: startTime.toISOString() },
      });
    } catch (error) {
      logger.error('Failed to send booking reminder notification:', error);
    }
  }

  async sendBookingCompleted(
    userId: string,
    bookingId: string,
    serviceName: string
  ): Promise<void> {
    try {
      await this.sendNotification({
        userId,
        type: 'BOOKING_COMPLETED',
        title: 'Booking Completed',
        message: `Your booking for ${serviceName} has been completed. Please leave a review!`,
        data: { bookingId, serviceName },
      });
    } catch (error) {
      logger.error('Failed to send booking completed notification:', error);
    }
  }

  private async sendNotification(payload: NotificationPayload): Promise<void> {
    try {
      await axios.post(`${this.notificationServiceUrl}/api/notifications`, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 5000,
      });
      logger.info(`Notification sent: ${payload.type} to user ${payload.userId}`);
    } catch (error) {
      logger.error('Failed to send notification:', error);
      throw error;
    }
  }
}

export default new NotificationService();
