import { prisma } from '../config/database';
import { FlightEngineService } from '../services/flight-engine.service';
import { DeliveryService } from '../services/delivery.service';
import { FailureSimulationService } from '../services/failure-simulation.service';
import { logger } from '../utils/logger';
import type { Server } from 'socket.io';

/**
 * Flight Simulation Job
 * Runs every 3 seconds to:
 * 1. Update drone positions along flight routes
 * 2. Manage state transitions
 * 3. Update battery levels
 * 4. Detect waypoint arrivals
 * 5. Complete deliveries
 */
export const startFlightSimulationJob = (io: Server) => {
  logger.info('Starting flight simulation job (every 3 seconds)');

  setInterval(async () => {
    try {
      // Get all orders currently in transit
      const transitOrders = await prisma.order.findMany({
        where: {
          orderStatus: 'Assigned',
        },
        include: {
          assignedDrone: true,
        },
      });

      for (const order of transitOrders) {
        if (!order.assignedDrone) continue;

        const drone = order.assignedDrone;
        const flightRoute = await FlightEngineService.getFlightRoute(order.id);

        if (!flightRoute) continue;

        const waypoints = flightRoute.routeWaypoints as any[];

        try {
          // Update drone position
          const positionUpdate = await FlightEngineService.updateDronePosition(
            drone,
            order,
            0, // Current waypoint index (simplified for MVP)
            waypoints,
            io
          );

          // Check for state transitions based on progress
          const currentStatus = drone.currentStatus as string;

          // Simulate state machine transitions
          if (currentStatus === 'FlyingToPickup' && Math.random() > 0.7) {
            // Simulated arrival at pickup
            await FlightEngineService.transitionDroneStatus(
              drone.id,
              'PickingUp',
              order.id,
              io
            );

            // Simulate pickup duration
            setTimeout(async () => {
              await FlightEngineService.transitionDroneStatus(
                drone.id,
                'FlyingToDelivery',
                order.id,
                io
              );
            }, 5000);
          } else if (currentStatus === 'FlyingToDelivery' && positionUpdate.waypointReached) {
            // Arrived at delivery location
            await FlightEngineService.transitionDroneStatus(
              drone.id,
              'Delivering',
              order.id,
              io
            );

            // Simulate delivery and completion
            setTimeout(async () => {
              await DeliveryService.handleDeliveryCompletion(order, io);
            }, 3000);
          }

          // Inject potential failures (10% probability each cycle)
          await FailureSimulationService.injectFailure(drone, order, io);
        } catch (error) {
          logger.error(`Error updating position for drone ${drone.id}`, error);
        }
      }
    } catch (error) {
      logger.error('Error in flight simulation job', error);
    }
  }, 3000); // Run every 3 seconds
};
