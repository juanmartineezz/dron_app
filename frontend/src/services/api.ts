import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * API Service for Drone and Order management
 */
export const api = {
  // Drone endpoints
  drones: {
    getAll: () => apiClient.get('/drones'),
    getById: (id: string) => apiClient.get(`/drones/${id}`),
    getAvailable: () => apiClient.get('/drones/available'),
    getTelemetry: (id: string) => apiClient.get(`/drones/${id}/telemetry`),
  },

  // Order endpoints
  orders: {
    create: (orderData: {
      customerName: string;
      customerEmail: string;
      pickupLatitude: number;
      pickupLongitude: number;
      deliveryLatitude: number;
      deliveryLongitude: number;
      packageWeightKg: number;
    }) => apiClient.post('/orders', orderData),
    getAll: () => apiClient.get('/orders'),
    getById: (id: string) => apiClient.get(`/orders/${id}`),
    getTracking: (id: string) => apiClient.get(`/orders/${id}/tracking`),
    cancel: (id: string) => apiClient.put(`/orders/${id}/cancel`),
    getHistory: (id: string) => apiClient.get(`/orders/${id}/history`),
  },

  // Admin endpoints
  admin: {
    getDashboardStats: () => apiClient.get('/admin/dashboard/stats'),
    getAuditLogs: () => apiClient.get('/admin/audit-logs'),
    getSystemEvents: () => apiClient.get('/admin/system-events'),
    createNoFlyZone: (zoneData: {
      name: string;
      centerLatitude: number;
      centerLongitude: number;
      radiusMeters: number;
      restrictionLevel: 'Hard' | 'Soft';
    }) => apiClient.post('/admin/no-fly-zones', zoneData),
    getNoFlyZones: () => apiClient.get('/admin/no-fly-zones'),
    deleteNoFlyZone: (id: string) => apiClient.delete(`/admin/no-fly-zones/${id}`),
  },

  // Health endpoints
  health: {
    check: () => apiClient.get('/health'),
    detailed: () => apiClient.get('/health/detailed'),
  },
};

export default api;
