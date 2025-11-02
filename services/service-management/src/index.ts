import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import serviceRoutes from './routes/service.routes';
import { errorHandler } from './middleware/error.middleware';
import { logger } from './utils/logger';

const app = express();
const PORT = process.env.SERVICE_MANAGEMENT_PORT || 3005;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/services', serviceRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', service: 'service-management' });
});

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`Service Management service running on port ${PORT}`);
});

export default app;
