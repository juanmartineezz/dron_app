import { prisma } from '../config/database';
import { Drone, Order } from '@prisma/client';
import { FlightEngineService } from './flight-engine.service';
import { DeliveryService } from './delivery.service';
import { AuditService } from './audit.service';
import { logger } from '../utils/logger';
import { calculateDistance } from '../utils/gps-calculator';
import type { Server } from 'socket.io';

export class FailureSimulationService {
  /**
   * Inject random failure (UC-3: Failure Simulation)
   * 10% probability to trigger either LowBattery or Obstacle failure
   */
  static async injectFailure(drone: Drone, order: Order, io: Server): Promise<void> {
    try {
      // 10% failure probability
      const failureThreshold = 0.1;
      const randomValue = Math.random();

      if (randomValue > failureThreshold) {
        return; // No failure this cycle
      }

      logger.warn(`Failure injected for drone: ${drone.name}`, {
        droneId: drone.id,
        probability: randomValue,
      });

      // Randomly select failure type
      const failureTypes = ['LowBattery', 'Obstacle'];
      const failureType = failureTypes[Math.floor(Math.random() * failureTypes.length)];

      await this.handleFailure(drone, order, failureType, io);
    } catch (error) {
      logger.error('Error injecting failure', error);
    }
  }

  /**
   * Handle failure with recovery action (UC-3: Recovery)
   * LowBattery: Redirect to Hub
   * Obstacle: Compute Alternate Route
   */
  static async handleFailure(
    drone: Drone,
    order: Order,
    failureType: string,
    io: Server
  ): Promise<void> {
    try {
      logger.error(`Drone failure handled: ${failureType}`, {
        droneId: drone.id,
        orderId: order.id,
      });

      let recoveryAction = '';
      let recoveryMessage = '';

      if (failureType === 'LowBattery') {
        recoveryAction = 'Redirect to Hub';
        recoveryMessage = 'Battery critically low - redirecting to hub for charging';
        await this.redirectToHub(drone, order, io);
      } else if (failureType === 'Obstacle') {
        recoveryAction = 'Alternate Route';
        recoveryMessage = 'Obstacle detected - computing alternate route';
        await this.computeAlternateRoute(drone, order, io);
      }

      // Create system event
      await prisma.systemEvent.create({
        data: {
          eventCategory: 'Failure',
          eventType: failureType,
          severity: 'Error',
          droneId: drone.id,
          orderId: order.id,
          message: recoveryMessage,
          data: {
            failureType,
            recoveryAction,
            timestamp: new Date().toISOString(),
          },
        },
      });

      // Log to audit trail
      await AuditService.logFailureEvent(
        drone.id,
        failureType,
        recoveryAction,
        recoveryMessage
      );

      // Emit alert to clients
      io.emit('alert:failure', {
        droneId: drone.id,
        orderId: order.id,
        failureType,
        message: recoveryMessage,
        recoveryAction,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error('Error handling failure', error);
      throw new Error('Failed to handle failure');
    }
  }

  /**
   * Redirect drone to nearest hub for charging (LowBattery Recovery)
   */
  static async redirectToHub(
    drone: Drone,
    order: Order,
    io: Server
  ): Promise<void> {
    try {
      logger.warn(`Redirecting drone to hub: ${drone.name}`, {
        droneId: drone.id,
      });

      // Calculate distance to hub
      const distanceToHub = calculateDistance(
        parseFloat(drone.currentLatitude.toString()),
        parseFloat(drone.currentLongitude.toString()),
        parseFloat(drone.hubLatitude.toString()),
        parseFloat(drone.hubLongitude.toString())
      );

      logger.info(`Distance to hub: ${distanceToHub.toFixed(2)} km`);

      // Update drone status to Returning
      await FlightEngineService.transitionDroneStatus(
        drone.id,
        'Returning',
        order.id,
        io
      );

      // Mark delivery as failed
      await DeliveryService.handleDeliveryFailure(
        order,
        `Delivery aborted - drone redirected to hub for charging (Low Battery)`,
        io
      );

      // Emit specific alert for low battery
      io.emit('alert:low-battery', {
        droneId: drone.id,
        currentBattery: drone.batteryLevel,
        distanceToHub,
        action: 'Redirect to hub for charging',
      });
    } catch (error) {
      logger.error('Error redirecting to hub', error);
      throw new Error('Failed to redirect to hub');
    }
  }

  /**
   * Compute alternate route around detected obstacle
   */
  static async computeAlternateRoute(
    drone: Drone,
    order: Order,
    io: Server
  ): Promise<void> {
    try {
      logger.warn(`Computing alternate route for drone: ${drone.name}`, {
        droneId: drone.id,
      });

      // For MVP: Simple offset route
      const obstacleLatOffset = (Math.random() - 0.5) * 0.01; // ~1km offset
      const obstacleLngOffset = (Math.random() - 0.5) * 0.01;

      // Update flight route with alternate waypoints
      const flightRoute = await prisma.flightRoute.findUnique({
        where: { orderId: order.id },
      });

      if (flightRoute) {
        const currentWaypoints = flightRoute.routeWaypoints as any[];

        // Add alternate waypoint to avoid obstacle
        const alternateWaypoints = [
          ...currentWaypoints.slice(0, currentWaypoints.length / 2),
          {
            latitude: (currentWaypoints[Math.floor(currentWaypoints.length / 2)].latitude as number) + obstacleLatOffset,
            longitude: (currentWaypoints[Math.floor(currentWaypoints.length / 2)].longitude as number) + obstacleLngOffset,
          },
          ...currentWaypoints.slice(currentWaypoints.length / 2),
        ];

        await prisma.flightRoute.update({
          where: { orderId: order.id },
          data: {
            routeWaypoints: alternateWaypoints,
          },
        });

        logger.info(`Alternate route computed`, {
          droneId: drone.id,
          waypointCount: alternateWaypoints.length,
        });
      }

      // Continue delivery with new route
      // Note: Actual route update handled by flight simulation job

      // Emit alert about route change
      io.emit('alert:route-updated', {
        droneId: drone.id,
        orderId: order.id,
        reason: 'Obstacle avoided',
        newRoute: 'alternate_path_computed',
      });
    } catch (error) {
      logger.error('Error computing alternate route', error);
      // Continue with original route if alternate fails
    }
  }

  /**
   * Get failure statistics for reporting
   */
  static async getFailureStats(hours: number = 24) {
    try {
      const since = new Date();
      since.setHours(since.getHours() - hours);

      const failures = await prisma.systemEvent.findMany({
        where: {
          eventCategory: 'Failure',
          createdAt: {
            gte: since,
          },
        },
      });

      const stats = {
        totalFailures: failures.length,
        byType: {} as Record<string, number>,
        byDrone: {} as Record<string, number>,
      };

      for (const failure of failures) {
        const eventType = failure.eventType;
        const droneId = failure.droneId || 'unknown';

        stats.byType[eventType] = (stats.byType[eventType] || 0) + 1;
        stats.byDrone[droneId] = (stats.byDrone[droneId] || 0) + 1;
      }

      return stats;
    } catch (error) {
      logger.error('Error fetching failure stats', error);
      return {
        totalFailures: 0,
        byType: {},
        byDrone: {},
      };
    }
  }
}
