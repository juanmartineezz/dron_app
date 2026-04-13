/**
 * Drone Types
 */
export type DroneStatus =
  | 'Idle'
  | 'FlyingToPickup'
  | 'PickingUp'
  | 'FlyingToDelivery'
  | 'Delivering'
  | 'Returning'
  | 'Charging'
  | 'Maintenance'
  | 'Failed';

export interface Drone {
  id: string;
  name: string;
  model: string;
  batteryLevel: number;
  currentStatus: DroneStatus;
  currentLatitude: number;
  currentLongitude: number;
  maxPayloadKg: number;
  speedKmh: number;
  hubLatitude: number;
  hubLongitude: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Order Types
 */
export type OrderStatus = 'Pending' | 'Assigned' | 'InTransit' | 'Delivered' | 'Failed' | 'Cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  pickupLatitude: number;
  pickupLongitude: number;
  deliveryLatitude: number;
  deliveryLongitude: number;
  packageWeightKg: number;
  orderStatus: OrderStatus;
  assignedDroneId?: string;
  weatherCondition: string;
  estimatedDeliveryTime?: string;
  actualDeliveryTime?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Telemetry Types
 */
export interface PositionUpdate {
  droneId: string;
  latitude: number;
  longitude: number;
  altitude: number;
  batteryLevel: number;
  speed: number;
  timestamp: string;
}

export interface TelemetryData {
  id: string;
  droneId: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  batteryLevel?: number;
  temperature?: number;
  signalStrength?: number;
  timestamp: string;
}

/**
 * No-Fly Zone Types
 */
export type RestrictionLevel = 'Hard' | 'Soft';

export interface NoFlyZone {
  id: string;
  name: string;
  centerLatitude: number;
  centerLongitude: number;
  radiusMeters: number;
  restrictionLevel: RestrictionLevel;
  active: boolean;
  createdAt: string;
}

/**
 * Dashboard Stats
 */
export interface DashboardStats {
  activeDrones: number;
  activeDeliveries: number;
  averageBattery: number;
  totalDistance: number;
  successRate: number;
}

/**
 * UI Types
 */
export interface MapMarker {
  id: string;
  type: 'drone' | 'pickup' | 'delivery' | 'zone';
  latitude: number;
  longitude: number;
  label?: string;
  icon?: string;
}

export interface AlertMessage {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  timestamp: string;
  autoClose?: boolean;
}

/**
 * Filter Types
 */
export interface DroneFilter {
  status?: DroneStatus;
  minBattery?: number;
  maxBattery?: number;
  searchTerm?: string;
}

export interface OrderFilter {
  status?: OrderStatus;
  customer?: string;
  dateFrom?: string;
  dateTo?: string;
}
