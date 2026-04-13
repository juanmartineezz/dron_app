/**
 * Validation Utilities
 * Centralized validation functions for orders, drones, coordinates, etc.
 */

import Joi from 'joi';

/**
 * Validate order weight
 * Package must be between 0 and max payload
 */
export const validateOrderWeight = (weight: number, maxPayload: number = 20): boolean => {
  return weight > 0 && weight <= maxPayload;
};

/**
 * Validate GPS coordinates
 */
export const validateCoordinates = (latitude: number, longitude: number): boolean => {
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
};

/**
 * Validate batch of coordinates
 */
export const validateMultipleCoordinates = (coordinates: Array<{ lat: number; lng: number }>): boolean => {
  return coordinates.every(coord => validateCoordinates(coord.lat, coord.lng));
};

/**
 * Drone status validation
 */
const VALID_DRONE_STATUSES = [
  'Idle',
  'FlyingToPickup',
  'PickingUp',
  'FlyingToDelivery',
  'Delivering',
  'Returning',
  'Charging',
  'Maintenance',
  'Failed',
];

export const validateDroneStatus = (status: string): boolean => {
  return VALID_DRONE_STATUSES.includes(status);
};

/**
 * Order status validation
 */
const VALID_ORDER_STATUSES = [
  'Pending',
  'Assigned',
  'InTransit',
  'Delivered',
  'Failed',
  'Cancelled',
];

export const validateOrderStatus = (status: string): boolean => {
  return VALID_ORDER_STATUSES.includes(status);
};

/**
 * Email validation
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * UUID validation
 */
export const validateUUID = (uuid: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

/**
 * Battery level validation (0-100)
 */
export const validateBatteryLevel = (level: number): boolean => {
  return level >= 0 && level <= 100;
};

/**
 * Payload capacity validation
 */
export const validatePayloadCapacity = (capacity: number): boolean => {
  return capacity > 0 && capacity <= 100;
};

/**
 * Joi validation schemas
 */
export const createOrderSchema = Joi.object({
  customerName: Joi.string().min(2).max(255).required(),
  customerEmail: Joi.string().email().required(),
  pickupLatitude: Joi.number().min(-90).max(90).required(),
  pickupLongitude: Joi.number().min(-180).max(180).required(),
  deliveryLatitude: Joi.number().min(-90).max(90).required(),
  deliveryLongitude: Joi.number().min(-180).max(180).required(),
  packageWeightKg: Joi.number().positive().max(20).required(),
});

export const updateDroneStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...VALID_DRONE_STATUSES)
    .required(),
});

export const validateWithSchema = (data: any, schema: Joi.Schema): { error?: string; value?: any } => {
  const { error, value } = schema.validate(data, { abortEarly: true });
  if (error) {
    return { error: error.details[0].message };
  }
  return { value };
};
