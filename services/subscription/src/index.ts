import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import subscriptionRoutes from './routes/subscription.routes';
import { errorMiddleware } from './middleware/error.middleware';
import { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';

dotenv.config();

const app = express();
const PORT = process.env.SUBSCRIPTION_SERVICE_PORT || 3010;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/subscriptions', subscriptionRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'subscription' });
});

app.use(errorMiddleware);

async function startServer() {
  await connectDatabase();
  await connectRedis();
  
  app.listen(PORT, () => {
    console.log(`Subscription service running on port ${PORT}`);
  });
}

startServer();

export default app;
