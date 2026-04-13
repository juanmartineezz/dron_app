'use client';

import { useState } from 'react';
import { useSocket } from '@/hooks/useSocket';
import api from '@/services/api';
import Link from 'next/link';

export default function NewOrder() {
  const socket = useSocket();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    pickupLatitude: 63.4300,
    pickupLongitude: 10.3900,
    deliveryLatitude: 63.4200,
    deliveryLongitude: 10.4000,
    packageWeightKg: 2.5,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name.includes('Latitude') || name.includes('Longitude') || name.includes('Weight')
        ? parseFloat(value)
        : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await api.orders.create(formData);
      setMessage({ type: 'success', text: `✅ Order created successfully: ${response.data.order.orderNumber}` });

      // Reset form
      setFormData({
        customerName: '',
        customerEmail: '',
        pickupLatitude: 63.4300,
        pickupLongitude: 10.3900,
        deliveryLatitude: 63.4200,
        deliveryLongitude: 10.4000,
        packageWeightKg: 2.5,
      });

      // Redirect after 2 seconds
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 2000);
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to create order';
      setMessage({ type: 'error', text: `❌ ${errorMsg}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-primary">
      {/* Header */}
      <header className="bg-secondary border-b border-slate-700 p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-400">Create New Delivery Order</h1>
          <Link href="/dashboard" className="btn-secondary">
            ← Back to Dashboard
          </Link>
        </div>
      </header>

      {/* Form */}
      <main className="max-w-4xl mx-auto p-8">
        <div className="card">
          {message && (
            <div
              className={`mb-6 p-4 rounded-lg ${
                message.type === 'success'
                  ? 'bg-green-900 text-green-200 border border-green-700'
                  : 'bg-red-900 text-red-200 border border-red-700'
              }`}
            >
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer Information */}
            <div>
              <h2 className="text-lg font-bold mb-4 border-b border-slate-700 pb-2">Customer Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Name *</label>
                  <input
                    type="text"
                    name="customerName"
                    value={formData.customerName}
                    onChange={handleChange}
                    required
                    className="w-full bg-secondary border border-slate-600 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Email *</label>
                  <input
                    type="email"
                    name="customerEmail"
                    value={formData.customerEmail}
                    onChange={handleChange}
                    required
                    className="w-full bg-secondary border border-slate-600 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                    placeholder="john@example.com"
                  />
                </div>
              </div>
            </div>

            {/* Package Information */}
            <div>
              <h2 className="text-lg font-bold mb-4 border-b border-slate-700 pb-2">Package Information</h2>
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">
                  Package Weight (kg) * {formData.packageWeightKg > 20 && <span className="text-red-400">Max 20kg</span>}
                </label>
                <input
                  type="number"
                  name="packageWeightKg"
                  value={formData.packageWeightKg}
                  onChange={handleChange}
                  min="0.1"
                  max="20"
                  step="0.1"
                  required
                  className="w-full bg-secondary border border-slate-600 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                />
                <p className="text-xs text-slate-400 mt-1">Must be between 0.1 and 20 kg</p>
              </div>
            </div>

            {/* Pickup Location */}
            <div>
              <h2 className="text-lg font-bold mb-4 border-b border-slate-700 pb-2">Pickup Location</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Latitude *</label>
                  <input
                    type="number"
                    name="pickupLatitude"
                    value={formData.pickupLatitude}
                    onChange={handleChange}
                    step="0.0001"
                    required
                    className="w-full bg-secondary border border-slate-600 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Longitude *</label>
                  <input
                    type="number"
                    name="pickupLongitude"
                    value={formData.pickupLongitude}
                    onChange={handleChange}
                    step="0.0001"
                    required
                    className="w-full bg-secondary border border-slate-600 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Delivery Location */}
            <div>
              <h2 className="text-lg font-bold mb-4 border-b border-slate-700 pb-2">Delivery Location</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Latitude *</label>
                  <input
                    type="number"
                    name="deliveryLatitude"
                    value={formData.deliveryLatitude}
                    onChange={handleChange}
                    step="0.0001"
                    required
                    className="w-full bg-secondary border border-slate-600 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Longitude *</label>
                  <input
                    type="number"
                    name="deliveryLongitude"
                    value={formData.deliveryLongitude}
                    onChange={handleChange}
                    step="0.0001"
                    required
                    className="w-full bg-secondary border border-slate-600 rounded px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Order...' : 'Create Order'}
              </button>
              <Link href="/dashboard" className="btn-secondary">
                Cancel
              </Link>
            </div>
          </form>

          {/* Help Text */}
          <div className="mt-8 p-4 bg-secondary rounded border border-slate-700">
            <h3 className="font-semibold text-blue-400 mb-2">Tips:</h3>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Default coordinates are in Trondheim, Norway area</li>
              <li>• Package weight: 1-20 kg (larger packages = requires larger drones)</li>
              <li>• System will automatically select the best available drone</li>
              <li>• Weather check will reject if conditions are too severe</li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
