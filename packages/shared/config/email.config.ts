export interface EmailConfig {
  provider: 'smtp' | 'sendgrid' | 'ses' | 'mailgun';
  from: {
    name: string;
    email: string;
  };
  smtp?: {
    host: string;
    port: number;
    secure: boolean;
    auth: {
      user: string;
      pass: string;
    };
  };
  sendgrid?: {
    apiKey: string;
  };
  ses?: {
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
  };
  mailgun?: {
    apiKey: string;
    domain: string;
  };
  templates?: {
    welcome: string;
    passwordReset: string;
    emailVerification: string;
    bookingConfirmation: string;
    bookingReminder: string;
  };
}

export const emailConfig: EmailConfig = {
  provider: (process.env.EMAIL_PROVIDER as any) || 'smtp',
  from: {
    name: process.env.EMAIL_FROM_NAME || 'Local Service Exchange',
    email: process.env.EMAIL_FROM_ADDRESS || 'noreply@localserviceexchange.com'
  },
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || ''
    }
  },
  sendgrid: {
    apiKey: process.env.SENDGRID_API_KEY || ''
  },
  ses: {
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  },
  mailgun: {
    apiKey: process.env.MAILGUN_API_KEY || '',
    domain: process.env.MAILGUN_DOMAIN || ''
  },
  templates: {
    welcome: 'welcome',
    passwordReset: 'password-reset',
    emailVerification: 'email-verification',
    bookingConfirmation: 'booking-confirmation',
    bookingReminder: 'booking-reminder'
  }
};

export function validateEmailConfig(): void {
  const { provider } = emailConfig;

  switch (provider) {
    case 'smtp':
      if (!emailConfig.smtp?.auth.user || !emailConfig.smtp?.auth.pass) {
        throw new Error('SMTP credentials are required');
      }
      break;
    case 'sendgrid':
      if (!emailConfig.sendgrid?.apiKey) {
        throw new Error('SendGrid API key is required');
      }
      break;
    case 'ses':
      if (!emailConfig.ses?.accessKeyId || !emailConfig.ses?.secretAccessKey) {
        throw new Error('AWS SES credentials are required');
      }
      break;
    case 'mailgun':
      if (!emailConfig.mailgun?.apiKey || !emailConfig.mailgun?.domain) {
        throw new Error('Mailgun credentials are required');
      }
      break;
  }
}
