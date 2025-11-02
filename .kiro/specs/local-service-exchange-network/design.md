# Design Document: Local Service Exchange Network

## Overview

The Local Service Exchange Network is a comprehensive, enterprise-grade peer-to-peer service marketplace built on a modern microservices architecture. The platform integrates blockchain technology for reputation management, AI/ML for intelligent matching, real-time communication, and a sophisticated time-banking system. This design emphasizes scalability, security, and extensibility to support millions of users across multiple geographic regions.

### Design Principles

1. **Microservices Architecture**: Loosely coupled services for independent scaling and deployment
2. **API-First Design**: All functionality exposed through well-documented REST and GraphQL APIs
3. **Event-Driven Communication**: Asynchronous messaging for real-time updates and system resilience
4. **Blockchain Integration**: Immutable reputation records and smart contract-based escrow
5. **AI/ML Powered**: Intelligent matching, fraud detection, and personalized recommendations
6. **Mobile-First**: Native mobile apps with offline capabilities and optimized performance
7. **Security by Design**: End-to-end encryption, OAuth 2.0, and PCI DSS compliance
8. **Horizontal Scalability**: Auto-scaling infrastructure to handle peak loads
9. **Data Privacy**: GDPR and CCPA compliant with user data control
10. **Observability**: Comprehensive logging, monitoring, and alerting

## Architecture

### High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Web App    │  │   iOS App    │  │  Android App │          │
│  │  (Next.js)   │  │(React Native)│  │(React Native)│          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      CDN & Load Balancer                         │
│                    (CloudFront / Nginx)                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       API Gateway Layer                          │
│              (Kong / AWS API Gateway)                            │
│  • Authentication  • Rate Limiting  • Request Routing            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Microservices Layer                           │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │Auth Service  │ │User Service  │ │Service Mgmt  │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │Matching AI   │ │Payment Svc   │ │Escrow Service│            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │Reputation    │ │Time Banking  │ │Communication │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │Booking Svc   │ │Review Service│ │Notification  │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Message Queue Layer                         │
│              (RabbitMQ / Apache Kafka)                           │
│  • Event Streaming  • Async Processing  • Service Decoupling    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       Data Layer                                 │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │ PostgreSQL   │ │   MongoDB    │ │ Elasticsearch│            │
│  │  (Primary)   │ │  (Logs/Docs) │ │   (Search)   │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │    Redis     │ │    Neo4j     │ │     S3       │            │
│  │   (Cache)    │ │   (Graph)    │ │   (Files)    │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Blockchain Layer                              │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │  Ethereum/   │ │Smart Contract│ │     IPFS     │            │
│  │   Polygon    │ │   (Solidity) │ │  (Storage)   │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    AI/ML Services Layer                          │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │Matching Model│ │Fraud Detection│ │Recommendation│            │
│  │ (TensorFlow) │ │   (PyTorch)  │ │    Engine    │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  External Integrations                           │
│  • Stripe/PayPal  • Twilio  • SendGrid  • Google Maps           │
│  • Background Check APIs  • Insurance Verification               │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack

#### Frontend
- **Web Application**: Next.js 14+ (React 18+, TypeScript)
- **Mobile Apps**: React Native 0.72+ (iOS & Android)
- **State Management**: Redux Toolkit with RTK Query
- **UI Framework**: Tailwind CSS + shadcn/ui components
- **Maps**: Mapbox GL JS
- **Real-time**: Socket.io-client
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts / Chart.js
- **Calendar**: React Big Calendar
- **Payment UI**: Stripe Elements / PayPal SDK

#### Backend Services
- **Runtime**: Node.js 20+ with Express.js / Fastify
- **Language**: TypeScript
- **API Styles**: REST + GraphQL (Apollo Server)
- **ORM**: Prisma (PostgreSQL) + Mongoose (MongoDB)
- **Authentication**: Passport.js + JWT + OAuth 2.0
- **Validation**: Zod / Joi
- **Testing**: Jest + Supertest
- **Documentation**: Swagger/OpenAPI 3.0

#### Databases
- **Primary Database**: PostgreSQL 15+ (ACID transactions)
- **Document Store**: MongoDB 6+ (logs, analytics)
- **Search Engine**: Elasticsearch 8+
- **Cache**: Redis 7+ (sessions, rate limiting)
- **Graph Database**: Neo4j 5+ (recommendations)
- **Time-Series**: TimescaleDB (metrics)

#### Blockchain
- **Network**: Polygon (Ethereum L2) for lower gas fees
- **Smart Contracts**: Solidity 0.8+
- **Web3 Libraries**: Ethers.js 6+, Web3.js
- **Wallet Integration**: MetaMask, WalletConnect
- **Storage**: IPFS for decentralized file storage
- **Indexing**: The Graph Protocol

#### AI/ML
- **Framework**: TensorFlow 2.x, PyTorch 2.x
- **NLP**: OpenAI GPT-4 API, spaCy
- **Serving**: TensorFlow Serving, FastAPI
- **Training**: Python 3.11+, Jupyter Notebooks
- **Feature Store**: Feast
- **Model Registry**: MLflow

#### Infrastructure
- **Cloud Provider**: AWS (primary) / GCP (backup)
- **Containers**: Docker, Kubernetes (EKS)
- **CI/CD**: GitHub Actions, ArgoCD
- **Monitoring**: Prometheus, Grafana, Datadog
- **Logging**: ELK Stack (Elasticsearch, Logstash, Kibana)
- **Tracing**: Jaeger, OpenTelemetry
- **CDN**: CloudFront
- **DNS**: Route 53
- **Secrets**: AWS Secrets Manager / HashiCorp Vault

#### Message Queue
- **Primary**: Apache Kafka (event streaming)
- **Secondary**: RabbitMQ (task queues)
- **Real-time**: Socket.io, WebSockets

#### Security
- **Authentication**: OAuth 2.0, JWT, Web3 signatures
- **Encryption**: TLS 1.3, AES-256
- **Secrets**: AWS Secrets Manager
- **WAF**: AWS WAF, Cloudflare
- **DDoS Protection**: Cloudflare
- **Vulnerability Scanning**: Snyk, OWASP ZAP

## Components and Interfaces

### 1. Authentication Service

**Responsibilities:**
- User registration and login
- JWT token generation and validation
- OAuth 2.0 integration (Google, Facebook)
- Web3 wallet authentication
- Two-factor authentication (2FA)
- Password reset and recovery
- Session management

**API Endpoints:**
```typescript
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh-token
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/verify-email
POST   /api/v1/auth/2fa/enable
POST   /api/v1/auth/2fa/verify
GET    /api/v1/auth/oauth/:provider
POST   /api/v1/auth/web3/challenge
POST   /api/v1/auth/web3/verify
```

**Data Models:**
```typescript
interface User {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  accountType: 'client' | 'provider' | 'business' | 'admin';
  emailVerified: boolean;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
  web3Address?: string;
  oauthProviders: OAuthProvider[];
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date;
  status: 'active' | 'suspended' | 'deleted';
}

interface Session {
  id: string;
  userId: string;
  token: string;
  refreshToken: string;
  expiresAt: Date;
  deviceInfo: DeviceInfo;
  ipAddress: string;
  createdAt: Date;
}

interface OAuthProvider {
  provider: 'google' | 'facebook' | 'apple';
  providerId: string;
  email: string;
  connectedAt: Date;
}
```

**Dependencies:**
- Redis (session storage)
- PostgreSQL (user data)
- Email service (verification)
- SMS service (2FA)

### 2. User Service

**Responsibilities:**
- User profile management
- Service provider profiles
- Client profiles
- Business account management
- Profile verification
- Portfolio management
- Skill and certification tracking
- User preferences and settings

**API Endpoints:**
```typescript
GET    /api/v1/users/:id
PUT    /api/v1/users/:id
DELETE /api/v1/users/:id
GET    /api/v1/users/:id/profile
PUT    /api/v1/users/:id/profile
POST   /api/v1/users/:id/portfolio
GET    /api/v1/users/:id/portfolio
DELETE /api/v1/users/:id/portfolio/:itemId
POST   /api/v1/users/:id/certifications
GET    /api/v1/users/:id/certifications
POST   /api/v1/users/:id/verification
GET    /api/v1/users/:id/verification-status
PUT    /api/v1/users/:id/availability
GET    /api/v1/users/:id/availability
POST   /api/v1/users/:id/skills
GET    /api/v1/users/:id/skills
PUT    /api/v1/users/:id/preferences
GET    /api/v1/users/:id/preferences
```

**Data Models:**
```typescript
interface ServiceProviderProfile {
  userId: string;
  bio: string;
  tagline: string;
  serviceCategories: string[];
  hourlyRate: number;
  currency: string;
  serviceRadius: number; // miles
  yearsOfExperience: number;
  languages: string[];
  availability: AvailabilitySchedule;
  responseTime: number; // average in minutes
  completionRate: number; // percentage
  acceptsTimeCredits: boolean;
  insuranceVerified: boolean;
  backgroundCheckVerified: boolean;
  businessLicense?: string;
  taxId?: string;
  portfolioItems: PortfolioItem[];
  skills: Skill[];
  certifications: Certification[];
  createdAt: Date;
  updatedAt: Date;
}

interface ClientProfile {
  userId: string;
  preferredCategories: string[];
  savedProviders: string[];
  preferredPaymentMethod: string;
  notificationPreferences: NotificationPreferences;
  createdAt: Date;
  updatedAt: Date;
}

interface BusinessAccount {
  id: string;
  userId: string; // owner
  businessName: string;
  businessType: string;
  taxId: string;
  address: Address;
  teamMembers: TeamMember[];
  branding: BrandingConfig;
  subscriptionTier: 'basic' | 'professional' | 'enterprise';
  createdAt: Date;
  updatedAt: Date;
}

interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  category: string;
  images: string[];
  videos: string[];
  completionDate: Date;
  clientTestimonial?: string;
  featured: boolean;
}

interface Skill {
  id: string;
  name: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  yearsOfExperience: number;
  verified: boolean;
  verificationDate?: Date;
  endorsements: number;
}

interface Certification {
  id: string;
  name: string;
  issuingOrganization: string;
  issueDate: Date;
  expiryDate?: Date;
  credentialId: string;
  credentialUrl?: string;
  verified: boolean;
  documentUrl: string;
}

interface AvailabilitySchedule {
  timezone: string;
  recurringSchedule: WeeklySchedule;
  exceptions: DateException[];
  blackoutDates: Date[];
}
```

**Dependencies:**
- PostgreSQL (user data)
- S3 (portfolio files)
- Elasticsearch (user search)

### 3. Service Management Service

**Responsibilities:**
- Service listing creation and management
- Service categories and taxonomy
- Service search and filtering
- Service request posting
- Bidding system
- Service packages and subscriptions

**API Endpoints:**
```typescript
POST   /api/v1/services
GET    /api/v1/services
GET    /api/v1/services/:id
PUT    /api/v1/services/:id
DELETE /api/v1/services/:id
GET    /api/v1/services/search
GET    /api/v1/services/categories
POST   /api/v1/service-requests
GET    /api/v1/service-requests
GET    /api/v1/service-requests/:id
PUT    /api/v1/service-requests/:id
DELETE /api/v1/service-requests/:id
POST   /api/v1/service-requests/:id/bids
GET    /api/v1/service-requests/:id/bids
PUT    /api/v1/service-requests/:id/bids/:bidId
POST   /api/v1/service-requests/:id/accept-bid
GET    /api/v1/service-packages
POST   /api/v1/service-packages
```

**Data Models:**
```typescript
interface Service {
  id: string;
  providerId: string;
  title: string;
  description: string;
  category: string;
  subcategory: string;
  tags: string[];
  pricing: PricingModel;
  duration: number; // minutes
  location: ServiceLocation;
  availability: AvailabilityConfig;
  requirements: string[];
  images: string[];
  videos: string[];
  featured: boolean;
  active: boolean;
  viewCount: number;
  bookingCount: number;
  createdAt: Date;
  updatedAt: Date;
}

interface PricingModel {
  type: 'hourly' | 'fixed' | 'package' | 'subscription';
  basePrice: number;
  currency: string;
  timeCreditsAccepted: boolean;
  timeCreditsRate?: number;
  discounts: Discount[];
}

interface ServiceRequest {
  id: string;
  clientId: string;
  title: string;
  description: string;
  category: string;
  location: Location;
  budget: BudgetRange;
  preferredDates: DateRange[];
  urgency: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'bidding' | 'accepted' | 'completed' | 'cancelled';
  bids: Bid[];
  attachments: string[];
  createdAt: Date;
  expiresAt: Date;
}

interface Bid {
  id: string;
  serviceRequestId: string;
  providerId: string;
  proposedPrice: number;
  currency: string;
  estimatedDuration: number;
  availableDates: Date[];
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  createdAt: Date;
  expiresAt: Date;
}

interface ServicePackage {
  id: string;
  providerId: string;
  name: string;
  description: string;
  services: string[]; // service IDs
  totalPrice: number;
  discountPercentage: number;
  validity: number; // days
  maxUses: number;
  active: boolean;
}
```

