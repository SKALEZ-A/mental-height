# Local Service Exchange Network

A comprehensive microservices-based platform for connecting local service providers with customers.

## Architecture

This project follows a microservices architecture with the following services:

- **Auth Service**: Handles authentication, authorization, OAuth, 2FA, and session management
- **User Service**: Manages user profiles, portfolios, and user-related operations
- **Service Management**: Handles service listings, search, recommendations, and geolocation
- **Booking Service**: Manages booking creation, availability, and scheduling
- **Payment Service**: Processes payments via Stripe, PayPal, and cryptocurrency
- **Messaging Service**: Real-time messaging with encryption and translation
- **Notification Service**: Multi-channel notifications (email, SMS, push, in-app)
- **Review Service**: Manages reviews, ratings, and feedback
- **Analytics Service**: Tracks metrics, generates reports, and provides insights
- **Admin Service**: Administrative dashboard and system management

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis
- **Message Queue**: Bull (Redis-based)
- **API**: RESTful APIs with Express.js
- **Real-time**: Socket.IO for WebSocket connections
- **File Storage**: AWS S3
- **Email**: Nodemailer with SMTP
- **SMS**: Twilio
- **Payment**: Stripe, PayPal, Crypto integrations

## Project Structure

```
├── packages/
│   ├── database/          # Prisma schema and migrations
│   ├── types/             # Shared TypeScript types
│   └── shared/            # Shared utilities and middleware
│       ├── constants/     # Configuration constants
│       ├── middleware/    # Express middleware
│       ├── utils/         # Utility functions
│       └── validators/    # Request validators
├── services/
│   ├── admin/             # Admin service
│   ├── analytics/         # Analytics service
│   ├── auth/              # Authentication service
│   ├── booking/           # Booking service
│   ├── messaging/         # Messaging service
│   ├── notification/      # Notification service
│   ├── payment/           # Payment service
│   ├── review/            # Review service
│   ├── service-management/# Service management
│   └── user/              # User service
└── docker-compose.yml     # Docker services configuration
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Docker (optional)

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   ```

4. Run database migrations:
   ```bash
   npm run db:migrate
   ```

5. Start services:
   ```bash
   npm run dev
   ```

## Environment Variables

See `.env.example` for required environment variables.

## API Documentation

Each service exposes its own API endpoints. See individual service README files for detailed API documentation.

## Development

- Run all services: `npm run dev`
- Run specific service: `npm run dev:auth`
- Run tests: `npm test`
- Build: `npm run build`
- Lint: `npm run lint`

## Deployment

Services can be deployed individually or as a monorepo using Docker containers.

## License

MIT
# mental-height
