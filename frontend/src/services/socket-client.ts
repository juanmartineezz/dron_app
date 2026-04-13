import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'ws://localhost:3001';

let socket: Socket | null = null;

export const initializeSocket = (): Socket => {
  if (socket) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('✅ WebSocket connected:', socket!.id);
  });

  socket.on('disconnect', () => {
    console.log('❌ WebSocket disconnected');
  });

  socket.on('error', (error: any) => {
    console.error('🔴 WebSocket error:', error);
  });

  return socket;
};

export const getSocket = (): Socket | null => {
  return socket;
};

export const closeSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

/**
 * Socket.io event listeners
 */
export const socketEvents = {
  // Drone position updates (real-time)
  onDronePositionUpdate: (
    callback: (data: {
      droneId: string;
      latitude: number;
      longitude: number;
      altitude: number;
      batteryLevel: number;
      speed: number;
      timestamp: string;
    }) => void
  ) => {
    if (socket) {
      socket.on('drone:position-update', callback);
    }
  },

  // Drone status changes
  onDroneStatusChange: (
    callback: (data: {
      droneId: string;
      oldStatus: string;
      newStatus: string;
      timestamp: string;
    }) => void
  ) => {
    if (socket) {
      socket.on('drone:status-change', callback);
    }
  },

  // Order assigned to drone
  onOrderAssigned: (
    callback: (data: {
      orderId: string;
      droneId: string;
      estimatedDeliveryTime: string;
    }) => void
  ) => {
    if (socket) {
      socket.on('order:assigned', callback);
    }
  },

  // Order status update
  onOrderStatusUpdate: (
    callback: (data: {
      orderId: string;
      status: string;
      currentDronePosition: { lat: number; lng: number };
      timestamp: string;
    }) => void
  ) => {
    if (socket) {
      socket.on('order:status-update', callback);
    }
  },

  // Order delivered
  onOrderDelivered: (
    callback: (data: {
      orderId: string;
      droneId: string;
      actualDeliveryTime: string;
    }) => void
  ) => {
    if (socket) {
      socket.on('order:delivered', callback);
    }
  },

  // Failure alert
  onFailureAlert: (
    callback: (data: {
      droneId: string;
      failureType: string;
      message: string;
      recoveryAction: string;
      timestamp: string;
    }) => void
  ) => {
    if (socket) {
      socket.on('alert:failure', callback);
    }
  },

  // Weather warning
  onWeatherWarning: (
    callback: (data: {
      condition: string;
      affectedDrones: string[];
      timestamp: string;
    }) => void
  ) => {
    if (socket) {
      socket.on('alert:weather-warning', callback);
    }
  },

  // System event
  onSystemEvent: (
    callback: (data: {
      eventId: string;
      severity: string;
      message: string;
      timestamp: string;
    }) => void
  ) => {
    if (socket) {
      socket.on('system:event', callback);
    }
  },
};

/**
 * Socket.io event emitters (client -> server)
 */
export const socketEmit = {
  requestDroneList: () => {
    if (socket) {
      socket.emit('request:drone-list', {});
    }
  },

  requestOrderTracking: (orderId: string) => {
    if (socket) {
      socket.emit('request:order-tracking', { orderId });
    }
  },

  requestSystemStats: () => {
    if (socket) {
      socket.emit('request:system-stats', {});
    }
  },
};