**Dependencies:**
- PostgreSQL (service data)
- Elasticsearch (service search)
- Redis (caching)
- S3 (media files)

### 4. AI Matching Service

**Responsibilities:**
- Service provider matching algorithm
- Personalized recommendations
- Demand forecasting
- Quality prediction
- Price optimization

**API Endpoints:**
```typescript
POST   /api/v1/matching/find-providers
POST   /api/v1/matching/recommend-services
GET    /api/v1/matching/compatibility/:providerId/:requestId
POST   /api/v1/matching/predict-quality
POST   /api/v1/matching/optimize-price
GET    /api/v1/matching/demand-forecast
```

**Matching Algorithm:**
```typescript
interface MatchingRequest {
  serviceRequestId: string;
  clientId: string;
  category: string;
  location: Location;
  budget: BudgetRange;
  preferredDates: DateRange[];
  requirements: string[];
  preferences: ClientPreferences;
}

interface MatchScore {
  providerId: string;
  overallScore: number; // 0-100
  factors: {
    locationScore: number;
    skillScore: number;
    availabilityScore: number;
    priceScore: number;
    reputationScore: number;
    experienceScore: number;
    responseTimeScore: number;
  };
  reasoning: string;
  estimatedPrice: number;
  confidence: number;
}

// Matching Algorithm Implementation
class MatchingEngine {
  calculateMatch(request: MatchingRequest, provider: ServiceProvider): MatchScore {
    const locationScore = this.calculateLocationScore(request.location, provider.location);
    const skillScore = this.calculateSkillScore(request.requirements, provider.skills);
    const availabilityScore = this.calculateAvailabilityScore(request.preferredDates, provider.availability);
    const priceScore = this.calculatePriceScore(request.budget, provider.hourlyRate);
    const reputationScore = provider.reputationScore;
    const experienceScore = this.calculateExperienceScore(provider.yearsOfExperience, request.category);
    const responseTimeScore = this.calculateResponseTimeScore(provider.averageResponseTime);
    
    const weights = {
      location: 0.20,
      skill: 0.25,
      availability: 0.15,
      price: 0.15,
      reputation: 0.15,
      experience: 0.05,
      responseTime: 0.05
    };
    
    const overallScore = 
      locationScore * weights.location +
      skillScore * weights.skill +
      availabilityScore * weights.availability +
      priceScore * weights.price +
      reputationScore * weights.reputation +
      experienceScore * weights.experience +
      responseTimeScore * weights.responseTime;
    
    return {
      providerId: provider.id,
      overallScore,
      factors: {
        locationScore,
        skillScore,
        availabilityScore,
        priceScore,
        reputationScore,
        experienceScore,
        responseTimeScore
      },
      reasoning: this.generateReasoning(overallScore, factors),
      estimatedPrice: this.estimatePrice(provider, request),
      confidence: this.calculateConfidence(provider, request)
    };
  }
}
```

**ML Models:**
- Collaborative Filtering for recommendations
- Content-Based Filtering for service matching
- Neural Network for quality prediction
- Time Series forecasting for demand prediction

**Dependencies:**
- TensorFlow Serving
- Neo4j (relationship graph)
- PostgreSQL (historical data)
- Redis (model cache)

### 5. Payment Service

**Responsibilities:**
- Payment processing (credit card, bank transfer, crypto)
- Payment method management
- Transaction history
- Refund processing
- Invoice generation
- Payment splitting
- Subscription billing

**API Endpoints:**
```typescript
POST   /api/v1/payments/process
POST   /api/v1/payments/methods
GET    /api/v1/payments/methods
DELETE /api/v1/payments/methods/:id
GET    /api/v1/payments/transactions
GET    /api/v1/payments/transactions/:id
POST   /api/v1/payments/refund
POST   /api/v1/payments/split
GET    /api/v1/payments/invoices
GET    /api/v1/payments/invoices/:id
POST   /api/v1/payments/subscriptions
GET    /api/v1/payments/subscriptions
PUT    /api/v1/payments/subscriptions/:id
DELETE /api/v1/payments/subscriptions/:id
```

**Data Models:**
```typescript
interface Payment {
  id: string;
  bookingId: string;
  payerId: string;
  payeeId: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  transactionId: string;
  processorResponse: any;
  fees: PaymentFees;
  metadata: Record<string, any>;
  createdAt: Date;
  completedAt?: Date;
}

interface PaymentMethod {
  id: string;
  userId: string;
  type: 'credit_card' | 'debit_card' | 'bank_account' | 'paypal' | 'crypto';
  provider: 'stripe' | 'paypal' | 'coinbase';
  last4: string;
  expiryMonth?: number;
  expiryYear?: number;
  brand?: string;
  isDefault: boolean;
  verified: boolean;
  createdAt: Date;
}

interface PaymentFees {
  platformFee: number;
  processingFee: number;
  totalFees: number;
  netAmount: number;
}

interface Invoice {
  id: string;
  bookingId: string;
  clientId: string;
  providerId: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  dueDate: Date;
  paidAt?: Date;
  createdAt: Date;
}
```

**Payment Flow:**
```typescript
// Payment Processing Flow
async function processPayment(paymentRequest: PaymentRequest): Promise<Payment> {
  // 1. Validate payment method
  await validatePaymentMethod(paymentRequest.paymentMethodId);
  
  // 2. Check fraud detection
  const fraudScore = await fraudDetectionService.analyze(paymentRequest);
  if (fraudScore > 0.7) {
    throw new FraudDetectedError();
  }
  
  // 3. Process with payment provider
  const transaction = await paymentProvider.charge({
    amount: paymentRequest.amount,
    currency: paymentRequest.currency,
    paymentMethod: paymentRequest.paymentMethodId,
    metadata: paymentRequest.metadata
  });
  
  // 4. Create payment record
  const payment = await createPayment({
    ...paymentRequest,
    transactionId: transaction.id,
    status: 'completed'
  });
  
  // 5. Emit payment event
  await eventBus.publish('payment.completed', payment);
  
  return payment;
}
```

**Dependencies:**
- Stripe API
- PayPal API
- Coinbase Commerce API
- PostgreSQL (transaction data)
- Kafka (payment events)

### 6. Escrow Service

**Responsibilities:**
- Escrow account creation
- Fund holding and release
- Milestone-based payments
- Dispute handling
- Smart contract integration

**API Endpoints:**
```typescript
POST   /api/v1/escrow/create
GET    /api/v1/escrow/:id
POST   /api/v1/escrow/:id/fund
POST   /api/v1/escrow/:id/release
POST   /api/v1/escrow/:id/refund
POST   /api/v1/escrow/:id/milestones
PUT    /api/v1/escrow/:id/milestones/:milestoneId
GET    /api/v1/escrow/:id/status
```

**Data Models:**
```typescript
interface Escrow {
  id: string;
  bookingId: string;
  clientId: string;
  providerId: string;
  amount: number;
  currency: string;
  status: 'created' | 'funded' | 'released' | 'refunded' | 'disputed';
  milestones: Milestone[];
  smartContractAddress?: string;
  blockchainTxHash?: string;
  terms: EscrowTerms;
  createdAt: Date;
  fundedAt?: Date;
  releasedAt?: Date;
}

interface Milestone {
  id: string;
  escrowId: string;
  description: string;
  amount: number;
  percentage: number;
  dueDate: Date;
  status: 'pending' | 'completed' | 'approved' | 'released';
  completedAt?: Date;
  approvedAt?: Date;
  releasedAt?: Date;
}

interface EscrowTerms {
  autoReleaseAfterDays: number;
  requiresClientApproval: boolean;
  allowPartialRelease: boolean;
  disputeResolutionMethod: 'mediation' | 'arbitration';
}
```

**Smart Contract Integration:**
```solidity
// Escrow Smart Contract (Solidity)
contract ServiceEscrow {
    address public client;
    address public provider;
    address public platform;
    uint256 public amount;
    uint256 public platformFee;
    EscrowStatus public status;
    
    enum EscrowStatus { Created, Funded, Released, Refunded, Disputed }
    
    event EscrowFunded(uint256 amount);
    event EscrowReleased(uint256 amount);
    event EscrowRefunded(uint256 amount);
    event DisputeRaised();
    
    function fundEscrow() external payable {
        require(msg.sender == client, "Only client can fund");
        require(status == EscrowStatus.Created, "Invalid status");
        require(msg.value == amount, "Incorrect amount");
        
        status = EscrowStatus.Funded;
        emit EscrowFunded(msg.value);
    }
    
    function releaseToProvider() external {
        require(msg.sender == client || msg.sender == platform, "Unauthorized");
        require(status == EscrowStatus.Funded, "Not funded");
        
        uint256 fee = (amount * platformFee) / 10000;
        uint256 providerAmount = amount - fee;
        
        payable(provider).transfer(providerAmount);
        payable(platform).transfer(fee);
        
        status = EscrowStatus.Released;
        emit EscrowReleased(amount);
    }
    
    function refundToClient() external {
        require(msg.sender == platform, "Only platform can refund");
        require(status == EscrowStatus.Funded || status == EscrowStatus.Disputed, "Invalid status");
        
        payable(client).transfer(amount);
        status = EscrowStatus.Refunded;
        emit EscrowRefunded(amount);
    }
}
```

**Dependencies:**
- Ethereum/Polygon network
- Ethers.js
- PostgreSQL (escrow records)
- Payment Service

### 7. Time Banking Service

**Responsibilities:**
- Time credit management
- Time credit transfers
- Community time banks
- Time credit exchange rates
- Credit expiration handling
- Mixed payment processing

**API Endpoints:**
```typescript
GET    /api/v1/timebank/balance
POST   /api/v1/timebank/transfer
GET    /api/v1/timebank/transactions
GET    /api/v1/timebank/transactions/:id
POST   /api/v1/timebank/earn
POST   /api/v1/timebank/spend
GET    /api/v1/timebank/communities
POST   /api/v1/timebank/communities
GET    /api/v1/timebank/communities/:id
POST   /api/v1/timebank/communities/:id/join
GET    /api/v1/timebank/exchange-rates
```

**Data Models:**
```typescript
interface TimeBankAccount {
  userId: string;
  balance: number; // in time credits
  pendingCredits: number;
  totalEarned: number;
  totalSpent: number;
  communityBanks: string[];
  createdAt: Date;
  updatedAt: Date;
}

interface TimeCreditTransaction {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  type: 'earn' | 'spend' | 'transfer' | 'adjustment';
  bookingId?: string;
  communityBankId?: string;
  description: string;
  status: 'pending' | 'completed' | 'failed' | 'reversed';
  expiresAt?: Date;
  createdAt: Date;
  completedAt?: Date;
}

interface CommunityTimeBank {
  id: string;
  name: string;
  description: string;
  location: Location;
  radius: number;
  memberCount: number;
  totalCreditsCirculating: number;
  exchangeRate: number; // credits per hour
  rules: TimeBankRules;
  admins: string[];
  members: string[];
  createdAt: Date;
}

interface TimeBankRules {
  minTransactionAmount: number;
  maxTransactionAmount: number;
  creditExpirationDays: number;
  allowExternalTransfers: boolean;
  requireApproval: boolean;
  platformFeePercentage: number;
}
```

**Time Credit Calculation:**
```typescript
class TimeBankingEngine {
  calculateTimeCredits(serviceHours: number, serviceCategory: string): number {
    // Base rate: 1 hour = 1 credit
    let credits = serviceHours;
    
    // Apply category multipliers for specialized services
    const categoryMultipliers = {
      'professional': 1.5,
      'skilled_trade': 1.3,
      'general': 1.0,
      'basic': 0.8
    };
    
    credits *= categoryMultipliers[serviceCategory] || 1.0;
    
    return Math.round(credits * 100) / 100;
  }
  
  async processTimeCreditPayment(booking: Booking, mixedPayment: MixedPayment): Promise<void> {
    const totalCost = booking.totalAmount;
    const timeCreditAmount = mixedPayment.timeCredits;
    const monetaryAmount = mixedPayment.money;
    
    // Validate sufficient balance
    const balance = await this.getBalance(booking.clientId);
    if (balance < timeCreditAmount) {
      throw new InsufficientCreditsError();
    }
    
    // Process time credit transfer
    await this.transferCredits({
      from: booking.clientId,
      to: booking.providerId,
      amount: timeCreditAmount,
      bookingId: booking.id
    });
    
    // Process monetary payment if any
    if (monetaryAmount > 0) {
      await paymentService.processPayment({
        bookingId: booking.id,
        amount: monetaryAmount,
        currency: booking.currency
      });
    }
  }
}
```

