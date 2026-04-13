import { prisma } from '../config/database';
import { Drone } from '@prisma/client';
import { calculateDistance } from '../utils/gps-calculator';
import { DeliveryUnavailableException, ValidationError } from '../middleware/error.middleware';
import { logger } from '../utils/logger';

interface Order {
  pickupLatitude: number;
  pickupLongitude: number;
  packageWeightKg: number;
}

export class OptimizationService {
  /**
   * Select optimal drone for delivery (UC-1: Optimal Selection)
   * Algorithm:
   * 1. Filter by status = "Idle"
   * 2. Filter by battery_level >= 30%
   * 3. Filter by max_payload_kg >= order.package_weight_kg
   * 4. Calculate distance from hub to pickup location
   * 5. Sort ascending by distance
   * 6. Select first (closest drone with capacity)
   */
  static async selectOptimalDrone(
    order: Order,
    hubLatitude: number,
    hubLongitude: number
  ): Promise<Drone> {
    try {
      logger.debug('Selecting optimal drone for order', {
        packageWeight: order.packageWeightKg,
        pickupLocation: { lat: order.pickupLatitude, lng: order.pickupLongitude },
      });

      // Fetch all idle drones (Filter 1)
      const idleDrones = await prisma.drone.findMany({
        where: {
          currentStatus: 'Idle',
        },
      });

      if (idleDrones.length === 0) {
        logger.warn('No idle drones available');
        throw new DeliveryUnavailableException('No idle drones available for delivery');
      }

      // Filter 2: Battery level >= 30%
      const goodBatteryDrones = idleDrones.filter((drone) => drone.batteryLevel >= 30);

      if (goodBatteryDrones.length === 0) {
        logger.warn('No drones with sufficient battery');
        throw new DeliveryUnavailableException('No drones with sufficient battery level');
      }

      // Filter 3: Max payload >= package weight
      const capableDrones = goodBatteryDrones.filter(
        (drone) => parseFloat(drone.maxPayloadKg.toString()) >= order.packageWeightKg
      );

      if (capableDrones.length === 0) {
        logger.warn('No drones with sufficient payload capacity', {
          packageWeight: order.packageWeightKg,
        });
        throw new DeliveryUnavailableException('No drones with sufficient payload capacity');
      }

      // Filter 4 & 5: Calculate distance and sort by closest
      const dronesWithDistance = capableDrones.map((drone) => ({
        drone,
        distance: calculateDistance(
          parseFloat(drone.hubLatitude.toString()),
          parseFloat(drone.hubLongitude.toString()),
          order.pickupLatitude,
          order.pickupLongitude
        ),
      }));

      dronesWithDistance.sort((a, b) => a.distance - b.distance);

      // Filter 6: Select closest drone
      const selectedDrone = dronesWithDistance[0].drone;

      logger.info(`Selected drone for delivery: ${selectedDrone.name}`, {
        droneId: selectedDrone.id,
        distance: dronesWithDistance[0].distance,
        battery: selectedDrone.batteryLevel,
      });

      return selectedDrone;
    } catch (error) {
      if (error instanceof DeliveryUnavailableException) {
        throw error;
      }
      logger.error('Error selecting optimal drone', error);
      throw new Error('Failed to select drone for delivery');
    }
  }

  /**
   * Calculate optimal route from start to destination avoiding no-fly zones
   */
  static async optimizeRoute(
    startLat: number,
    startLng: number,
    destinationLat: number,
    destinationLng: number
  ): Promise<Array<{ latitude: number; longitude: number }>> {
    try {
      // For MVP: Simple straight line route
      // In production: Would use A* algorithm with no-fly zones as obstacles

      const waypoints = [
        { latitude: startLat, longitude: startLng },
        { latitude: destinationLat, longitude: destinationLng },
      ];

      return waypoints;
    } catch (error) {
      logger.error('Error optimizing route', error);
      throw new Error('Failed to optimize route');
    }
  }

  /**
   * Evaluate drone suitability for delivery
   */
  static evaluateDroneSuitability(
    drone: Drone,
    packageWeightKg: number,
    pickupLatitude: number,
    pickupLongitude: number
  ): number {
    // Scoring system: higher score = better suited
    let score = 100;

    // Penalty for battery below 50%
    if (drone.batteryLevel < 50) {
      score -= (50 - drone.batteryLevel) * 0.5;
    }

    // Penalty for exceeding payload by small margin
    const payloadUtilization =
      packageWeightKg / parseFloat(drone.maxPayloadKg.toString());
    if (payloadUtilization < 0.5) {
      score -= (0.5 - payloadUtilization) * 20; // Over-capacity for small package
    }

    return Math.max(0, score);
  }
}
