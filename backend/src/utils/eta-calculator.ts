/**
 * ETA Calculator Utilities
 * Calculates estimated time of arrival based on distance, speed, and battery level
 */

import { calculateDistance } from './gps-calculator';

interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Calculate ETA in minutes from current position to destination
 * Factors in drone speed, battery level, and weather conditions
 * @param currentPos - Current position of drone
 * @param destination - Destination coordinates
 * @param droneSpeedKmh - Drone speed in km/h
 * @param batteryLevel - Current battery level (0-100)
 * @returns ETA in minutes
 */
export const calculateETA = (
  currentPos: Coordinates,
  destination: Coordinates,
  droneSpeedKmh: number,
  batteryLevel: number
): number => {
  // Calculate distance
  const distanceKm = calculateDistance(
    currentPos.latitude,
    currentPos.longitude,
    destination.latitude,
    destination.longitude
  );

  // Base time = distance / speed * 60 (convert hours to minutes)
  const baseTimeMinutes = (distanceKm / droneSpeedKmh) * 60;

  // Apply battery factor - low battery increases time (drone flies slower)
  let batteryFactor = 1.0;
  if (batteryLevel < 20) {
    batteryFactor = 1.5; // Low battery: 50% slower
  } else if (batteryLevel < 50) {
    batteryFactor = 1.25; // Medium battery: 25% slower
  }

  const adjustedTime = baseTimeMinutes * batteryFactor;
  const etaMinutes = Math.ceil(adjustedTime);

  // Ensure minimum 1 minute
  return Math.max(1, etaMinutes);
};

/**
 * Calculate battery consumption for a flight segment
 * @param distanceKm - Distance in kilometers
 * @param batteryConsumptionPerKm - Battery % consumed per km
 * @returns Battery percentage consumed
 */
export const calculateBatteryConsumption = (
  distanceKm: number,
  batteryConsumptionPerKm: number = 2
): number => {
  return distanceKm * batteryConsumptionPerKm;
};

/**
 * Check if drone has sufficient battery for route
 * @param currentBattery - Current battery level (0-100)
 * @param requiredBattery - Required battery for route
 * @param safetyMargin - Safety margin percentage (default 10%)
 */
export const hasSufficientBattery = (
  currentBattery: number,
  requiredBattery: number,
  safetyMargin: number = 10
): boolean => {
  return currentBattery >= requiredBattery + safetyMargin;
};

/**
 * Estimate time to return to hub from current position
 * @param currentPos - Current position
 * @param hubPos - Hub position
 * @param droneSpeedKmh - Drone speed
 * @returns Time to hub in minutes
 */
export const timeToHub = (
  currentPos: Coordinates,
  hubPos: Coordinates,
  droneSpeedKmh: number
): number => {
  const distanceKm = calculateDistance(
    currentPos.latitude,
    currentPos.longitude,
    hubPos.latitude,
    hubPos.longitude
  );

  const timeMinutes = (distanceKm / droneSpeedKmh) * 60;
  return Math.ceil(timeMinutes);
};

/**
 * Calculate low battery warning threshold based on remaining distance
 * Returns true if drone should return to hub
 * @param currentBattery - Current battery level
 * @param distanceToDestinationKm - Distance to destination
 * @param distanceToHubKm - Distance to hub
 * @param consumptionPerKm - Battery consumption per km
 */
export const shouldReturnToHub = (
  currentBattery: number,
  distanceToDestinationKm: number,
  distanceToHubKm: number,
  consumptionPerKm: number = 2
): boolean => {
  const batteryNeededForDelivery =
    (distanceToDestinationKm + distanceToHubKm) * consumptionPerKm;

  return currentBattery < batteryNeededForDelivery;
};