**Dependencies:**
- PostgreSQL (time bank data)
- Redis (balance caching)
- Kafka (transaction events)

### 8. Reputation Service

**Responsibilities:**
- Reputation score calculation
- Blockchain reputation recording
- Trust score management
- Verification badge issuance
- Reputation history tracking
- Fraud penalty application

**API Endpoints:**
```typescript
GET    /api/v1/reputation/:userId
GET    /api/v1/reputation/:userId/history
POST   /api/v1/reputation/:userId/record
GET    /api/v1/reputation/:userId/blockchain
POST   /api/v1/reputation/:userId/verify
GET    /api/v1/reputation/:userId/badges
POST   /api/v1/reputation/:userId/dispute
```

**Data Models:**
```typescript
interface ReputationScore {
  userId: string;
  overallScore: number; // 0-100
  components: {
    reviewScore: number;
    completionRate: number;
    responseTime: number;
    verificationScore: number;
    experienceScore: number;
    disputeScore: number;
  };
  trustLevel: 'new' | 'bronze' | 'silver' | 'gold' | 'platinum';
  badges: Badge[];
  totalReviews: number;
  averageRating: number;
  blockchainRecords: string[];
  lastUpdated: Date;
  createdAt: Date;
}

interface ReputationEvent {
  id: string;
  userId: string;
  eventType: 'review' | 'completion' | 'verification' | 'dispute' | 'fraud';
  impact: number; // -100 to +100
  details: any;
  blockchainTxHash?: string;
  createdAt: Date;
}

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'verification' | 'achievement' | 'skill' | 'milestone';
  earnedAt: Date;
  expiresAt?: Date;
}
```

**Reputation Calculation Algorithm:**
```typescript
class ReputationEngine {
  calculateReputationScore(userId: string): ReputationScore {
    const reviews = this.getReviews(userId);
    const bookings = this.getBookings(userId);
    const verifications = this.getVerifications(userId);
    const disputes = this.getDisputes(userId);
    
    // Component scores (0-100)
    const reviewScore = this.calculateReviewScore(reviews);
    const completionRate = this.calculateCompletionRate(bookings);
    const responseTime = this.calculateResponseTimeScore(userId);
    const verificationScore = this.calculateVerificationScore(verifications);
    const experienceScore = this.calculateExperienceScore(bookings);
    const disputeScore = this.calculateDisputeScore(disputes);
    
    // Weighted overall score
    const weights = {
      review: 0.30,
      completion: 0.25,
      response: 0.10,
      verification: 0.15,
      experience: 0.10,
      dispute: 0.10
    };
    
    const overallScore = 
      reviewScore * weights.review +
      completionRate * weights.completion +
      responseTime * weights.response +
      verificationScore * weights.verification +
      experienceScore * weights.experience +
      disputeScore * weights.dispute;
    
    return {
      userId,
      overallScore: Math.round(overallScore),
      components: {
        reviewScore,
        completionRate,
        responseTime,
        verificationScore,
        experienceScore,
        disputeScore
      },
      trustLevel: this.determineTrustLevel(overallScore),
      badges: this.getBadges(userId),
      totalReviews: reviews.length,
      averageRating: this.calculateAverageRating(reviews),
      blockchainRecords: this.getBlockchainRecords(userId),
      lastUpdated: new Date(),
      createdAt: this.getAccountCreationDate(userId)
    };
  }
  
  async recordOnBlockchain(event: ReputationEvent): Promise<string> {
    const contract = await this.getReputationContract();
    const tx = await contract.recordReputation(
      event.userId,
      event.eventType,
      event.impact,
      JSON.stringify(event.details)
    );
    await tx.wait();
    return tx.hash;
  }
}
```

**Smart Contract:**
```solidity
contract ReputationRegistry {
    struct ReputationRecord {
        address user;
        string eventType;
        int256 impact;
        string details;
        uint256 timestamp;
    }
    
    mapping(address => ReputationRecord[]) public userRecords;
    
    event ReputationRecorded(address indexed user, string eventType, int256 impact);
    
    function recordReputation(
        address user,
        string memory eventType,
        int256 impact,
        string memory details
    ) external {
        ReputationRecord memory record = ReputationRecord({
            user: user,
            eventType: eventType,
            impact: impact,
            details: details,
            timestamp: block.timestamp
        });
        
        userRecords[user].push(record);
        emit ReputationRecorded(user, eventType, impact);
    }
    
    function getUserRecords(address user) external view returns (ReputationRecord[] memory) {
        return userRecords[user];
    }
}
```

**Dependencies:**
- Ethereum/Polygon
- PostgreSQL (reputation data)
- Redis (score caching)
- IPFS (document storage)

### 9. Communication Service

**Responsibilities:**
- Real-time messaging
- Video/voice calls
- File sharing
- Message translation
- Conversation history
- Typing indicators and read receipts

**API Endpoints:**
```typescript
POST   /api/v1/conversations
GET    /api/v1/conversations
GET    /api/v1/conversations/:id
DELETE /api/v1/conversations/:id
POST   /api/v1/conversations/:id/messages
GET    /api/v1/conversations/:id/messages
PUT    /api/v1/conversations/:id/messages/:messageId
DELETE /api/v1/conversations/:id/messages/:messageId
POST   /api/v1/conversations/:id/files
GET    /api/v1/conversations/:id/files
POST   /api/v1/conversations/:id/video-call
POST   /api/v1/conversations/:id/translate
```

**WebSocket Events:**
```typescript
// Client -> Server
'message:send'
'message:read'
'typing:start'
'typing:stop'
'call:initiate'
'call:accept'
'call:reject'
'call:end'

// Server -> Client
'message:new'
'message:delivered'
'message:read'
'typing:indicator'
'call:incoming'
'call:connected'
'call:ended'
'user:online'
'user:offline'
```

**Data Models:**
```typescript
interface Conversation {
  id: string;
  participants: string[];
  type: 'direct' | 'group' | 'support';
  bookingId?: string;
  lastMessage?: Message;
  unreadCount: Record<string, number>;
  createdAt: Date;
  updatedAt: Date;
}

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'file' | 'system';
  attachments: Attachment[];
  translatedContent?: Record<string, string>;
  readBy: ReadReceipt[];
  editedAt?: Date;
  deletedAt?: Date;
  createdAt: Date;
}

interface Attachment {
  id: string;
  type: 'image' | 'video' | 'document' | 'audio';
  url: string;
  filename: string;
  size: number;
  mimeType: string;
  thumbnail?: string;
}

interface VideoCall {
  id: string;
  conversationId: string;
  initiatorId: string;
  participants: CallParticipant[];
  status: 'ringing' | 'active' | 'ended';
  startedAt?: Date;
  endedAt?: Date;
  duration?: number;
  recordingUrl?: string;
}
```

**Real-time Communication Implementation:**
```typescript
// Socket.io Server
class CommunicationServer {
  private io: Server;
  
  constructor() {
    this.io = new Server(httpServer, {
      cors: { origin: process.env.FRONTEND_URL },
      transports: ['websocket', 'polling']
    });
    
    this.setupMiddleware();
    this.setupEventHandlers();
  }
  
  private setupMiddleware() {
    this.io.use(async (socket, next) => {
      const token = socket.handshake.auth.token;
      const user = await verifyToken(token);
      socket.data.userId = user.id;
      next();
    });
  }
  
  private setupEventHandlers() {
    this.io.on('connection', (socket) => {
      const userId = socket.data.userId;
      
      // Join user's personal room
      socket.join(`user:${userId}`);
      
      // Broadcast online status
      this.broadcastUserStatus(userId, 'online');
      
      socket.on('message:send', async (data) => {
        const message = await this.saveMessage(data);
        
        // Send to all conversation participants
        data.participants.forEach(participantId => {
          this.io.to(`user:${participantId}`).emit('message:new', message);
        });
        
        // Send push notification if offline
        await this.sendPushNotifications(data.participants, message);
      });
      
      socket.on('typing:start', (data) => {
        socket.to(`conversation:${data.conversationId}`).emit('typing:indicator', {
          userId,
          isTyping: true
        });
      });
      
      socket.on('disconnect', () => {
        this.broadcastUserStatus(userId, 'offline');
      });
    });
  }
}
```

**WebRTC Video Call:**
```typescript
class VideoCallService {
  async initiateCall(callRequest: CallRequest): Promise<VideoCall> {
    const call = await this.createCall(callRequest);
    
    // Generate WebRTC offer
    const peerConnection = new RTCPeerConnection(this.iceServers);
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    
    // Send call invitation to participants
    callRequest.participants.forEach(participantId => {
      this.io.to(`user:${participantId}`).emit('call:incoming', {
        callId: call.id,
        initiator: callRequest.initiatorId,
        offer: offer
      });
    });
    
    return call;
  }
}
```

**Dependencies:**
- Socket.io
- WebRTC
- MongoDB (message storage)
- S3 (file storage)
- Redis (online status)
- Translation API

### 10. Booking Service

**Responsibilities:**
- Booking creation and management
- Schedule conflict detection
- Calendar synchronization
- Booking reminders
- Cancellation and rescheduling
- Recurring bookings

**API Endpoints:**
```typescript
POST   /api/v1/bookings
GET    /api/v1/bookings
GET    /api/v1/bookings/:id
PUT    /api/v1/bookings/:id
DELETE /api/v1/bookings/:id
POST   /api/v1/bookings/:id/cancel
POST   /api/v1/bookings/:id/reschedule
POST   /api/v1/bookings/:id/complete
POST   /api/v1/bookings/:id/confirm
GET    /api/v1/bookings/calendar
POST   /api/v1/bookings/recurring
GET    /api/v1/bookings/availability/:providerId
```

**Data Models:**
```typescript
interface Booking {
  id: string;
  serviceId: string;
  serviceRequestId?: string;
  clientId: string;
  providerId: string;
  status: BookingStatus;
  scheduledDate: Date;
  duration: number; // minutes
  location: BookingLocation;
  pricing: BookingPricing;
  notes: string;
  attachments: string[];
  cancellationPolicy: CancellationPolicy;
  recurringSchedule?: RecurringSchedule;
  parentBookingId?: string;
  confirmationCode: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  cancelledAt?: Date;
}

type BookingStatus = 
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'disputed';

interface BookingPricing {
  basePrice: number;
  additionalFees: Fee[];
  discount?: Discount;
  timeCredits?: number;
  totalAmount: number;
  currency: string;
  paymentStatus: 'pending' | 'paid' | 'refunded';
}

interface RecurringSchedule {
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly';
  interval: number;
  daysOfWeek?: number[];
  endDate?: Date;
  occurrences?: number;
}

interface CancellationPolicy {
  allowCancellation: boolean;
  freeUntilHours: number;
  cancellationFeePercentage: number;
  refundPolicy: string;
}
```

**Booking Flow:**
```typescript
class BookingService {
  async createBooking(request: BookingRequest): Promise<Booking> {
    // 1. Validate availability
    const isAvailable = await this.checkAvailability(
      request.providerId,
      request.scheduledDate,
      request.duration
    );
    
    if (!isAvailable) {
      throw new AvailabilityConflictError();
    }
    
    // 2. Calculate pricing
    const pricing = await this.calculatePricing(request);
    
    // 3. Create booking
    const booking = await this.db.bookings.create({
      ...request,
      pricing,
      status: 'pending',
      confirmationCode: this.generateConfirmationCode()
    });
    
    // 4. Process payment or hold escrow
    if (request.paymentMethod) {
      await this.processPayment(booking);
    }
    
    // 5. Send notifications
    await this.notificationService.sendBookingConfirmation(booking);
    
    // 6. Sync with external calendars
    await this.syncWithCalendars(booking);
    
    // 7. Create recurring bookings if applicable
    if (request.recurringSchedule) {
      await this.createRecurringBookings(booking);
    }
    
    return booking;
  }
  
  async checkAvailability(
    providerId: string,
    date: Date,
    duration: number
  ): Promise<boolean> {
    // Check provider's availability schedule
    const availability = await this.getProviderAvailability(providerId);
    
    // Check for existing bookings
    const existingBookings = await this.db.bookings.findMany({
      where: {
        providerId,
        status: { in: ['confirmed', 'in_progress'] },
        scheduledDate: {
          gte: new Date(date.getTime() - duration * 60000),
          lte: new Date(date.getTime() + duration * 60000)
        }
      }
    });
    
    return existingBookings.length === 0 && this.isWithinAvailability(date, availability);
  }
  
  async syncWithCalendars(booking: Booking): Promise<void> {
    const provider = await this.userService.getUser(booking.providerId);
    const client = await this.userService.getUser(booking.clientId);
    
    // Sync with Google Calendar
    if (provider.googleCalendarConnected) {
      await this.googleCalendarService.createEvent(booking, provider);
    }
    
    if (client.googleCalendarConnected) {
      await this.googleCalendarService.createEvent(booking, client);
    }
    
    // Sync with Outlook Calendar
    if (provider.outlookCalendarConnected) {
      await this.outlookCalendarService.createEvent(booking, provider);
    }
  }
}
```

