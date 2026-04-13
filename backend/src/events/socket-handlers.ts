import { Socket, Server } from 'socket.io';
import { logger } from '../utils/logger';

export const initializeSocketEvents = (socket: Socket, io: Server) => {
  /**
   * Handle drone list request
   */
  socket.on('request:drone-list', () => {
    logger.debug(`Drone list requested by ${socket.id}`);
    // Will be populated by services
    socket.emit('response:drone-list', { drones: [] });
  });

  /**
   * Handle order tracking subscription
   */
  socket.on('request:order-tracking', (data: { orderId: string }) => {
    const { orderId } = data;
    logger.debug(`Tracking requested for order ${orderId} by ${socket.id}`);

    // Join a room specific to this order
    const orderRoom = `order:${orderId}`;
    socket.join(orderRoom);

    // Emit confirmation
    socket.emit('response:tracking-subscribed', { orderId, status: 'subscribed' });
  });

  /**
   * Handle system statistics request
   */
  socket.on('request:system-stats', () => {
    logger.debug(`System stats requested by ${socket.id}`);
    // Will be populated by services
    socket.emit('response:system-stats', {
      activeDrones: 0,
      activeDeliveries: 0,
      averageBattery: 0,
      totalDistance: 0,
    });
  });

  /**
   * Handle disconnection
   */
  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
};

/**
 * Emit drone position update to all clients
 */
export const emitDronePositionUpdate = (
  io: Server,
  droneId: string,
  data: {
    latitude: number;
    longitude: number;
    altitude: number;
    timestamp: string;
    batteryLevel: number;
    speed: number;
  }
) => {
  io.emit('drone:position-update', {
    droneId,
    ...data,
  });
};

/**
 * Emit drone status change to all clients
 */
export const emitDroneStatusChange = (
  io: Server,
  droneId: string,
  oldStatus: string,
  newStatus: string
) => {
  io.emit('drone:status-change', {
    droneId,
    oldStatus,
    newStatus,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Emit order assigned event
 */
export const emitOrderAssigned = (
  io: Server,
  orderId: string,
  droneId: string,
  estimatedDeliveryTime: string
) => {
  const orderRoom = `order:${orderId}`;
  io.to(orderRoom).emit('order:assigned', {
    orderId,
    droneId,
    estimatedDeliveryTime,
  });
};

/**
 * Emit order status update
 */
export const emitOrderStatusUpdate = (
  io: Server,
  orderId: string,
  status: string,
  currentDronePosition: { lat: number; lng: number }
) => {
  const orderRoom = `order:${orderId}`;
  io.to(orderRoom).emit('order:status-update', {
    orderId,
    status,
    currentDronePosition,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Emit order delivered event
 */
export const emitOrderDelivered = (
  io: Server,
  orderId: string,
  droneId: string,
  actualDeliveryTime: string
) => {
  const orderRoom = `order:${orderId}`;
  io.to(orderRoom).emit('order:delivered', {
    orderId,
    droneId,
    actualDeliveryTime,
  });
};

/**
 * Emit failure alert
 */
export const emitFailureAlert = (
  io: Server,
  droneId: string,
  failureType: string,
  message: string,
  recoveryAction: string
) => {
  io.emit('alert:failure', {
    droneId,
    failureType,
    message,
    recoveryAction,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Emit weather warning
 */
export const emitWeatherWarning = (
  io: Server,
  condition: string,
  affectedDrones: string[]
) => {
  io.emit('alert:weather-warning', {
    condition,
    affectedDrones,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Emit system event
 */
export const emitSystemEvent = (
  io: Server,
  eventId: string,
  severity: string,
  message: string
) => {
  io.emit('system:event', {
    eventId,
    severity,
    message,
    timestamp: new Date().toISOString(),
  });
};
