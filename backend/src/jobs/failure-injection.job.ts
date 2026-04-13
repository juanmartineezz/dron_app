import { prisma } from '../config/database';
import { FailureSimulationService } from '../services/failure-simulation.service';
import { logger } from '../utils/logger';
import type { Server } from 'socket.io';

/**
 * Failure Injection Job
 * Runs every 5 seconds to randomly inject failures into flying drones
 * Handles 10% failure probability with recovery actions
 */
export const startFailureInjectionJob = (io: Server) => {
  logger.info('Starting failure injection job (every 5 seconds)');

  setInterval(async () => {
    try {
      // Get all orders currently assigned and in transit
      const activeOrders = await prisma.order.findMany({
        where: {
          orderStatus: { in: ['InTransit'] },
          assignedDroneId: { not: null },
        },
        include: {
          assignedDrone: true,
        },
      });

      for (const order of activeOrders) {
        if (!order.assignedDrone) continue;

        const drone = order.assignedDrone;

        // Only inject failures for flying drones
        if (!['FlyingToPickup', 'FlyingToDelivery'].includes(drone.currentStatus)) {
          continue;
        }

        try {
          // Run failure injection
          await FailureSimulationService.injectFailure(drone, order, io);
        } catch (error) {
          logger.error(`Error in failure injection for drone ${drone.id}`, error);
        }
      }
    } catch (error) {
      logger.error('Error in failure injection job', error);
    }
  }, 5000); // Run every 5 seconds
};