**Dependencies:**
- PostgreSQL (booking data)
- Redis (availability cache)
- Google Calendar API
- Outlook Calendar API
- Notification Service
- Payment Service

### 11. Review Service

**Responsibilities:**
- Review submission and management
- Multi-dimensional ratings
- Photo/video reviews
- Review moderation
- Review responses
- Review analytics

**API Endpoints:**
```typescript
POST   /api/v1/reviews
GET    /api/v1/reviews
GET    /api/v1/reviews/:id
PUT    /api/v1/reviews/:id
DELETE /api/v1/reviews/:id
POST   /api/v1/reviews/:id/response
POST   /api/v1/reviews/:id/helpful
POST   /api/v1/reviews/:id/report
GET    /api/v1/reviews/provider/:providerId
GET    /api/v1/reviews/client/:clientId
GET    /api/v1/reviews/analytics/:providerId
```

**Data Models:**
```typescript
interface Review {
  id: string;
  bookingId: string;
  reviewerId: string;
  revieweeId: string;
  reviewerType: 'client' | 'provider';
  ratings: ReviewRatings;
  comment: string;
  photos: string[];
  videos: string[];
  verifiedPurchase: boolean;
  helpful: number;
  notHelpful: number;
  response?: ReviewResponse;
  status: 'pending' | 'published' | 'flagged' | 'removed';
  moderationNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ReviewRatings {
  overall: number; // 1-5
  quality: number;
  punctuality: number;
  communication: number;
  value: number;
}

interface ReviewResponse {
  providerId: string;
  comment: string;
  createdAt: Date;
}

interface ReviewAnalytics {
  providerId: string;
  totalReviews: number;
  averageRatings: ReviewRatings;
  ratingDistribution: Record<number, number>;
  recentTrend: 'improving' | 'stable' | 'declining';
  topKeywords: string[];
  sentimentScore: number;
  responseRate: number;
  averageResponseTime: number;
}
```

**Review Processing:**
```typescript
class ReviewService {
  async submitReview(reviewData: ReviewSubmission): Promise<Review> {
    // 1. Verify booking completion
    const booking = await this.bookingService.getBooking(reviewData.bookingId);
    if (booking.status !== 'completed') {
      throw new BookingNotCompletedError();
    }
    
    // 2. Check for duplicate review
    const existingReview = await this.findReview({
      bookingId: reviewData.bookingId,
      reviewerId: reviewData.reviewerId
    });
    
    if (existingReview) {
      throw new DuplicateReviewError();
    }
    
    // 3. Moderate content
    const moderationResult = await this.moderateContent(reviewData);
    
    // 4. Process media uploads
    const photos = await this.uploadPhotos(reviewData.photos);
    const videos = await this.uploadVideos(reviewData.videos);
    
    // 5. Analyze sentiment
    const sentiment = await this.analyzeSentiment(reviewData.comment);
    
    // 6. Create review
    const review = await this.db.reviews.create({
      ...reviewData,
      photos,
      videos,
      verifiedPurchase: true,
      status: moderationResult.approved ? 'published' : 'pending',
      sentimentScore: sentiment.score
    });
    
    // 7. Update reputation score
    await this.reputationService.updateFromReview(review);
    
    // 8. Send notification
    await this.notificationService.sendReviewNotification(review);
    
    // 9. Trigger analytics update
    await this.updateAnalytics(review.revieweeId);
    
    return review;
  }
  
  async moderateContent(reviewData: ReviewSubmission): Promise<ModerationResult> {
    // Check for profanity
    const hasProfanity = await this.profanityFilter.check(reviewData.comment);
    
    // Check for spam patterns
    const isSpam = await this.spamDetector.analyze(reviewData);
    
    // Check for fake review indicators
    const isFake = await this.fakeReviewDetector.analyze(reviewData);
    
    return {
      approved: !hasProfanity && !isSpam && !isFake,
      reasons: [
        hasProfanity && 'profanity',
        isSpam && 'spam',
        isFake && 'suspicious_pattern'
      ].filter(Boolean)
    };
  }
  
  async calculateProviderRating(providerId: string): Promise<ReviewRatings> {
    const reviews = await this.db.reviews.findMany({
      where: { revieweeId: providerId, status: 'published' }
    });
    
    // Apply time decay - recent reviews weighted more heavily
    const now = Date.now();
    const sixMonthsAgo = now - (6 * 30 * 24 * 60 * 60 * 1000);
    
    const weightedRatings = reviews.map(review => {
      const age = now - review.createdAt.getTime();
      const weight = age < sixMonthsAgo ? 0.7 : 0.3;
      
      return {
        overall: review.ratings.overall * weight,
        quality: review.ratings.quality * weight,
        punctuality: review.ratings.punctuality * weight,
        communication: review.ratings.communication * weight,
        value: review.ratings.value * weight,
        weight
      };
    });
    
    const totalWeight = weightedRatings.reduce((sum, r) => sum + r.weight, 0);
    
    return {
      overall: weightedRatings.reduce((sum, r) => sum + r.overall, 0) / totalWeight,
      quality: weightedRatings.reduce((sum, r) => sum + r.quality, 0) / totalWeight,
      punctuality: weightedRatings.reduce((sum, r) => sum + r.punctuality, 0) / totalWeight,
      communication: weightedRatings.reduce((sum, r) => sum + r.communication, 0) / totalWeight,
      value: weightedRatings.reduce((sum, r) => sum + r.value, 0) / totalWeight
    };
  }
}
```

**Dependencies:**
- PostgreSQL (review data)
- S3 (media storage)
- NLP service (sentiment analysis)
- Moderation service
- Reputation Service

### 12. Notification Service

**Responsibilities:**
- Multi-channel notifications (push, email, SMS)
- Notification preferences management
- Notification scheduling
- Notification templates
- Delivery tracking

**API Endpoints:**
```typescript
POST   /api/v1/notifications/send
GET    /api/v1/notifications
GET    /api/v1/notifications/:id
PUT    /api/v1/notifications/:id/read
DELETE /api/v1/notifications/:id
GET    /api/v1/notifications/preferences
PUT    /api/v1/notifications/preferences
POST   /api/v1/notifications/test
```

**Data Models:**
```typescript
interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, any>;
  channels: NotificationChannel[];
  priority: 'low' | 'normal' | 'high' | 'urgent';
  read: boolean;
  delivered: boolean;
  deliveryStatus: DeliveryStatus;
  scheduledFor?: Date;
  expiresAt?: Date;
  createdAt: Date;
  readAt?: Date;
}

type NotificationType =
  | 'booking_confirmed'
  | 'booking_reminder'
  | 'booking_cancelled'
  | 'message_received'
  | 'payment_received'
  | 'review_received'
  | 'service_request_bid'
  | 'time_credit_received'
  | 'verification_complete'
  | 'dispute_update';

type NotificationChannel = 'push' | 'email' | 'sms' | 'in_app';

interface NotificationPreferences {
  userId: string;
  channels: {
    push: boolean;
    email: boolean;
    sms: boolean;
  };
  types: Record<NotificationType, {
    enabled: boolean;
    channels: NotificationChannel[];
  }>;
  quietHours: {
    enabled: boolean;
    start: string; // HH:mm
    end: string;
  };
}
```

**Notification Implementation:**
```typescript
class NotificationService {
  async send(notification: NotificationRequest): Promise<Notification> {
    // 1. Get user preferences
    const preferences = await this.getPreferences(notification.userId);
    
    // 2. Check if notification type is enabled
    if (!preferences.types[notification.type]?.enabled) {
      return null;
    }
    
    // 3. Filter channels based on preferences
    const enabledChannels = notification.channels.filter(channel =>
      preferences.types[notification.type].channels.includes(channel)
    );
    
    // 4. Check quiet hours
    if (this.isQuietHours(preferences.quietHours)) {
      notification.scheduledFor = this.getNextAvailableTime(preferences.quietHours);
    }
    
    // 5. Create notification record
    const notif = await this.db.notifications.create({
      ...notification,
      channels: enabledChannels,
      delivered: false
    });
    
    // 6. Send through each channel
    await Promise.all(
      enabledChannels.map(channel => this.sendViaChannel(channel, notif))
    );
    
    return notif;
  }
  
  private async sendViaChannel(channel: NotificationChannel, notification: Notification) {
    switch (channel) {
      case 'push':
        return this.sendPushNotification(notification);
      case 'email':
        return this.sendEmail(notification);
      case 'sms':
        return this.sendSMS(notification);
      case 'in_app':
        return this.sendInApp(notification);
    }
  }
  
  private async sendPushNotification(notification: Notification) {
    const user = await this.userService.getUser(notification.userId);
    const devices = await this.getDeviceTokens(user.id);
    
    await this.fcm.sendMulticast({
      tokens: devices.map(d => d.token),
      notification: {
        title: notification.title,
        body: notification.body
      },
      data: notification.data,
      android: {
        priority: notification.priority === 'urgent' ? 'high' : 'normal',
        notification: {
          sound: 'default',
          channelId: notification.type
        }
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: await this.getUnreadCount(user.id)
          }
        }
      }
    });
  }
  
  private async sendEmail(notification: Notification) {
    const user = await this.userService.getUser(notification.userId);
    const template = await this.getEmailTemplate(notification.type);
    
    await this.emailService.send({
      to: user.email,
      subject: notification.title,
      template: template.name,
      data: {
        ...notification.data,
        userName: user.firstName
      }
    });
  }
  
  private async sendSMS(notification: Notification) {
    const user = await this.userService.getUser(notification.userId);
    
    if (!user.phoneNumber || !user.phoneVerified) {
      return;
    }
    
    await this.twilioClient.messages.create({
      to: user.phoneNumber,
      from: process.env.TWILIO_PHONE_NUMBER,
      body: `${notification.title}\n\n${notification.body}`
    });
  }
}
```

**Dependencies:**
- Firebase Cloud Messaging (push)
- SendGrid (email)
- Twilio (SMS)
- PostgreSQL (notification data)
- Redis (delivery queue)

### 13. Fraud Detection Service

**Responsibilities:**
- Transaction fraud detection
- User behavior analysis
- Review authenticity verification
- Account fraud detection
- Anomaly detection

**API Endpoints:**
```typescript
POST   /api/v1/fraud/analyze-transaction
POST   /api/v1/fraud/analyze-user
POST   /api/v1/fraud/analyze-review
GET    /api/v1/fraud/reports
GET    /api/v1/fraud/reports/:id
POST   /api/v1/fraud/reports/:id/action
```

**Data Models:**
```typescript
interface FraudAnalysis {
  id: string;
  entityType: 'transaction' | 'user' | 'review' | 'booking';
  entityId: string;
  riskScore: number; // 0-100
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  indicators: FraudIndicator[];
  recommendation: 'approve' | 'review' | 'block';
  confidence: number;
  analyzedAt: Date;
}

interface FraudIndicator {
  type: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
  evidence: any;
}

interface FraudReport {
  id: string;
  reportedBy: string;
  entityType: string;
  entityId: string;
  reason: string;
  evidence: string[];
  status: 'pending' | 'investigating' | 'resolved' | 'dismissed';
  resolution?: string;
  createdAt: Date;
  resolvedAt?: Date;
}
```

