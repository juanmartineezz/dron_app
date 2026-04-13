import express, { Express, Request, Response, NextFunction } from 'express';
import 'express-async-errors';
import cors from 'cors';
import { Server, Socket } from 'socket.io';
import http from 'http';
import dotenv from 'dotenv';

dotenv.config();

import { logger } from './utils/logger';
import { errorHandler } from './middleware/error.middleware';
import { requestLogger } from './middleware/logger.middleware';
import droneRoutes from './routes/drone.routes';
import orderRoutes from './routes/order.routes';
import adminRoutes from './routes/admin.routes';
import healthRoutes from './routes/health.routes';
import { initializeSocketEvents } from './events/socket-handlers';
import { startFlightSimulationJob } from './jobs/flight-simulation.job';
import { startFailureInjectionJob } from './jobs/failure-injection.job';

const app: Express = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.SOCKET_CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: process.env.SOCKET_CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(requestLogger);

// Attach io instance to app for use in routes
app.set('io', io);

// Routes
app.use('/api/drones', droneRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/health', healthRoutes);

// Socket.io Connection Handler
io.on('connection', (socket: Socket) => {
  logger.info(`Client connected: ${socket.id}`);

  // Initialize socket event handlers
  initializeSocketEvents(socket, io);

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });

  socket.on('error', (error) => {
    logger.error(`Socket error for ${socket.id}:`, error);
  });
});

// 404 Handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error Handling Middleware (must be last)
app.use(errorHandler);

// Initialize background jobs
function initializeJobs() {
  try {
    startFlightSimulationJob(io);
    startFailureInjectionJob(io);
    logger.info('Background jobs initialized successfully');
  } catch (error) {
    logger.error('Error initializing background jobs', error);
    throw error;
  }
}

export { app, server, io, initializeJobs };
