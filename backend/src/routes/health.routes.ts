import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';

const router = Router();

// Basic health check
router.get('/', async (req: Request, res: Response) => {
  try {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  } catch (error) {
    logger.error('Health check error', error);
    res.status(500).json({ status: 'unhealthy', error: 'Health check failed' });
  }
});

// Detailed health check
router.get('/detailed', async (req: Request, res: Response) => {
  try {
    // Test database connection
    await prisma.$executeRaw`SELECT 1`;

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: 'connected',
        api: 'running',
        socket: 'ready',
      },
      memory: process.memoryUsage(),
    });
  } catch (error) {
    logger.error('Detailed health check error', error);
    res.status(500).json({
      status: 'unhealthy',
      error: 'Health check failed',
      services: {
        database: 'disconnected',
        api: 'running',
        socket: 'unknown',
      },
    });
  }
});

export default router;