**Fraud Detection Implementation:**
```typescript
class FraudDetectionService {
  async analyzeTransaction(transaction: Transaction): Promise<FraudAnalysis> {
    const indicators: FraudIndicator[] = [];
    
    // 1. Check transaction velocity
    const recentTransactions = await this.getRecentTransactions(
      transaction.userId,
      24 // hours
    );
    
    if (recentTransactions.length > 10) {
      indicators.push({
        type: 'high_velocity',
        severity: 'high',
        description: 'Unusual number of transactions in 24 hours',
        evidence: { count: recentTransactions.length }
      });
    }
    
    // 2. Check amount anomaly
    const avgAmount = await this.getAverageTransactionAmount(transaction.userId);
    if (transaction.amount > avgAmount * 5) {
      indicators.push({
        type: 'amount_anomaly',
        severity: 'medium',
        description: 'Transaction amount significantly higher than average',
        evidence: { amount: transaction.amount, average: avgAmount }
      });
    }
    
    // 3. Check location anomaly
    const userLocation = await this.getUserLocation(transaction.userId);
    const transactionLocation = transaction.location;
    const distance = this.calculateDistance(userLocation, transactionLocation);
    
    if (distance > 500) { // miles
      indicators.push({
        type: 'location_anomaly',
        severity: 'high',
        description: 'Transaction location far from user location',
        evidence: { distance }
      });
    }
    
    // 4. Check device fingerprint
    const knownDevices = await this.getKnownDevices(transaction.userId);
    if (!knownDevices.includes(transaction.deviceId)) {
      indicators.push({
        type: 'unknown_device',
        severity: 'medium',
        description: 'Transaction from unknown device',
        evidence: { deviceId: transaction.deviceId }
      });
    }
    
    // 5. ML model prediction
    const mlPrediction = await this.mlModel.predict({
      userId: transaction.userId,
      amount: transaction.amount,
      location: transaction.location,
      time: transaction.createdAt,
      deviceId: transaction.deviceId,
      paymentMethod: transaction.paymentMethod
    });
    
    if (mlPrediction.fraudProbability > 0.7) {
      indicators.push({
        type: 'ml_prediction',
        severity: 'high',
        description: 'ML model indicates high fraud probability',
        evidence: { probability: mlPrediction.fraudProbability }
      });
    }
    
    // Calculate overall risk score
    const riskScore = this.calculateRiskScore(indicators);
    
    return {
      id: generateId(),
      entityType: 'transaction',
      entityId: transaction.id,
      riskScore,
      riskLevel: this.getRiskLevel(riskScore),
      indicators,
      recommendation: this.getRecommendation(riskScore),
      confidence: mlPrediction.confidence,
      analyzedAt: new Date()
    };
  }
  
  async analyzeUserBehavior(userId: string): Promise<FraudAnalysis> {
    const indicators: FraudIndicator[] = [];
    
    // Check account age
    const user = await this.userService.getUser(userId);
    const accountAge = Date.now() - user.createdAt.getTime();
    const daysSinceCreation = accountAge / (1000 * 60 * 60 * 24);
    
    if (daysSinceCreation < 7) {
      indicators.push({
        type: 'new_account',
        severity: 'medium',
        description: 'Account created recently',
        evidence: { days: daysSinceCreation }
      });
    }
    
    // Check multiple accounts from same device/IP
    const relatedAccounts = await this.findRelatedAccounts(userId);
    if (relatedAccounts.length > 1) {
      indicators.push({
        type: 'multiple_accounts',
        severity: 'high',
        description: 'Multiple accounts from same device/IP',
        evidence: { accounts: relatedAccounts }
      });
    }
    
    // Check review patterns
    const reviews = await this.reviewService.getUserReviews(userId);
    const suspiciousReviews = reviews.filter(r => 
      r.ratings.overall === 5 && r.comment.length < 20
    );
    
    if (suspiciousReviews.length > 5) {
      indicators.push({
        type: 'suspicious_reviews',
        severity: 'medium',
        description: 'Pattern of short 5-star reviews',
        evidence: { count: suspiciousReviews.length }
      });
    }
    
    const riskScore = this.calculateRiskScore(indicators);
    
    return {
      id: generateId(),
      entityType: 'user',
      entityId: userId,
      riskScore,
      riskLevel: this.getRiskLevel(riskScore),
      indicators,
      recommendation: this.getRecommendation(riskScore),
      confidence: 0.85,
      analyzedAt: new Date()
    };
  }
  
  private calculateRiskScore(indicators: FraudIndicator[]): number {
    const weights = { low: 10, medium: 30, high: 50 };
    const totalScore = indicators.reduce(
      (sum, ind) => sum + weights[ind.severity],
      0
    );
    return Math.min(totalScore, 100);
  }
  
  private getRiskLevel(score: number): 'low' | 'medium' | 'high' | 'critical' {
    if (score < 30) return 'low';
    if (score < 50) return 'medium';
    if (score < 70) return 'high';
    return 'critical';
  }
  
  private getRecommendation(score: number): 'approve' | 'review' | 'block' {
    if (score < 30) return 'approve';
    if (score < 70) return 'review';
    return 'block';
  }
}
```

**ML Model:**
```python
# Fraud Detection ML Model (Python/TensorFlow)
import tensorflow as tf
import numpy as np

class FraudDetectionModel:
    def __init__(self):
        self.model = self.build_model()
    
    def build_model(self):
        model = tf.keras.Sequential([
            tf.keras.layers.Dense(128, activation='relu', input_shape=(20,)),
            tf.keras.layers.Dropout(0.3),
            tf.keras.layers.Dense(64, activation='relu'),
            tf.keras.layers.Dropout(0.3),
            tf.keras.layers.Dense(32, activation='relu'),
            tf.keras.layers.Dense(1, activation='sigmoid')
        ])
        
        model.compile(
            optimizer='adam',
            loss='binary_crossentropy',
            metrics=['accuracy', 'precision', 'recall']
        )
        
        return model
    
    def predict(self, features):
        prediction = self.model.predict(np.array([features]))
        return {
            'fraudProbability': float(prediction[0][0]),
            'confidence': 0.85
        }
```

**Dependencies:**
- TensorFlow/PyTorch
- PostgreSQL (fraud data)
- Redis (real-time checks)
- ML model serving

### 14. Search and Discovery Service

**Responsibilities:**
- Full-text search
- Geospatial search
- Autocomplete
- Search ranking
- Faceted search
- Search analytics

**API Endpoints:**
```typescript
GET    /api/v1/search/services
GET    /api/v1/search/providers
GET    /api/v1/search/autocomplete
GET    /api/v1/search/suggestions
POST   /api/v1/search/index
DELETE /api/v1/search/index/:id
GET    /api/v1/search/analytics
```

**Elasticsearch Schema:**
```typescript
// Service Document
interface ServiceDocument {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory: string;
  tags: string[];
  providerId: string;
  providerName: string;
  providerRating: number;
  location: {
    lat: number;
    lon: number;
  };
  pricing: {
    min: number;
    max: number;
    currency: string;
  };
  availability: boolean;
  featured: boolean;
  bookingCount: number;
  reviewCount: number;
  averageRating: number;
  createdAt: Date;
  updatedAt: Date;
}

// Elasticsearch Mapping
const serviceMapping = {
  properties: {
    title: {
      type: 'text',
      analyzer: 'standard',
      fields: {
        keyword: { type: 'keyword' },
        autocomplete: {
          type: 'search_as_you_type'
        }
      }
    },
    description: {
      type: 'text',
      analyzer: 'english'
    },
    category: { type: 'keyword' },
    subcategory: { type: 'keyword' },
    tags: { type: 'keyword' },
    location: { type: 'geo_point' },
    pricing: {
      properties: {
        min: { type: 'float' },
        max: { type: 'float' }
      }
    },
    providerRating: { type: 'float' },
    averageRating: { type: 'float' },
    bookingCount: { type: 'integer' },
    reviewCount: { type: 'integer' },
    featured: { type: 'boolean' },
    availability: { type: 'boolean' },
    createdAt: { type: 'date' },
    updatedAt: { type: 'date' }
  }
};
```

**Search Implementation:**
```typescript
class SearchService {
  async searchServices(query: SearchQuery): Promise<SearchResults> {
    const must: any[] = [];
    const filter: any[] = [];
    const should: any[] = [];
    
    // Text search
    if (query.q) {
      must.push({
        multi_match: {
          query: query.q,
          fields: ['title^3', 'description^2', 'tags^2', 'category'],
          fuzziness: 'AUTO',
          operator: 'or'
        }
      });
    }
    
    // Category filter
    if (query.category) {
      filter.push({ term: { category: query.category } });
    }
    
    // Location filter (within radius)
    if (query.location && query.radius) {
      filter.push({
        geo_distance: {
          distance: `${query.radius}mi`,
          location: {
            lat: query.location.lat,
            lon: query.location.lon
          }
        }
      });
    }
    
    // Price range filter
    if (query.priceMin || query.priceMax) {
      filter.push({
        range: {
          'pricing.min': {
            gte: query.priceMin || 0,
            lte: query.priceMax || 999999
          }
        }
      });
    }
    
    // Rating filter
    if (query.minRating) {
      filter.push({
        range: {
          averageRating: { gte: query.minRating }
        }
      });
    }
    
    // Availability filter
    if (query.availableOnly) {
      filter.push({ term: { availability: true } });
    }
    
    // Boost featured listings
    should.push({
      term: {
        featured: {
          value: true,
          boost: 2.0
        }
      }
    });
    
    // Boost highly rated
    should.push({
      range: {
        averageRating: {
          gte: 4.5,
          boost: 1.5
        }
      }
    });
    
    // Sort options
    const sort = this.buildSort(query.sortBy, query.location);
    
    const searchBody = {
      query: {
        bool: {
          must,
          filter,
          should,
          minimum_should_match: 0
        }
      },
      sort,
      from: query.offset || 0,
      size: query.limit || 20,
      aggs: {
        categories: {
          terms: { field: 'category', size: 20 }
        },
        priceRanges: {
          range: {
            field: 'pricing.min',
            ranges: [
              { to: 50 },
              { from: 50, to: 100 },
              { from: 100, to: 200 },
              { from: 200 }
            ]
          }
        },
        ratings: {
          range: {
            field: 'averageRating',
            ranges: [
              { from: 4.5 },
              { from: 4.0, to: 4.5 },
              { from: 3.0, to: 4.0 },
              { to: 3.0 }
            ]
          }
        }
      }
    };
    
    const result = await this.esClient.search({
      index: 'services',
      body: searchBody
    });
    
    return {
      total: result.hits.total.value,
      results: result.hits.hits.map(hit => hit._source),
      facets: {
        categories: result.aggregations.categories.buckets,
        priceRanges: result.aggregations.priceRanges.buckets,
        ratings: result.aggregations.ratings.buckets
      },
      took: result.took
    };
  }
  
  private buildSort(sortBy: string, location?: Location): any[] {
    switch (sortBy) {
      case 'relevance':
        return ['_score'];
      
      case 'rating':
        return [
          { averageRating: 'desc' },
          { reviewCount: 'desc' }
        ];
      
      case 'price_low':
        return [{ 'pricing.min': 'asc' }];
      
      case 'price_high':
        return [{ 'pricing.min': 'desc' }];
      
      case 'distance':
        if (location) {
          return [{
            _geo_distance: {
              location: {
                lat: location.lat,
                lon: location.lon
              },
              order: 'asc',
              unit: 'mi'
            }
          }];
        }
        return ['_score'];
      
      case 'popular':
        return [
          { bookingCount: 'desc' },
          { reviewCount: 'desc' }
        ];
      
      default:
        return ['_score'];
    }
  }
  
  async autocomplete(query: string): Promise<string[]> {
    const result = await this.esClient.search({
      index: 'services',
      body: {
        suggest: {
          title_suggest: {
            prefix: query,
            completion: {
              field: 'title.autocomplete',
              size: 10,
              skip_duplicates: true
            }
          }
        }
      }
    });
    
    return result.suggest.title_suggest[0].options.map(opt => opt.text);
  }
}
```

**Dependencies:**
- Elasticsearch
- Redis (search cache)
- PostgreSQL (source data)

### 15. Admin Service

**Responsibilities:**
- Platform administration
- User management
- Content moderation
- System configuration
- Analytics and reporting
- Audit logging

**API Endpoints:**
```typescript
GET    /api/v1/admin/dashboard
GET    /api/v1/admin/users
GET    /api/v1/admin/users/:id
PUT    /api/v1/admin/users/:id
DELETE /api/v1/admin/users/:id
POST   /api/v1/admin/users/:id/suspend
POST   /api/v1/admin/users/:id/unsuspend
GET    /api/v1/admin/moderation/queue
POST   /api/v1/admin/moderation/:id/approve
POST   /api/v1/admin/moderation/:id/reject
GET    /api/v1/admin/analytics
GET    /api/v1/admin/reports
POST   /api/v1/admin/config
GET    /api/v1/admin/config
GET    /api/v1/admin/audit-logs
```

