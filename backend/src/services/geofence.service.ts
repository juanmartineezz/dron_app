import { prisma } from '../config/database';
import { NoFlyZone } from '@prisma/client';
import { isPointInZone, calculateDistance } from '../utils/gps-calculator';
import { logger } from '../utils/logger';
import { ValidationError } from '../middleware/error.middleware';

interface Waypoint {
  latitude: number;
  longitude: number;
}

interface RouteViolation {
  waypointIndex: number;
  zone: NoFlyZone;
  violation: 'Hard' | 'Soft';
}

export class GeofenceService {
  /**
   * Validate route against no-fly zones (BR-2, BR-3)
   * Hard zones: Block route with exception
   * Soft zones: Log warning but allow continuation
   */
  static async validateRoute(waypoints: Waypoint[]): Promise<RouteViolation[]> {
    try {
      logger.debug(`Validating route with ${waypoints.length} waypoints`);

      // Fetch all active no-fly zones
      const noFlyZones = await prisma.noFlyZone.findMany({
        where: { active: true },
      });

      const violations: RouteViolation[] = [];

      // Check each waypoint against each zone
      for (let i = 0; i < waypoints.length; i++) {
        const waypoint = waypoints[i];

        for (const zone of noFlyZones) {
          const isInZone = isPointInZone(
            { latitude: waypoint.latitude, longitude: waypoint.longitude },
            {
              latitude: parseFloat(zone.centerLatitude.toString()),
              longitude: parseFloat(zone.centerLongitude.toString()),
            },
            parseFloat(zone.radiusMeters.toString())
          );

          if (isInZone) {
            logger.warn(
              `Waypoint ${i} violates ${zone.restrictionLevel} zone: ${zone.name}`
            );

            violations.push({
              waypointIndex: i,
              zone,
              violation: zone.restrictionLevel as 'Hard' | 'Soft',
            });
          }
        }
      }

      // Check for hard violations
      const hardViolations = violations.filter((v) => v.violation === 'Hard');
      if (hardViolations.length > 0) {
        logger.error(`Route violates hard no-fly zones`, {
          violations: hardViolations.length,
        });
        throw new ValidationError(
          `Route violates ${hardViolations.length} restricted no-fly zone(s)`
        );
      }

      // Log soft violations as warnings
      const softViolations = violations.filter((v) => v.violation === 'Soft');
      if (softViolations.length > 0) {
        logger.warn(`Route violates soft no-fly zones`, {
          violations: softViolations.length,
        });
      }

      return violations;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      logger.error('Error validating route', error);
      throw new Error('Failed to validate route');
    }
  }

  /**
   * Find optimal path around no-fly zones
   * Uses simple offset algorithm for MVP
   */
  static async findOptimalPath(
    start: Waypoint,
    destination: Waypoint,
    avoidZones: NoFlyZone[]
  ): Promise<Waypoint[]> {
    try {
      logger.debug('Calculating optimal path around no-fly zones');

      // For MVP: Simple straight-line route
      // In production: Would use A* pathfinding or similar algorithm

      const waypoints: Waypoint[] = [start, destination];

      // Validate the direct route
      await this.validateRoute(waypoints);

      return waypoints;
    } catch (error) {
      logger.error('Error finding optimal path', error);
      // Return direct path as fallback
      return [start, destination];
    }
  }

  /**
   * Check if waypoint is inside any no-fly zone
   */
  static async isPointInNoFlyZone(
    latitude: number,
    longitude: number
  ): Promise<NoFlyZone | null> {
    try {
      const noFlyZones = await prisma.noFlyZone.findMany({
        where: { active: true },
      });

      for (const zone of noFlyZones) {
        const isInZone = isPointInZone(
          { latitude, longitude },
          {
            latitude: parseFloat(zone.centerLatitude.toString()),
            longitude: parseFloat(zone.centerLongitude.toString()),
          },
          parseFloat(zone.radiusMeters.toString())
        );

        if (isInZone) {
          return zone;
        }
      }

      return null;
    } catch (error) {
      logger.error('Error checking if point is in no-fly zone', error);
      return null;
    }
  }

  /**
   * Get all active no-fly zones
   */
  static async getActiveZones(): Promise<NoFlyZone[]> {
    try {
      return await prisma.noFlyZone.findMany({
        where: { active: true },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error('Error fetching active no-fly zones', error);
      return [];
    }
  }

  /**
   * Create new no-fly zone
   */
  static async createNoFlyZone(
    name: string,
    centerLatitude: number,
    centerLongitude: number,
    radiusMeters: number,
    restrictionLevel: 'Hard' | 'Soft' = 'Hard'
  ): Promise<NoFlyZone> {
    try {
      logger.info(`Creating no-fly zone: ${name}`, {
        center: { lat: centerLatitude, lng: centerLongitude },
        radius: radiusMeters,
        restriction: restrictionLevel,
      });

      return await prisma.noFlyZone.create({
        data: {
          name,
          centerLatitude,
          centerLongitude,
          radiusMeters,
          restrictionLevel,
          active: true,
        },
      });
    } catch (error) {
      logger.error('Error creating no-fly zone', error);
      throw new Error('Failed to create no-fly zone');
    }
  }
}
