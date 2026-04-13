'use client';

import { useEffect, useState } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { Drone, Order, DashboardStats } from '@/types';
import api from '@/services/api';

export default function Dashboard() {
  const socket = useSocket();
  const [drones, setDrones] = useState<Drone[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    activeDrones: 0,
    activeDeliveries: 0,
    averageBattery: 0,
    totalDistance: 0,
    successRate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch drones
      const droneResponse = await api.drones.getAll();
      setDrones(droneResponse.data.drones || []);

      // Fetch orders
      const orderResponse = await api.orders.getAll();
      setOrders((orderResponse.data.orders || []).slice(0, 10)); // Limit to 10

      // Fetch stats
      const statsResponse = await api.admin.getDashboardStats();
      setStats(statsResponse.data);
    } catch (error) {
      console.error('Error loading dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status === 'Idle') return 'bg-green-900 text-green-200';
    if (status.includes('Flying')) return 'bg-blue-900 text-blue-200';
    if (status === 'Charging') return 'bg-yellow-900 text-yellow-200';
    if (status === 'Failed') return 'bg-red-900 text-red-200';
    return 'bg-slate-700 text-slate-200';
  };

  return (
    <div className="min-h-screen bg-primary">
      {/* Header */}
      <header className="bg-secondary border-b border-slate-700 p-4 sticky top-0 z-50">
        <h1 className="text-2xl font-bold text-blue-400">Live Dashboard</h1>
        <p className="text-slate-400">Real-time monitoring of drones and deliveries</p>
      </header>

      {/* Main Content */}
      <main className="p-8">
        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-400">Active Drones</h3>
            <p className="text-3xl font-bold text-green-400 mt-2">{stats.activeDrones}</p>
          </div>
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-400">Deliveries</h3>
            <p className="text-3xl font-bold text-blue-400 mt-2">{stats.activeDeliveries}</p>
          </div>
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-400">Avg Battery</h3>
            <p className="text-3xl font-bold text-yellow-400 mt-2">{Math.round(stats.averageBattery)}%</p>
          </div>
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-400">Success Rate</h3>
            <p className="text-3xl font-bold text-purple-400 mt-2">{Math.round(stats.successRate)}%</p>
          </div>
        </div>

        {/* Map Placeholder */}
        <div className="card mb-8 h-96 flex items-center justify-center bg-secondary border-2 border-slate-600 rounded-lg">
          <div className="text-center">
            <p className="text-xl text-slate-400 mb-2">🗺️ Live Map</p>
            <p className="text-slate-500">Map visualization component coming soon</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Active Drones */}
          <div className="card">
            <h2 className="text-xl font-bold mb-4 border-b border-slate-700 pb-2">Active Drones</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {drones.length === 0 ? (
                <p className="text-slate-400 text-center py-4">No drones available</p>
              ) : (
                drones.map((drone) => (
                  <div key={drone.id} className="border border-slate-700 rounded p-3 hover:bg-slate-750">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-blue-400">{drone.name}</h3>
                        <p className="text-sm text-slate-400">{drone.model}</p>
                      </div>
                      <span className={`status-badge ${getStatusColor(drone.currentStatus)}`}>
                        {drone.currentStatus}
                      </span>
                    </div>
                    <div className="mt-2 flex justify-between text-sm">
                      <span className="text-slate-400">Battery: <span className="text-yellow-400">{drone.batteryLevel}%</span></span>
                      <span className="text-slate-400">Payload: <span className="text-green-400">{drone.maxPayloadKg}kg</span></span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Pos: {drone.currentLatitude.toFixed(4)}, {drone.currentLongitude.toFixed(4)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="card">
            <h2 className="text-xl font-bold mb-4 border-b border-slate-700 pb-2">Recent Orders</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {orders.length === 0 ? (
                <p className="text-slate-400 text-center py-4">No orders</p>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="border border-slate-700 rounded p-3 hover:bg-slate-750">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-blue-400">{order.orderNumber}</h3>
                        <p className="text-sm text-slate-400">{order.customerName}</p>
                      </div>
                      <span className={`status-badge ${getStatusColor(order.orderStatus)}`}>
                        {order.orderStatus}
                      </span>
                    </div>
                    <div className="mt-2 flex justify-between text-sm">
                      <span className="text-slate-400">Weight: <span className="text-green-400">{order.packageWeightKg}kg</span></span>
                      <span className="text-slate-400">Weather: <span className="text-yellow-400">{order.weatherCondition}</span></span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