**Data Models:**
```typescript
interface AdminDashboard {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    totalProviders: number;
    totalClients: number;
    totalBookings: number;
    totalRevenue: number;
    averageBookingValue: number;
    platformFees: number;
  };
  growth: {
    userGrowth: number; // percentage
    bookingGrowth: number;
    revenueGrowth: number;
  };
  recentActivity: Activity[];
  pendingModeration: number;
  activeDisputes: number;
  systemHealth: SystemHealth;
}

interface ModerationItem {
  id: string;
  type: 'review' | 'profile' | 'service' | 'message';
  entityId: string;
  reportedBy?: string;
  reason: string;
  content: any;
  status: 'pending' | 'approved' | 'rejected';
  moderatedBy?: string;
  moderatedAt?: Date;
  createdAt: Date;
}

interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  changes: any;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}

interface SystemConfig {
  platformFeePercentage: number;
  minBookingAmount: number;
  maxBookingAmount: number;
  cancellationFeePercentage: number;
  timeCreditExchangeRate: number;
  featuredListingPrice: number;
  maintenanceMode: boolean;
  allowNewRegistrations: boolean;
  requireEmailVerification: boolean;
  requirePhoneVerification: boolean;
}
```

**Admin Implementation:**
```typescript
class AdminService {
  async getDashboard(): Promise<AdminDashboard> {
    const [
      metrics,
      growth,
      recentActivity,
      pendingModeration,
      activeDisputes,
      systemHealth
    ] = await Promise.all([
      this.getMetrics(),
      this.getGrowthMetrics(),
      this.getRecentActivity(),
      this.getPendingModerationCount(),
      this.getActiveDisputesCount(),
      this.getSystemHealth()
    ]);
    
    return {
      metrics,
      growth,
      recentActivity,
      pendingModeration,
      activeDisputes,
      systemHealth
    };
  }
  
  private async getMetrics() {
    const [
      totalUsers,
      activeUsers,
      providers,
      clients,
      bookings,
      revenue
    ] = await Promise.all([
      this.db.users.count(),
      this.db.users.count({
        where: {
          lastLoginAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        }
      }),
      this.db.users.count({ where: { accountType: 'provider' } }),
      this.db.users.count({ where: { accountType: 'client' } }),
      this.db.bookings.count(),
      this.db.payments.aggregate({
        _sum: { amount: true },
        where: { status: 'completed' }
      })
    ]);
    
    return {
      totalUsers,
      activeUsers,
      totalProviders: providers,
      totalClients: clients,
      totalBookings: bookings,
      totalRevenue: revenue._sum.amount || 0,
      averageBookingValue: (revenue._sum.amount || 0) / bookings,
      platformFees: (revenue._sum.amount || 0) * 0.15
    };
  }
  
  async moderateContent(itemId: string, action: 'approve' | 'reject', reason?: string) {
    const item = await this.db.moderationQueue.findUnique({
      where: { id: itemId }
    });
    
    if (!item) {
      throw new NotFoundError('Moderation item not found');
    }
    
    // Update moderation status
    await this.db.moderationQueue.update({
      where: { id: itemId },
      data: {
        status: action === 'approve' ? 'approved' : 'rejected',
        moderatedBy: this.currentAdmin.id,
        moderatedAt: new Date(),
        moderationReason: reason
      }
    });
    
    // Take action on the entity
    if (action === 'approve') {
      await this.approveEntity(item.type, item.entityId);
    } else {
      await this.rejectEntity(item.type, item.entityId, reason);
    }
    
    // Log audit trail
    await this.logAudit({
      action: `moderation_${action}`,
      entityType: item.type,
      entityId: item.entityId,
      details: { reason }
    });
    
    // Notify user
    await this.notificationService.send({
      userId: item.userId,
      type: `content_${action}`,
      title: `Your ${item.type} has been ${action}ed`,
      body: reason || `Your ${item.type} has been reviewed and ${action}ed.`
    });
  }
  
  async suspendUser(userId: string, reason: string, duration?: number) {
    await this.db.users.update({
      where: { id: userId },
      data: {
        status: 'suspended',
        suspendedUntil: duration 
          ? new Date(Date.now() + duration * 24 * 60 * 60 * 1000)
          : null,
        suspensionReason: reason
      }
    });
    
    // Cancel active bookings
    await this.bookingService.cancelUserBookings(userId, 'User suspended');
    
    // Log audit
    await this.logAudit({
      action: 'user_suspended',
      entityType: 'user',
      entityId: userId,
      details: { reason, duration }
    });
    
    // Notify user
    await this.notificationService.send({
      userId,
      type: 'account_suspended',
      title: 'Account Suspended',
      body: `Your account has been suspended. Reason: ${reason}`
    });
  }
}
```

**Dependencies:**
- PostgreSQL (admin data)
- Redis (dashboard cache)
- All other services

## Data Models

### Core Database Schema (PostgreSQL)

```sql
-- Users Table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone_number VARCHAR(20),
  account_type VARCHAR(20) NOT NULL CHECK (account_type IN ('client', 'provider', 'business', 'admin')),
  email_verified BOOLEAN DEFAULT FALSE,
  phone_verified BOOLEAN DEFAULT FALSE,
  two_factor_enabled BOOLEAN DEFAULT FALSE,
  two_factor_secret VARCHAR(255),
  web3_address VARCHAR(42),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted')),
  suspended_until TIMESTAMP,
  suspension_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_account_type ON users(account_type);
CREATE INDEX idx_users_status ON users(status);

-- Service Provider Profiles
CREATE TABLE service_provider_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  bio TEXT,
  tagline VARCHAR(255),
  service_categories TEXT[],
  hourly_rate DECIMAL(10, 2),
  currency VARCHAR(3) DEFAULT 'USD',
  service_radius INTEGER, -- miles
  years_of_experience INTEGER,
  languages TEXT[],
  response_time INTEGER, -- average in minutes
  completion_rate DECIMAL(5, 2), -- percentage
  accepts_time_credits BOOLEAN DEFAULT TRUE,
  insurance_verified BOOLEAN DEFAULT FALSE,
  background_check_verified BOOLEAN DEFAULT FALSE,
  business_license VARCHAR(255),
  tax_id VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Services
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  subcategory VARCHAR(100),
  tags TEXT[],
  pricing_type VARCHAR(20) CHECK (pricing_type IN ('hourly', 'fixed', 'package', 'subscription')),
  base_price DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  time_credits_accepted BOOLEAN DEFAULT FALSE,
  time_credits_rate DECIMAL(10, 2),
  duration INTEGER, -- minutes
  location_type VARCHAR(20) CHECK (location_type IN ('on_site', 'remote', 'both')),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  images TEXT[],
  videos TEXT[],
  featured BOOLEAN DEFAULT FALSE,
  active BOOLEAN DEFAULT TRUE,
  view_count INTEGER DEFAULT 0,
  booking_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_services_provider ON services(provider_id);
CREATE INDEX idx_services_category ON services(category);
CREATE INDEX idx_services_active ON services(active);
CREATE INDEX idx_services_location ON services USING GIST (ll_to_earth(latitude, longitude));

-- Service Requests
CREATE TABLE service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  budget_min DECIMAL(10, 2),
  budget_max DECIMAL(10, 2),
  currency VARCHAR(3) DEFAULT 'USD',
  preferred_dates JSONB,
  urgency VARCHAR(20) CHECK (urgency IN ('low', 'medium', 'high', 'urgent')),
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'bidding', 'accepted', 'completed', 'cancelled')),
  attachments TEXT[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_service_requests_client ON service_requests(client_id);
CREATE INDEX idx_service_requests_status ON service_requests(status);
CREATE INDEX idx_service_requests_category ON service_requests(category);

-- Bids
CREATE TABLE bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  proposed_price DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  estimated_duration INTEGER, -- minutes
  available_dates JSONB,
  message TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_bids_service_request ON bids(service_request_id);
CREATE INDEX idx_bids_provider ON bids(provider_id);
CREATE INDEX idx_bids_status ON bids(status);

-- Bookings
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID REFERENCES services(id),
  service_request_id UUID REFERENCES service_requests(id),
  client_id UUID NOT NULL REFERENCES users(id),
  provider_id UUID NOT NULL REFERENCES users(id),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show', 'disputed')),
  scheduled_date TIMESTAMP NOT NULL,
  duration INTEGER NOT NULL, -- minutes
  location_type VARCHAR(20),
  location_address TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  base_price DECIMAL(10, 2) NOT NULL,
  additional_fees JSONB,
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  time_credits DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
  notes TEXT,
  attachments TEXT[],
  confirmation_code VARCHAR(20) UNIQUE,
  recurring_schedule JSONB,
  parent_booking_id UUID REFERENCES bookings(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  cancelled_at TIMESTAMP
);

CREATE INDEX idx_bookings_client ON bookings(client_id);
CREATE INDEX idx_bookings_provider ON bookings(provider_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_scheduled_date ON bookings(scheduled_date);
CREATE INDEX idx_bookings_confirmation_code ON bookings(confirmation_code);

-- Payments
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  payer_id UUID NOT NULL REFERENCES users(id),
  payee_id UUID NOT NULL REFERENCES users(id),
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  payment_method_type VARCHAR(20) CHECK (payment_method_type IN ('credit_card', 'debit_card', 'bank_account', 'paypal', 'crypto')),
  payment_provider VARCHAR(50),
  transaction_id VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
  platform_fee DECIMAL(10, 2),
  processing_fee DECIMAL(10, 2),
  net_amount DECIMAL(10, 2),
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_payments_payer ON payments(payer_id);
CREATE INDEX idx_payments_payee ON payments(payee_id);
CREATE INDEX idx_payments_status ON payments(status);

-- Escrow
CREATE TABLE escrow_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  client_id UUID NOT NULL REFERENCES users(id),
  provider_id UUID NOT NULL REFERENCES users(id),
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  status VARCHAR(20) DEFAULT 'created' CHECK (status IN ('created', 'funded', 'released', 'refunded', 'disputed')),
  smart_contract_address VARCHAR(42),
  blockchain_tx_hash VARCHAR(66),
  auto_release_days INTEGER DEFAULT 7,
  requires_approval BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  funded_at TIMESTAMP,
  released_at TIMESTAMP
);

CREATE INDEX idx_escrow_booking ON escrow_accounts(booking_id);
CREATE INDEX idx_escrow_status ON escrow_accounts(status);

-- Escrow Milestones
CREATE TABLE escrow_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  escrow_id UUID NOT NULL REFERENCES escrow_accounts(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  percentage DECIMAL(5, 2),
  due_date TIMESTAMP,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'approved', 'released')),
  completed_at TIMESTAMP,
  approved_at TIMESTAMP,
  released_at TIMESTAMP
);

CREATE INDEX idx_milestones_escrow ON escrow_milestones(escrow_id);

-- Time Bank Accounts
CREATE TABLE time_bank_accounts (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance DECIMAL(10, 2) DEFAULT 0,
  pending_credits DECIMAL(10, 2) DEFAULT 0,
  total_earned DECIMAL(10, 2) DEFAULT 0,
  total_spent DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Time Credit Transactions
CREATE TABLE time_credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID REFERENCES users(id),
  to_user_id UUID REFERENCES users(id),
  amount DECIMAL(10, 2) NOT NULL,
  type VARCHAR(20) CHECK (type IN ('earn', 'spend', 'transfer', 'adjustment')),
  booking_id UUID REFERENCES bookings(id),
  community_bank_id UUID,
  description TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'reversed')),
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

CREATE INDEX idx_time_transactions_from ON time_credit_transactions(from_user_id);
CREATE INDEX idx_time_transactions_to ON time_credit_transactions(to_user_id);
CREATE INDEX idx_time_transactions_booking ON time_credit_transactions(booking_id);

-- Reviews
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  reviewer_id UUID NOT NULL REFERENCES users(id),
  reviewee_id UUID NOT NULL REFERENCES users(id),
  reviewer_type VARCHAR(20) CHECK (reviewer_type IN ('client', 'provider')),
  overall_rating DECIMAL(3, 2) CHECK (overall_rating >= 1 AND overall_rating <= 5),
  quality_rating DECIMAL(3, 2),
  punctuality_rating DECIMAL(3, 2),
  communication_rating DECIMAL(3, 2),
  value_rating DECIMAL(3, 2),
  comment TEXT,
  photos TEXT[],
  videos TEXT[],
  verified_purchase BOOLEAN DEFAULT TRUE,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'flagged', 'removed')),
  moderation_notes TEXT,
  sentiment_score DECIMAL(5, 4),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reviews_booking ON reviews(booking_id);
CREATE INDEX idx_reviews_reviewer ON reviews(reviewer_id);
CREATE INDEX idx_reviews_reviewee ON reviews(reviewee_id);
CREATE INDEX idx_reviews_status ON reviews(status);

-- Review Responses
CREATE TABLE review_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES users(id),
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_review_responses_review ON review_responses(review_id);

-- Reputation Scores
CREATE TABLE reputation_scores (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  overall_score DECIMAL(5, 2) DEFAULT 0,
  review_score DECIMAL(5, 2) DEFAULT 0,
  completion_rate DECIMAL(5, 2) DEFAULT 0,
  response_time_score DECIMAL(5, 2) DEFAULT 0,
  verification_score DECIMAL(5, 2) DEFAULT 0,
  experience_score DECIMAL(5, 2) DEFAULT 0,
  dispute_score DECIMAL(5, 2) DEFAULT 0,
  trust_level VARCHAR(20) DEFAULT 'new' CHECK (trust_level IN ('new', 'bronze', 'silver', 'gold', 'platinum')),
  total_reviews INTEGER DEFAULT 0,
  average_rating DECIMAL(3, 2) DEFAULT 0,
  blockchain_records TEXT[],
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Reputation Events
CREATE TABLE reputation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  event_type VARCHAR(50) CHECK (event_type IN ('review', 'completion', 'verification', 'dispute', 'fraud')),
  impact DECIMAL(5, 2), -- -100 to +100
  details JSONB,
  blockchain_tx_hash VARCHAR(66),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reputation_events_user ON reputation_events(user_id);
CREATE INDEX idx_reputation_events_type ON reputation_events(event_type);

-- Badges
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(255),
  category VARCHAR(50) CHECK (category IN ('verification', 'achievement', 'skill', 'milestone')),
  criteria JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Badges
CREATE TABLE user_badges (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  badge_id UUID REFERENCES badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  PRIMARY KEY (user_id, badge_id)
);

CREATE INDEX idx_user_badges_user ON user_badges(user_id);

-- Conversations
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(20) DEFAULT 'direct' CHECK (type IN ('direct', 'group', 'support')),
  booking_id UUID REFERENCES bookings(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Conversation Participants
CREATE TABLE conversation_participants (
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  unread_count INTEGER DEFAULT 0,
  last_read_at TIMESTAMP,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX idx_conversation_participants_user ON conversation_participants(user_id);

-- Messages (MongoDB for better performance)
-- Stored in MongoDB as:
-- {
--   _id: ObjectId,
--   conversationId: UUID,
--   senderId: UUID,
--   content: String,
--   type: String,
--   attachments: Array,
--   translatedContent: Object,
--   readBy: Array,
--   editedAt: Date,
--   deletedAt: Date,
--   createdAt: Date
-- }

-- Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  data JSONB,
  channels TEXT[],
  priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  read BOOLEAN DEFAULT FALSE,
  delivered BOOLEAN DEFAULT FALSE,
  delivery_status JSONB,
  scheduled_for TIMESTAMP,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_type ON notifications(type);

-- Notification Preferences
CREATE TABLE notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  push_enabled BOOLEAN DEFAULT TRUE,
  email_enabled BOOLEAN DEFAULT TRUE,
  sms_enabled BOOLEAN DEFAULT FALSE,
  type_preferences JSONB,
  quiet_hours_enabled BOOLEAN DEFAULT FALSE,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Disputes
CREATE TABLE disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  raised_by UUID NOT NULL REFERENCES users(id),
  against_user UUID NOT NULL REFERENCES users(id),
  category VARCHAR(50),
  description TEXT NOT NULL,
  evidence TEXT[],
  desired_outcome TEXT,
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'mediation', 'resolved', 'closed')),
  resolution TEXT,
  resolved_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP
);

CREATE INDEX idx_disputes_booking ON disputes(booking_id);
CREATE INDEX idx_disputes_raised_by ON disputes(raised_by);
CREATE INDEX idx_disputes_status ON disputes(status);

-- Fraud Reports
CREATE TABLE fraud_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reported_by UUID REFERENCES users(id),
  entity_type VARCHAR(50),
  entity_id UUID,
  reason TEXT,
  evidence TEXT[],
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'investigating', 'resolved', 'dismissed')),
  resolution TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP
);

CREATE INDEX idx_fraud_reports_entity ON fraud_reports(entity_type, entity_id);
CREATE INDEX idx_fraud_reports_status ON fraud_reports(status);

-- Fraud Analysis
CREATE TABLE fraud_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(50),
  entity_id UUID,
  risk_score DECIMAL(5, 2),
  risk_level VARCHAR(20) CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  indicators JSONB,
  recommendation VARCHAR(20) CHECK (recommendation IN ('approve', 'review', 'block')),
  confidence DECIMAL(5, 4),
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_fraud_analyses_entity ON fraud_analyses(entity_type, entity_id);
CREATE INDEX idx_fraud_analyses_risk_level ON fraud_analyses(risk_level);

-- Audit Logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id UUID,
  changes JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- System Configuration
CREATE TABLE system_config (
  key VARCHAR(100) PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Community Time Banks
CREATE TABLE community_time_banks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  radius INTEGER, -- miles
  member_count INTEGER DEFAULT 0,
  total_credits_circulating DECIMAL(10, 2) DEFAULT 0,
  exchange_rate DECIMAL(10, 2) DEFAULT 1.0,
  rules JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Community Bank Members
CREATE TABLE community_bank_members (
  bank_id UUID REFERENCES community_time_banks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (bank_id, user_id)
);

CREATE INDEX idx_community_members_user ON community_bank_members(user_id);
```

