'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSocket } from '@/hooks/useSocket';
import { DashboardStats } from '@/types';

export default function Home() {
  const socket = useSocket();
  const [stats, setStats] = useState<DashboardStats>({
    activeDrones: 0,
    activeDeliveries: 0,
    averageBattery: 0,
    totalDistance: 0,
    successRate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, []);

  return (
    <div className="min-h-screen bg-primary">
      {/* Header */}
      <header className="bg-secondary border-b border-slate-700 p-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-3xl font-bold text-blue-400">🚁 Drone Delivery System</h1>
          <nav className="flex gap-4">
            <Link href="/dashboard" className="btn-primary">
              Dashboard
            </Link>
            <Link href="/orders" className="btn-secondary">
              New Order
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Active Drones Card */}
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-400 mb-2">Active Drones</h3>
            <p className="text-3xl font-bold text-green-400">{stats.activeDrones}</p>
          </div>

          {/* Active Deliveries Card */}
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-400 mb-2">Active Deliveries</h3>
            <p className="text-3xl font-bold text-blue-400">{stats.activeDeliveries}</p>
          </div>

          {/* Average Battery Card */}
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-400 mb-2">Avg Battery</h3>
            <p className="text-3xl font-bold text-yellow-400">{stats.averageBattery}%</p>
          </div>

          {/* Success Rate Card */}
          <div className="card">
            <h3 className="text-sm font-semibold text-slate-400 mb-2">Success Rate</h3>
            <p className="text-3xl font-bold text-purple-400">{stats.successRate}%</p>
          </div>
        </div>

        {/* Welcome Section */}
        <div className="card mb-8">
          <h2 className="text-2xl font-bold mb-4">Welcome to the Autonomous Delivery System</h2>
          <p className="text-slate-300 mb-6">
            This platform manages autonomous drone deliveries with real-time tracking, weather integration, and intelligent failure recovery.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border border-slate-700 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-blue-400 mb-2">📊 Live Dashboard</h3>
              <p className="text-slate-300 mb-4">
                View all active drones and their real-time positions on the map.
              </p>
              <Link href="/dashboard" className="btn-primary">
                View Dashboard
              </Link>
            </div>

            <div className="border border-slate-700 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-green-400 mb-2">📦 New Delivery</h3>
              <p className="text-slate-300 mb-4">
                Create a new delivery order and have it automatically assigned to the optimal drone.
              </p>
              <Link href="/orders" className="btn-primary">
                Create Order
              </Link>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="card">
          <h2 className="text-2xl font-bold mb-6">Key Features</h2>
          <ul className="space-y-3 text-slate-300">
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span>Optimal drone selection based on location, battery, and capacity</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span>Real-time position updates every 3 seconds via WebSocket</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span>Weather condition checking with delivery rejection if stormy</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span>Intelligent failure recovery: redirect to hub or alternate routes</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span>No-fly zone enforcement with hard and soft restrictions</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span>Complete audit trail of all state changes and events</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span>Live ETA calculations with battery-aware adjustments</span>
            </li>
          </ul>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-secondary border-t border-slate-700 p-4 mt-12">
        <div className="max-w-7xl mx-auto text-center text-slate-400">
          <p>© 2024 Autonomous Drone Delivery System. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
