/**
 * GPS Calculator Utilities
 * Handles geospatial calculations using the Haversine formula and coordinate interpolation
 */

interface Coordinates {
  latitude: number;
  longitude: number;
}

interface Waypoint extends Coordinates {
  name?: string;
}

// Earth's radius in kilometers
const EARTH_RADIUS_KM = 6371;

/**
 * Calculate distance between two GPS coordinates using Haversine formula
 * Returns distance in kilometers
 */
export const calculateDistance = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = EARTH_RADIUS_KM * c;

  return distance;
};

/**
 * Convert degrees to radians
 */
const toRad = (degrees: number): number => {
  return (degrees * Math.PI) / 180;
};

/**
 * Convert radians to degrees
 */
const toDeg = (radians: number): number => {
  return (radians * 180) / Math.PI;
};

/**
 * Generate waypoints along the path between start and destination
 * @param start - Starting coordinates
 * @param destination - Destination coordinates
 * @param intervalKm - Interval between waypoints in kilometers
 * @returns Array of waypoints
 */
export const generateWaypoints = (
  start: Coordinates,
  destination: Coordinates,
  intervalKm: number = 0.5
): Waypoint[] => {
  const waypoints: Waypoint[] = [];
  const totalDistance = calculateDistance(
    start.latitude,
    start.longitude,
    destination.latitude,
    destination.longitude
  );

  const numberOfWaypoints = Math.ceil(totalDistance / intervalKm);

  for (let i = 0; i <= numberOfWaypoints; i++) {
    const progress = numberOfWaypoints > 0 ? i / numberOfWaypoints : 0;
    const waypoint = interpolatePosition(start, destination, Math.min(progress, 1));
    waypoints.push(waypoint);
  }

  return waypoints;
};

/**
 * Interpolate position between two coordinates based on progress (0-1)
 * Uses linear interpolation for simplicity in MVP
 * @param start - Starting coordinates
 * @param destination - Destination coordinates
 * @param progress - Progress from 0 (start) to 1 (destination)
 * @returns Interpolated coordinates
 */
export const interpolatePosition = (
  start: Coordinates,
  destination: Coordinates,
  progress: number
): Coordinates => {
  if (progress <= 0) return start;
  if (progress >= 1) return destination;

  // Linear interpolation (simple approach for MVP)
  const latitude = start.latitude + (destination.latitude - start.latitude) * progress;
  const longitude = start.longitude + (destination.longitude - start.longitude) * progress;

  return { latitude, longitude };
};

/**
 * Calculate bearing angle from point A to point B
 * Returns bearing in degrees (0-360)
 */
export const calculateBearing = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const dLng = toRad(lng2 - lng1);
  const lat1Rad = toRad(lat1);
  const lat2Rad = toRad(lat2);

  const y = Math.sin(dLng) * Math.cos(lat2Rad);
  const x =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLng);

  let bearing = toDeg(Math.atan2(y, x));
  bearing = (bearing + 360) % 360; // Normalize to 0-360

  return bearing;
};

/**
 * Check if a point is within a circular geofence
 * @param point - Point to check
 * @param center - Center of geofence
 * @param radiusMeters - Radius in meters
 */
export const isPointInZone = (
  point: Coordinates,
  center: Coordinates,
  radiusMeters: number
): boolean => {
  const distance = calculateDistance(
    point.latitude,
    point.longitude,
    center.latitude,
    center.longitude
  );

  // Convert distance to meters and check against radius
  return distance * 1000 <= radiusMeters;
};

/**
 * Check if drone has reached waypoint (within tolerance)
 * @param current - Current position
 * @param target - Target position
 * @param toleranceMeters - Tolerance in meters (default 50m)
 */
export const hasReachedWaypoint = (
  current: Coordinates,
  target: Coordinates,
  toleranceMeters: number = 50
): boolean => {
  return isPointInZone(current, target, toleranceMeters);
};

/**
 * Find next waypoint in array after current position
 * @param waypoints - Array of waypoints
 * @param current - Current position
 * @returns Index of next waypoint or -1 if destination reached
 */
export const findNextWaypoint = (
  waypoints: Waypoint[],
  current: Coordinates,
  toleranceMeters: number = 50
): number => {
  for (let i = 0; i < waypoints.length; i++) {
    if (!hasReachedWaypoint(current, waypoints[i], toleranceMeters)) {
      return i;
    }
  }
  return -1; // All waypoints reached
};