## Error Handling

### Error Response Format

```typescript
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    requestId: string;
    path: string;
  };
}
```

### Error Codes

```typescript
enum ErrorCode {
  // Authentication Errors (1000-1099)
  INVALID_CREDENTIALS = 'AUTH_1001',
  TOKEN_EXPIRED = 'AUTH_1002',
  TOKEN_INVALID = 'AUTH_1003',
  UNAUTHORIZED = 'AUTH_1004',
  EMAIL_NOT_VERIFIED = 'AUTH_1005',
  TWO_FACTOR_REQUIRED = 'AUTH_1006',
  
  // Validation Errors (2000-2099)
  VALIDATION_ERROR = 'VAL_2001',
  MISSING_REQUIRED_FIELD = 'VAL_2002',
  INVALID_FORMAT = 'VAL_2003',
  INVALID_VALUE = 'VAL_2004',
  
  // Resource Errors (3000-3099)
  NOT_FOUND = 'RES_3001',
  ALREADY_EXISTS = 'RES_3002',
  CONFLICT = 'RES_3003',
  
  // Business Logic Errors (4000-4099)
  INSUFFICIENT_BALANCE = 'BIZ_4001',
  BOOKING_CONFLICT = 'BIZ_4002',
  SERVICE_UNAVAILABLE = 'BIZ_4003',
  PAYMENT_FAILED = 'BIZ_4004',
  ESCROW_ERROR = 'BIZ_4005',
  
  // Rate Limiting (5000-5099)
  RATE_LIMIT_EXCEEDED = 'RATE_5001',
  
  // Server Errors (9000-9099)
  INTERNAL_ERROR = 'SRV_9001',
  SERVICE_UNAVAILABLE_ERROR = 'SRV_9002',
  DATABASE_ERROR = 'SRV_9003'
}
```

### Global Error Handler

```typescript
class GlobalErrorHandler {
  handle(error: Error, req: Request, res: Response) {
    // Log error
    logger.error('Error occurred', {
      error: error.message,
      stack: error.stack,
      requestId: req.id,
      path: req.path,
      method: req.method,
      userId: req.user?.id
    });
    
    // Determine error type
    if (error instanceof ValidationError) {
      return this.handleValidationError(error, req, res);
    }
    
    if (error instanceof AuthenticationError) {
      return this.handleAuthError(error, req, res);
    }
    
    if (error instanceof BusinessLogicError) {
      return this.handleBusinessError(error, req, res);
    }
    
    // Default to internal server error
    return res.status(500).json({
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message: 'An unexpected error occurred',
        timestamp: new Date().toISOString(),
        requestId: req.id,
        path: req.path
      }
    });
  }
  
  private handleValidationError(error: ValidationError, req: Request, res: Response) {
    return res.status(400).json({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: error.message,
        details: error.details,
        timestamp: new Date().toISOString(),
        requestId: req.id,
        path: req.path
      }
    });
  }
}
```

### Circuit Breaker Pattern

```typescript
class CircuitBreaker {
  private failureCount = 0;
  private lastFailureTime?: Date;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  
  constructor(
    private threshold: number = 5,
    private timeout: number = 60000 // 1 minute
  ) {}
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (this.shouldAttemptReset()) {
        this.state = 'HALF_OPEN';
      } else {
        throw new ServiceUnavailableError('Circuit breaker is OPEN');
      }
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  private onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }
  
  private onFailure() {
    this.failureCount++;
    this.lastFailureTime = new Date();
    
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
    }
  }
  
  private shouldAttemptReset(): boolean {
    return this.lastFailureTime &&
      Date.now() - this.lastFailureTime.getTime() > this.timeout;
  }
}
```

### Retry Logic

```typescript
async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries: number;
    delay: number;
    backoff: 'linear' | 'exponential';
  }
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt < options.maxRetries) {
        const delay = options.backoff === 'exponential'
          ? options.delay * Math.pow(2, attempt)
          : options.delay * (attempt + 1);
        
        await sleep(delay);
      }
    }
  }
  
  throw lastError;
}
```

## Testing Strategy

### Unit Testing

```typescript
// Example: Service Provider Matching Test
describe('MatchingEngine', () => {
  let matchingEngine: MatchingEngine;
  
  beforeEach(() => {
    matchingEngine = new MatchingEngine();
  });
  
  describe('calculateMatch', () => {
    it('should return high score for perfect match', () => {
      const request = createMockRequest({
        category: 'plumbing',
        location: { lat: 40.7128, lon: -74.0060 },
        budget: { min: 50, max: 100 }
      });
      
      const provider = createMockProvider({
        skills: ['plumbing'],
        location: { lat: 40.7128, lon: -74.0060 },
        hourlyRate: 75,
        reputationScore: 95
      });
      
      const match = matchingEngine.calculateMatch(request, provider);
      
      expect(match.overallScore).toBeGreaterThan(90);
      expect(match.factors.locationScore).toBe(100);
      expect(match.factors.skillScore).toBe(100);
    });
    
    it('should penalize distance', () => {
      const request = createMockRequest({
        location: { lat: 40.7128, lon: -74.0060 }
      });
      
      const nearProvider = createMockProvider({
        location: { lat: 40.7128, lon: -74.0060 }
      });
      
      const farProvider = createMockProvider({
        location: { lat: 34.0522, lon: -118.2437 } // LA
      });
      
      const nearMatch = matchingEngine.calculateMatch(request, nearProvider);
      const farMatch = matchingEngine.calculateMatch(request, farProvider);
      
      expect(nearMatch.factors.locationScore).toBeGreaterThan(
        farMatch.factors.locationScore
      );
    });
  });
});
```

### Integration Testing

```typescript
// Example: Booking Flow Integration Test
describe('Booking Flow', () => {
  let app: Express;
  let db: PrismaClient;
  
  beforeAll(async () => {
    app = await createTestApp();
    db = new PrismaClient();
  });
  
  afterAll(async () => {
    await db.$disconnect();
  });
  
  it('should complete full booking flow', async () => {
    // 1. Create users
    const client = await createTestUser({ accountType: 'client' });
    const provider = await createTestUser({ accountType: 'provider' });
    
    // 2. Create service
    const service = await createTestService({ providerId: provider.id });
    
    // 3. Create booking
    const bookingResponse = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${client.token}`)
      .send({
        serviceId: service.id,
        scheduledDate: new Date(Date.now() + 86400000),
        duration: 120
      });
    
    expect(bookingResponse.status).toBe(201);
    const booking = bookingResponse.body;
    
    // 4. Process payment
    const paymentResponse = await request(app)
      .post('/api/v1/payments/process')
      .set('Authorization', `Bearer ${client.token}`)
      .send({
        bookingId: booking.id,
        paymentMethodId: client.defaultPaymentMethod
      });
    
    expect(paymentResponse.status).toBe(200);
    
    // 5. Complete booking
    const completeResponse = await request(app)
      .post(`/api/v1/bookings/${booking.id}/complete`)
      .set('Authorization', `Bearer ${provider.token}`);
    
    expect(completeResponse.status).toBe(200);
    
    // 6. Submit review
    const reviewResponse = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${client.token}`)
      .send({
        bookingId: booking.id,
        ratings: {
          overall: 5,
          quality: 5,
          punctuality: 5,
          communication: 5,
          value: 5
        },
        comment: 'Excellent service!'
      });
    
    expect(reviewResponse.status).toBe(201);
  });
});
```

### E2E Testing

```typescript
// Example: Cypress E2E Test
describe('Service Booking E2E', () => {
  beforeEach(() => {
    cy.login('client@example.com', 'password');
  });
  
  it('should book a service', () => {
    // Search for service
    cy.visit('/');
    cy.get('[data-testid="search-input"]').type('plumbing');
    cy.get('[data-testid="search-button"]').click();
    
    // Select service
    cy.get('[data-testid="service-card"]').first().click();
    
    // Book service
    cy.get('[data-testid="book-now-button"]').click();
    cy.get('[data-testid="date-picker"]').click();
    cy.get('[data-testid="date-option"]').first().click();
    cy.get('[data-testid="confirm-booking"]').click();
    
    // Verify booking confirmation
    cy.get('[data-testid="booking-confirmation"]').should('be.visible');
    cy.get('[data-testid="confirmation-code"]').should('exist');
  });
});
```

