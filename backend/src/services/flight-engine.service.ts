import { prisma } from '../config/database';
import { Drone, Order, DroneStatus } from '@prisma/client';
import {
  generateWaypoints,
  interpolatePosition,
  hasReachedWaypoint,
  calculateDistance,
} from '../utils/gps-calculator';
import { calculateETA, calculateBatteryConsumption } from '../utils/eta-calculator';
import { AuditService } from './audit.service';
import { logger } from '../utils/logger';
import { ValidationError } from '../middleware/error.middleware';
import type { Server } from 'socket.io';

interface Waypoint {
  latitude: number;
  longitude: number;
}

export class FlightEngineService {
  /**
   * Initialize flight for a delivery order (UC-2: Flight Simulation Start)
   * Creates flight route and transitions drone to FlyingToPickup
   */
  static async initiateFlight(
    order: Order,
    drone: Drone,
    io: Server
  ): Promise<{ waypoints: Waypoint[]; flightDistance: number }> {
    try {
      logger.info(`Initiating flight for order ${order.orderNumber}`, {
        droneId: drone.id,
        orderId: order.id,
      });

      // Generate waypoints: hub -> pickup -> delivery -> hub
      const hubWaypoints = await generateWaypoints(
        { latitude: parseFloat(drone.hubLatitude.toString()), longitude: parseFloat(drone.hubLongitude.toString()) },
        { latitude: parseFloat(order.pickupLatitude.toString()), longitude: parseFloat(order.pickupLongitude.toString()) },
        0.5
      );

      const deliveryWaypoints = await generateWaypoints(
        { latitude: parseFloat(order.pickupLatitude.toString()), longitude: parseFloat(order.pickupLongitude.toString()) },
        { latitude: parseFloat(order.deliveryLatitude.toString()), longitude: parseFloat(order.deliveryLongitude.toString()) },
        0.5
      );

      const returnWaypoints = await generateWaypoints(
        { latitude: parseFloat(order.deliveryLatitude.toString()), longitude: parseFloat(order.deliveryLongitude.toString()) },
        { latitude: parseFloat(drone.hubLatitude.toString()), longitude: parseFloat(drone.hubLongitude.toString()) },
        0.5
      );

      const fullRoute = [...hubWaypoints, ...deliveryWaypoints, ...returnWaypoints];

      // Calculate total distance
      let totalDistance = 0;
      for (let i = 0; i < fullRoute.length - 1; i++) {
        totalDistance += calculateDistance(
          fullRoute[i].latitude,
          fullRoute[i].longitude,
          fullRoute[i + 1].latitude,
          fullRoute[i + 1].longitude
        );
      }

      // Create flight route record
      await prisma.flightRoute.create({
        data: {
          orderId: order.id,
          droneId: drone.id,
          routeWaypoints: fullRoute as any,
          distanceKm: totalDistance,
          estimatedDurationMinutes: Math.ceil((totalDistance / parseFloat(drone.speedKmh.toString())) * 60),
          optimizedFor: 'Speed',
        },
      });

      // Transition drone to FlyingToPickup
      await this.transitionDroneStatus(drone.id, 'FlyingToPickup', order.id, io);

      logger.info(`Flight initiated successfully`, {
        droneId: drone.id,
        orderId: order.id,
        totalDistance,
        waypointCount: fullRoute.length,
      });

      return {
        waypoints: fullRoute,
        flightDistance: totalDistance,
      };
    } catch (error) {
      logger.error('Error initiating flight', error);
      throw new Error('Failed to initiate flight');
    }
  }

