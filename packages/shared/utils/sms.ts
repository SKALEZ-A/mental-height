import twilio from 'twilio';

export interface SMSConfig {
  accountSid: string;
  authToken: string;
  fromNumber: string;
}

export interface SMSMessage {
  to: string;
  body: string;
  mediaUrl?: string[];
}

export interface SMSResponse {
  success: boolean;
  messageId?: string;
  error?: string;
}

export class SMSService {
  private client: twilio.Twilio;
  private fromNumber: string;

  constructor(config: SMSConfig) {
    this.client = twilio(config.accountSid, config.authToken);
    this.fromNumber = config.fromNumber;
  }

  async sendSMS(message: SMSMessage): Promise<SMSResponse> {
    try {
      const result = await this.client.messages.create({
        body: message.body,
        from: this.fromNumber,
        to: message.to,
        mediaUrl: message.mediaUrl,
      });

      return {
        success: true,
        messageId: result.sid,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async sendBulkSMS(messages: SMSMessage[]): Promise<SMSResponse[]> {
    const promises = messages.map(message => this.sendSMS(message));
    return Promise.all(promises);
  }

  async sendVerificationCode(phoneNumber: string, code: string): Promise<SMSResponse> {
    return this.sendSMS({
      to: phoneNumber,
      body: `Your verification code is: ${code}. This code will expire in 10 minutes.`,
    });
  }

  async sendPasswordReset(phoneNumber: string, resetLink: string): Promise<SMSResponse> {
    return this.sendSMS({
      to: phoneNumber,
      body: `Reset your password using this link: ${resetLink}. This link will expire in 1 hour.`,
    });
  }

  async sendBookingConfirmation(phoneNumber: string, bookingDetails: any): Promise<SMSResponse> {
    const message = `Booking confirmed! Service: ${bookingDetails.serviceName}, Date: ${bookingDetails.date}, Time: ${bookingDetails.time}`;
    return this.sendSMS({
      to: phoneNumber,
      body: message,
    });
  }

  async sendBookingReminder(phoneNumber: string, bookingDetails: any): Promise<SMSResponse> {
    const message = `Reminder: You have a booking tomorrow for ${bookingDetails.serviceName} at ${bookingDetails.time}`;
    return this.sendSMS({
      to: phoneNumber,
      body: message,
    });
  }

  async sendPaymentConfirmation(phoneNumber: string, amount: number, currency: string): Promise<SMSResponse> {
    const message = `Payment of ${currency} ${amount} received successfully. Thank you!`;
    return this.sendSMS({
      to: phoneNumber,
      body: message,
    });
  }

  async getMessageStatus(messageId: string): Promise<any> {
    try {
      const message = await this.client.messages(messageId).fetch();
      return {
        success: true,
        status: message.status,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async validatePhoneNumber(phoneNumber: string): Promise<boolean> {
    try {
      const lookup = await this.client.lookups.v1.phoneNumbers(phoneNumber).fetch();
      return !!lookup.phoneNumber;
    } catch (error) {
      return false;
    }
  }

  formatPhoneNumber(phoneNumber: string, countryCode: string = '+1'): string {
    const cleaned = phoneNumber.replace(/\D/g, '');
    if (cleaned.startsWith(countryCode.replace('+', ''))) {
      return `+${cleaned}`;
    }
    return `${countryCode}${cleaned}`;
  }
}

export const createSMSService = (config: SMSConfig): SMSService => {
  return new SMSService(config);
};

export const generateVerificationCode = (length: number = 6): string => {
  const digits = '0123456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += digits[Math.floor(Math.random() * digits.length)];
  }
  return code;
};

export const isValidPhoneNumber = (phoneNumber: string): boolean => {
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(phoneNumber.replace(/\s/g, ''));
};

export default SMSService;