### Load Testing

```typescript
// Example: k6 Load Test
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp up to 100 users
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '2m', target: 200 }, // Ramp up to 200 users
    { duration: '5m', target: 200 }, // Stay at 200 users
    { duration: '2m', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.01'],   // Error rate should be below 1%
  },
};

export default function () {
  // Search services
  const searchResponse = http.get('https://api.example.com/api/v1/search/services?q=plumbing');
  check(searchResponse, {
    'search status is 200': (r) => r.status === 200,
    'search response time < 500ms': (r) => r.timings.duration < 500,
  });
  
  sleep(1);
  
  // Get service details
  const serviceId = JSON.parse(searchResponse.body).results[0].id;
  const detailsResponse = http.get(`https://api.example.com/api/v1/services/${serviceId}`);
  check(detailsResponse, {
    'details status is 200': (r) => r.status === 200,
  });
  
  sleep(1);
}
```

## Security Considerations

### Authentication & Authorization

```typescript
// JWT Token Structure
interface JWTPayload {
  userId: string;
  email: string;
  accountType: string;
  permissions: string[];
  iat: number;
  exp: number;
}

// Role-Based Access Control
enum Permission {
  // User permissions
  USER_READ = 'user:read',
  USER_WRITE = 'user:write',
  USER_DELETE = 'user:delete',
  
  // Service permissions
  SERVICE_CREATE = 'service:create',
  SERVICE_READ = 'service:read',
  SERVICE_UPDATE = 'service:update',
  SERVICE_DELETE = 'service:delete',
  
  // Booking permissions
  BOOKING_CREATE = 'booking:create',
  BOOKING_READ = 'booking:read',
  BOOKING_UPDATE = 'booking:update',
  BOOKING_CANCEL = 'booking:cancel',
  
  // Admin permissions
  ADMIN_ALL = 'admin:*',
  MODERATION = 'moderation:*',
  SYSTEM_CONFIG = 'system:config'
}

const rolePermissions = {
  client: [
    Permission.USER_READ,
    Permission.USER_WRITE,
    Permission.SERVICE_READ,
    Permission.BOOKING_CREATE,
    Permission.BOOKING_READ,
    Permission.BOOKING_CANCEL
  ],
  provider: [
    Permission.USER_READ,
    Permission.USER_WRITE,
    Permission.SERVICE_CREATE,
    Permission.SERVICE_READ,
    Permission.SERVICE_UPDATE,
    Permission.SERVICE_DELETE,
    Permission.BOOKING_READ,
    Permission.BOOKING_UPDATE
  ],
  admin: [Permission.ADMIN_ALL]
};

// Authorization Middleware
function requirePermission(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    if (!user.permissions.includes(permission) && 
        !user.permissions.includes(Permission.ADMIN_ALL)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    
    next();
  };
}
```

### Data Encryption

```typescript
// Encryption Service
class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private key: Buffer;
  
  constructor() {
    this.key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
  }
  
  encrypt(text: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  }
  
  decrypt(encryptedText: string): string {
    const [ivHex, authTagHex, encrypted] = encryptedText.split(':');
    
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv);
    
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}

// Sensitive Data Encryption
async function encryptSensitiveData(user: User): Promise<User> {
  const encryptionService = new EncryptionService();
  
  return {
    ...user,
    phoneNumber: user.phoneNumber 
      ? encryptionService.encrypt(user.phoneNumber)
      : null,
    taxId: user.taxId
      ? encryptionService.encrypt(user.taxId)
      : null
  };
}
```

### Rate Limiting

```typescript
// Redis-based Rate Limiter
class RateLimiter {
  constructor(private redis: Redis) {}
  
  async checkLimit(
    key: string,
    limit: number,
    window: number // seconds
  ): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
    const now = Date.now();
    const windowStart = now - (window * 1000);
    
    // Remove old entries
    await this.redis.zremrangebyscore(key, 0, windowStart);
    
    // Count requests in current window
    const count = await this.redis.zcard(key);
    
    if (count >= limit) {
      const oldestEntry = await this.redis.zrange(key, 0, 0, 'WITHSCORES');
      const resetAt = new Date(parseInt(oldestEntry[1]) + (window * 1000));
      
      return {
        allowed: false,
        remaining: 0,
        resetAt
      };
    }
    
    // Add current request
    await this.redis.zadd(key, now, `${now}-${Math.random()}`);
    await this.redis.expire(key, window);
    
    return {
      allowed: true,
      remaining: limit - count - 1,
      resetAt: new Date(now + (window * 1000))
    };
  }
}

// Rate Limiting Middleware
function rateLimit(options: { limit: number; window: number }) {
  const limiter = new RateLimiter(redis);
  
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = `rate_limit:${req.user?.id || req.ip}:${req.path}`;
    
    const result = await limiter.checkLimit(key, options.limit, options.window);
    
    res.setHeader('X-RateLimit-Limit', options.limit);
    res.setHeader('X-RateLimit-Remaining', result.remaining);
    res.setHeader('X-RateLimit-Reset', result.resetAt.toISOString());
    
    if (!result.allowed) {
      return res.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests',
          retryAfter: result.resetAt
        }
      });
    }
    
    next();
  };
}
```

### Input Validation & Sanitization

```typescript
// Zod Validation Schemas
const createServiceSchema = z.object({
  title: z.string().min(5).max(255),
  description: z.string().min(20).max(5000),
  category: z.string(),
  subcategory: z.string().optional(),
  tags: z.array(z.string()).max(10),
  pricingType: z.enum(['hourly', 'fixed', 'package', 'subscription']),
  basePrice: z.number().positive().max(10000),
  currency: z.string().length(3),
  duration: z.number().positive().max(480),
  locationType: z.enum(['on_site', 'remote', 'both']),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional()
});

// Validation Middleware
function validateRequest(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: error.errors
          }
        });
      }
      next(error);
    }
  };
}

// XSS Protection
function sanitizeInput(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}
```

### SQL Injection Prevention

```typescript
// Using Prisma ORM (parameterized queries)
async function getUserByEmail(email: string): Promise<User | null> {
  // Prisma automatically parameterizes queries
  return await prisma.user.findUnique({
    where: { email }
  });
}

// Raw query with parameterization (when needed)
async function customQuery(userId: string) {
  return await prisma.$queryRaw`
    SELECT * FROM users 
    WHERE id = ${userId}
    AND status = 'active'
  `;
}
```

### CORS Configuration

```typescript
const corsOptions = {
  origin: (origin: string, callback: Function) => {
    const allowedOrigins = [
      process.env.FRONTEND_URL,
      process.env.MOBILE_APP_URL,
      'https://app.example.com',
      'https://admin.example.com'
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining'],
  maxAge: 86400 // 24 hours
};

app.use(cors(corsOptions));
```

### Content Security Policy

```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://maps.googleapis.com'],
      connectSrc: ["'self'", 'https://api.example.com', 'wss://api.example.com'],
      frameSrc: ["'self'", 'https://www.youtube.com'],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));
```

## Performance Optimization

### Caching Strategy

```typescript
// Multi-layer Caching
class CacheService {
  constructor(
    private redis: Redis,
    private memoryCache: NodeCache
  ) {}
  
  async get<T>(key: string): Promise<T | null> {
    // L1: Memory cache (fastest)
    const memoryValue = this.memoryCache.get<T>(key);
    if (memoryValue) {
      return memoryValue;
    }
    
    // L2: Redis cache
    const redisValue = await this.redis.get(key);
    if (redisValue) {
      const parsed = JSON.parse(redisValue);
      this.memoryCache.set(key, parsed, 60); // Cache in memory for 1 min
      return parsed;
    }
    
    return null;
  }
  
  async set<T>(key: string, value: T, ttl: number): Promise<void> {
    // Set in both caches
    this.memoryCache.set(key, value, Math.min(ttl, 300)); // Max 5 min in memory
    await this.redis.setex(key, ttl, JSON.stringify(value));
  }
  
  async invalidate(pattern: string): Promise<void> {
    // Invalidate memory cache
    this.memoryCache.flushAll();
    
    // Invalidate Redis cache
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}

// Cache Middleware
function cacheResponse(ttl: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = `cache:${req.path}:${JSON.stringify(req.query)}`;
    
    const cached = await cacheService.get(key);
    if (cached) {
      return res.json(cached);
    }
    
    // Override res.json to cache response
    const originalJson = res.json.bind(res);
    res.json = (data: any) => {
      cacheService.set(key, data, ttl);
      return originalJson(data);
    };
    
    next();
  };
}
```

### Database Query Optimization

```typescript
// Efficient Pagination
async function getPaginatedServices(page: number, limit: number) {
  // Use cursor-based pagination for better performance
  const cursor = page > 1 ? await getCursor(page, limit) : undefined;
  
  return await prisma.service.findMany({
    take: limit,
    skip: cursor ? 1 : 0,
    cursor: cursor ? { id: cursor } : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      provider: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          reputationScore: true
        }
      }
    }
  });
}

// Batch Loading (DataLoader pattern)
class ServiceLoader {
  private loader: DataLoader<string, Service>;
  
  constructor() {
    this.loader = new DataLoader(async (ids: string[]) => {
      const services = await prisma.service.findMany({
        where: { id: { in: ids } }
      });
      
      const serviceMap = new Map(services.map(s => [s.id, s]));
      return ids.map(id => serviceMap.get(id));
    });
  }
  
  load(id: string): Promise<Service> {
    return this.loader.load(id);
  }
}

// Database Connection Pooling
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  },
  log: ['query', 'error', 'warn'],
  errorFormat: 'pretty'
});

// Connection pool configuration in DATABASE_URL:
// postgresql://user:password@localhost:5432/db?connection_limit=20&pool_timeout=10
```

### CDN & Asset Optimization

```typescript
// Image Optimization
async function optimizeAndUploadImage(file: Buffer, options: ImageOptions) {
  // Resize and compress
  const optimized = await sharp(file)
    .resize(options.width, options.height, {
      fit: 'cover',
      withoutEnlargement: true
    })
    .webp({ quality: 80 })
    .toBuffer();
  
  // Upload to S3 with CloudFront
  const key = `images/${generateId()}.webp`;
  await s3.putObject({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    Body: optimized,
    ContentType: 'image/webp',
    CacheControl: 'public, max-age=31536000', // 1 year
    Metadata: {
      originalName: file.originalname
    }
  });
  
  return `${process.env.CDN_URL}/${key}`;
}

// Generate multiple sizes
async function generateImageSizes(file: Buffer) {
  const sizes = [
    { name: 'thumbnail', width: 150, height: 150 },
    { name: 'small', width: 400, height: 400 },
    { name: 'medium', width: 800, height: 800 },
    { name: 'large', width: 1200, height: 1200 }
  ];
  
  const urls = await Promise.all(
    sizes.map(size => optimizeAndUploadImage(file, size))
  );
  
  return Object.fromEntries(
    sizes.map((size, i) => [size.name, urls[i]])
  );
}
```

## Deployment & Infrastructure

### Docker Configuration

```dockerfile
# Backend Service Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

### Kubernetes Deployment

```yaml
# Service Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api-service
  template:
    metadata:
      labels:
        app: api-service
    spec:
      containers:
      - name: api
        image: registry.example.com/api-service:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-credentials
              key: url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: redis-credentials
              key: url
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: api-service
spec:
  selector:
    app: api-service
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: LoadBalancer
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-service
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### CI/CD Pipeline

```yaml
# GitHub Actions Workflow
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run linter
        run: npm run lint
      
      - name: Run tests
        run: npm test
      
      - name: Run integration tests
        run: npm run test:integration
        env:
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
          REDIS_URL: ${{ secrets.TEST_REDIS_URL }}
  
  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v1
      
      - name: Build and push Docker image
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          ECR_REPOSITORY: api-service
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG .
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG
          docker tag $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG $ECR_REGISTRY/$ECR_REPOSITORY:latest
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:latest
  
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Kubernetes
        uses: azure/k8s-deploy@v4
        with:
          manifests: |
            k8s/deployment.yaml
            k8s/service.yaml
          images: |
            ${{ secrets.ECR_REGISTRY }}/api-service:${{ github.sha }}
          kubectl-version: 'latest'
```

This completes the comprehensive design document. The design covers all major aspects of the Local Service Exchange Network platform with extensive technical details, code examples, and best practices.
