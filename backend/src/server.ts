import dotenv from 'dotenv';
import { server, initializeJobs } from './app';
import { logger } from './utils/logger';
import { prisma } from './config/database';

dotenv.config();

const PORT = process.env.PORT || 3001;

// Graceful shutdown handling
process.on('SIGTERM', async () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  server.close(async () => {
    logger.info('HTTP server closed');
    await prisma.$disconnect();
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  logger.info('SIGINT signal received: closing HTTP server');
  server.close(async () => {
    logger.info('HTTP server closed');
    await prisma.$disconnect();
    process.exit(0);
  });
});

// Start server
const start = async () => {
  try {
    // Test database connection
    await prisma.$executeRaw`SELECT 1`;
    logger.info('Database connection successful');

    // Initialize background jobs
    initializeJobs();

    server.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`WebSocket: ws://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
};

start();
