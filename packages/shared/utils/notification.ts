import { emailService } from './email';
import { smsService } from './sms';
import { webSocketManager } from './websocket';

export enum NotificationType {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
  IN_APP = 'in_app',
}

export interface NotificationPayload {
  userId: string;
  type: NotificationType[];
  title: string;
  message: string;
  data?: Record<string, any>;
  email?: string;
  phone?: string;
}

export class NotificationManager {
  async send(payload: NotificationPayload): Promise<void> {
    const promises: Promise<void>[] = [];

    for (const type of payload.type) {
      switch (type) {
        case NotificationType.EMAIL:
          if (payload.email) {
            promises.push(this.sendEmail(payload));
          }
          break;
        case NotificationType.SMS:
          if (payload.phone) {
            promises.push(this.sendSMS(payload));
          }
          break;
        case NotificationType.IN_APP:
          promises.push(this.sendInApp(payload));
          break;
        case NotificationType.PUSH:
          promises.push(this.sendPush(payload));
          break;
      }
    }

    await Promise.allSettled(promises);
  }

  private async sendEmail(payload: NotificationPayload): Promise<void> {
    await emailService.sendEmail({
      to: payload.email!,
      subject: payload.title,
      html: payload.message,
    });
  }

  private async sendSMS(payload: NotificationPayload): Promise<void> {
    await smsService.sendSMS({
      to: payload.phone!,
      message: `${payload.title}: ${payload.message}`,
    });
  }

  private async sendInApp(payload: NotificationPayload): Promise<void> {
    webSocketManager.emitToUser(payload.userId, 'notification', {
      title: payload.title,
      message: payload.message,
      data: payload.data,
      timestamp: new Date(),
    });
  }

  private async sendPush(payload: NotificationPayload): Promise<void> {
    console.log('Push notification not implemented yet');
  }

  async sendBulk(payloads: NotificationPayload[]): Promise<void> {
    const promises = payloads.map(payload => this.send(payload));
    await Promise.allSettled(promises);
  }
}

export const notificationManager = new NotificationManager();