  /**
   * Update drone position along route (UC-2: Position Update Every 3 Seconds)
   * Called by flight-simulation job every 3 seconds
   */
  static async updateDronePosition(
    drone: Drone,
    order: Order,
    currentWaypointIndex: number,
    waypoints: Waypoint[],
    io: Server
  ): Promise<{
    newLatitude: number;
    newLongitude: number;
    newWaypointIndex: number;
    waypointReached: boolean;
  }> {
    try {
      // Current drone position
      const current = {
        latitude: parseFloat(drone.currentLatitude.toString()),
        longitude: parseFloat(drone.currentLongitude.toString()),
      };

      // Calculate progress toward next waypoint
      const currentWaypoint = waypoints[currentWaypointIndex];
      const nextWaypoint = waypoints[currentWaypointIndex + 1];

      if (!nextWaypoint) {
        // Flight complete
        return {
          newLatitude: parseFloat(current.latitude.toString()),
          newLongitude: parseFloat(current.longitude.toString()),
          newWaypointIndex: currentWaypointIndex,
          waypointReached: true,
        };
      }

      const distanceToNext = calculateDistance(
        current.latitude,
        current.longitude,
        nextWaypoint.latitude,
        nextWaypoint.longitude
      );

      const droneSpeedKmh = parseFloat(drone.speedKmh.toString());
      const distanceTraveledInThreeSeconds = (droneSpeedKmh / 3600) * 3; // 3 seconds
      const progress = Math.min(
        1,
        (distanceTraveledInThreeSeconds / distanceToNext) + 0.1
      );

      // Interpolate new position
      const newPosition = interpolatePosition(current, nextWaypoint, progress);

      // Check if waypoint reached
      const waypointReached = hasReachedWaypoint(newPosition, nextWaypoint, 50);

      // Update battery (2% per km consumption)
      const batteryConsumption = calculateBatteryConsumption(distanceTraveledInThreeSeconds);
      const newBatteryLevel = Math.max(0, drone.batteryLevel - batteryConsumption);

      // Save updated drone position
      const updatedDrone = await prisma.drone.update({
        where: { id: drone.id },
        data: {
          currentLatitude: newPosition.latitude,
          currentLongitude: newPosition.longitude,
          batteryLevel: newBatteryLevel,
        },
      });

      // Create telemetry record
      await prisma.telemetryData.create({
        data: {
          droneId: drone.id,
          orderId: order.id,
          latitude: newPosition.latitude,
          longitude: newPosition.longitude,
          batteryLevel: newBatteryLevel,
          speedKmh: droneSpeedKmh,
        },
      });

      // Emit position update to clients
      io.emit('drone:position-update', {
        droneId: drone.id,
        latitude: newPosition.latitude,
        longitude: newPosition.longitude,
        batteryLevel: newBatteryLevel,
        speed: droneSpeedKmh,
        timestamp: new Date().toISOString(),
      });

      logger.debug(`Drone position updated: ${drone.name}`, {
        droneId: drone.id,
        position: newPosition,
        battery: newBatteryLevel,
        waypointReached,
      });

      return {
        newLatitude: newPosition.latitude,
        newLongitude: newPosition.longitude,
        newWaypointIndex: waypointReached ? currentWaypointIndex + 1 : currentWaypointIndex,
        waypointReached,
      };
    } catch (error) {
      logger.error('Error updating drone position', error);
      throw new Error('Failed to update drone position');
    }
  }

  /**
   * Transition drone to new status with audit logging
   */
  static async transitionDroneStatus(
    droneId: string,
    newStatus: string,
    orderId?: string,
    io?: Server
  ): Promise<Drone> {
    try {
      const drone = await prisma.drone.findUnique({
        where: { id: droneId },
      });

      if (!drone) {
        throw new ValidationError(`Drone ${droneId} not found`);
      }

      const oldStatus = drone.currentStatus;

      // Update drone status
      const updatedDrone = await prisma.drone.update({
        where: { id: droneId },
        data: {
          currentStatus: newStatus as DroneStatus,
        },
      });

      // Log state change
      await AuditService.logDroneStatusChange(
        droneId,
        oldStatus,
        newStatus
      );

      // Emit status change event
      if (io) {
        io.emit('drone:status-change', {
          droneId,
          oldStatus,
          newStatus,
          timestamp: new Date().toISOString(),
        });
      }

      logger.info(`Drone status transitioned: ${drone.name}`, {
        droneId,
        from: oldStatus,
        to: newStatus,
      });

      return updatedDrone;
    } catch (error) {
      logger.error('Error transitioning drone status', error);
      throw new Error('Failed to transition drone status');
    }
  }

  /**
   * Get flight route for order
   */
  static async getFlightRoute(orderId: string) {
    try {
      return await prisma.flightRoute.findUnique({
        where: { orderId },
      });
    } catch (error) {
      logger.error('Error fetching flight route', error);
      return null;
    }
  }
}
