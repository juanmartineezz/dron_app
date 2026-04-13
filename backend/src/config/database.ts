import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

export const prisma = new PrismaClient({
  log: ['warn', 'error'],
});

// Handle Prisma disconnection on process exit
process.on('exit', async () => {
  await prisma.$disconnect();
});

export default prisma;
