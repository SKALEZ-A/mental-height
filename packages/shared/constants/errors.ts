export const ERROR_CODES = {
  // Authentication errors (1000-1099)
  INVALID_CREDENTIALS: { code: 1000, message: 'Invalid email or password' },
  TOKEN_EXPIRED: { code: 1001, message: 'Authentication token has expired' },
  TOKEN_INVALID: { code: 1002, message: 'Invalid authentication token' },
  UNAUTHORIZED: { code: 1003, message: 'Unauthorized access' },
  FORBIDDEN: { code: 1004, message: 'Access forbidden' },
  EMAIL_NOT_VERIFIED: { code: 1005, message: 'Email not verified' },
  ACCOUNT_SUSPENDED: { code: 1006, message: 'Account has been suspended' },
  ACCOUNT_DELETED: { code: 1007, message: 'Account has been deleted' },

  // Validation errors (1100-1199)
  VALIDATION_ERROR: { code: 1100, message: 'Validation error' },
  INVALID_EMAIL: { code: 1101, message: 'Invalid email format' },
  INVALID_PHONE: { code: 1102, message: 'Invalid phone number' },
  INVALID_PASSWORD: { code: 1103, message: 'Password does not meet requirements' },
  INVALID_DATE: { code: 1104, message: 'Invalid date format' },
  INVALID_COORDINATES: { code: 1105, message: 'Invalid coordinates' },

  // User errors (1200-1299)
  USER_NOT_FOUND: { code: 1200, message: 'User not found' },
  USER_ALREADY_EXISTS: { code: 1201, message: 'User already exists' },
  PROFILE_INCOMPLETE: { code: 1202, message: 'Profile is incomplete' },

  // Service errors (1300-1399)
  SERVICE_NOT_FOUND: { code: 1300, message: 'Service not found' },
  SERVICE_UNAVAILABLE: { code: 1301, message: 'Service is unavailable' },
  SERVICE_INACTIVE: { code: 1302, message: 'Service is inactive' },

  // Booking errors (1400-1499)
  BOOKING_NOT_FOUND: { code: 1400, message: 'Booking not found' },
  BOOKING_CONFLICT: { code: 1401, message: 'Booking time conflict' },
  BOOKING_CANCELLED: { code: 1402, message: 'Booking has been cancelled' },
  BOOKING_COMPLETED: { code: 1403, message: 'Booking already completed' },
  INVALID_BOOKING_TIME: { code: 1404, message: 'Invalid booking time' },

  // Payment errors (1500-1599)
  PAYMENT_FAILED: { code: 1500, message: 'Payment processing failed' },
  PAYMENT_DECLINED: { code: 1501, message: 'Payment was declined' },
  INSUFFICIENT_FUNDS: { code: 1502, message: 'Insufficient funds' },
  INVALID_PAYMENT_METHOD: { code: 1503, message: 'Invalid payment method' },
  REFUND_FAILED: { code: 1504, message: 'Refund processing failed' },

  // Review errors (1600-1699)
  REVIEW_NOT_FOUND: { code: 1600, message: 'Review not found' },
  DUPLICATE_REVIEW: { code: 1601, message: 'Review already exists' },
  REVIEW_NOT_ALLOWED: { code: 1602, message: 'Not allowed to review' },

  // Message errors (1700-1799)
  MESSAGE_NOT_FOUND: { code: 1700, message: 'Message not found' },
  CONVERSATION_NOT_FOUND: { code: 1701, message: 'Conversation not found' },
  MESSAGE_SEND_FAILED: { code: 1702, message: 'Failed to send message' },

  // System errors (1900-1999)
  INTERNAL_ERROR: { code: 1900, message: 'Internal server error' },
  DATABASE_ERROR: { code: 1901, message: 'Database error' },
  NETWORK_ERROR: { code: 1902, message: 'Network error' },
  SERVICE_UNAVAILABLE_ERROR: { code: 1903, message: 'Service temporarily unavailable' },
  RATE_LIMIT_EXCEEDED: { code: 1904, message: 'Rate limit exceeded' },
};

export type ErrorCode = keyof typeof ERROR_CODES;
