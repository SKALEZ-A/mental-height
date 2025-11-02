import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import disputeRoutes from './routes/dispute.routes';
import { errorMiddleware } from './middleware/error.middleware';
import { requestLogger } from './middleware/logger.middleware';

dotenv.config();

const app = express();
const PORT = process.env.DISPUTE_SERVICE_PORT || 3009;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

app.use('/api/disputes', disputeRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'dispute' });
});

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Dispute service running on port ${PORT}`);
});

export default app;
