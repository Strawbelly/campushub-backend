import express, { Application } from 'express';
import { connectDatabase } from './config/database';
import { IAppConfig, loadClientOrigins, loadConfig } from './config/env';
import { corsMiddleware } from './middleware/cors';
import { errorHandler } from './middleware/errorHandler';
import healthRoutes from './routes/health.routes';
import reservationRoutes from './routes/reservation.routes';

const app: Application = express();

// First, so preflights are answered and error responses carry CORS headers too.
app.use(corsMiddleware(loadClientOrigins()));
app.use(express.json());
app.use('/api/v1', healthRoutes);
app.use('/api/v1', reservationRoutes);
app.use(errorHandler);

const startServer = async (): Promise<void> => {
  const config: IAppConfig = loadConfig();
  await connectDatabase(config.mongodbUri);
  app.listen(config.port, (): void => {
    process.stdout.write(`CampusHub API listening on port ${config.port}\n`);
  });
};

// Start only when run directly (npm run dev), not when imported by tests.
if (require.main === module) {
  startServer().catch((err: unknown): void => {
    const message: string = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Failed to start CampusHub API: ${message}\n`);
    process.exitCode = 1;
  });
}

export default app;
