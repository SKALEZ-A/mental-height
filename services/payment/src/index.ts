import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { paymentRouter } from './routes/payment.routes';
import { escrowRouter } from './routes/escrow.routes';
import { timeBankRouter } from './routes/timeBank.routes';
import { invoiceRouter } from './routes/invoice.routes';
import { errorHandler } from './middleware/error.middleware';
import { requestLogger } from './middleware/logger.middleware';
import { rateLimiter } from './middleware/rateLimit.middleware';
import logger from './utils/logger';

dotenv.config();

const app = express();
const PORT = process.env.PAYMENT_SERVICE_PORT || 3004;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);
app.use(rateLimiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'payment-service', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/v1/payments', paymentRouter);
app.use('/api/v1/escrow', escrowRouter);
app.use('/api/v1/time-bank', timeBankRouter);
app.use('/api/v1/invoices', invoiceRouter);

// Error handling
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`Payment service listening on port ${PORT}`);
});

export default app;
