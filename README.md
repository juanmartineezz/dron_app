# Autonomous Drone Delivery System

A full-stack web application for managing autonomous drone deliveries with real-time tracking, weather integration, and failure recovery.

## 🏗️ Architecture Overview

### Backend Stack
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Real-time**: Socket.io for WebSocket communication
- **Background Jobs**: node-cron for scheduled tasks

### Frontend Stack
- **Framework**: Next.js 14
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Mapping**: Leaflet
- **Real-time**: Socket.io Client

## 📋 Prerequisites

- Node.js 18+ and npm
- PostgreSQL 12+
- Git

## 🚀 Quick Start

### 1. Backend Setup

```bash
# Clone and enter backend directory
cd backend

# Install dependencies
npm install

# Create .env file from example
cp .env.example .env

# Configure your database URL in .env
# DATABASE_URL="postgresql://user:password@localhost:5432/drone_delivery"

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Seed initial data (test drones, no-fly zones, orders)
npm run seed

# Start backend development server
npm run dev
```

Backend will run on `http://localhost:3001`

### 2. Frontend Setup

```bash
# Enter frontend directory
cd frontend

# Install dependencies
npm install

# Create .env.local file
cp .env.local.example .env.local

# Start frontend development server
npm run dev
```

Frontend will run on `http://localhost:3000`

## 📚 Project Structure

```
delivery-drone-system/
├── backend/
│   ├── src/
│   │   ├── config/           # Database, Socket.io configuration
│   │   ├── services/         # Business logic (Delivery, Optimization, Flight Engine, etc.)
│   │   ├── routes/           # API endpoints
│   │   ├── jobs/             # Background tasks (flight simulation, failure injection)
│   │   ├── utils/            # Helper functions (GPS, ETA, validators)
│   │   ├── middleware/       # Error handling, logging
│   │   ├── events/           # WebSocket event handlers
│   │   └── seeds/            # Database seeding
│   ├── prisma/               # Database schema and migrations
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/              # Next.js pages and layout
│   │   ├── components/       # React components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── context/          # React Context providers
│   │   ├── services/         # API and WebSocket clients
│   │   └── types/            # TypeScript types
│   └── package.json
└── docs/                      # Documentation
```

## 🎯 Key Features

### Use Case 1: Delivery Request & Optimization
- ✅ Validate package weight (BR-1)
- ✅ Weather condition check (reject if Stormy)
- ✅ Optimal drone selection (closest with sufficient battery and capacity)
- ✅ Audit logging

### Use Case 2: Flight Simulation
- ✅ Drone state machine: Idle → FlyingToPickup → PickingUp → FlyingToDelivery → Delivering → Returning
- ✅ GPS position updates every 3 seconds
- ✅ Battery consumption simulation (2% per km)
- ✅ Waypoint detection and arrival handling

### Use Case 3: Failure Simulation & Recovery
- ✅ 10% probability random failure injection
- ✅ Failure types: LowBattery, Obstacle
- ✅ Recovery actions: Redirect to Hub, Alternate Route
- ✅ Complete audit trail

### Use Case 4: Real-Time Tracking
- ✅ Live drone position updates via WebSocket
- ✅ Order status updates
- ✅ ETA calculations
- ✅ Dynamic dashboard with live map

### Business Rules
- ✅ BR-1: Package weight validated against drone capacity
- ✅ BR-2: No-fly zones enforced (Hard and Soft restrictions)
- ✅ BR-3: Route validation with zone avoidance
- ✅ Complete audit logging for compliance

## 🔌 WebSocket Events

### Server → Client
- `drone:position-update` - Real-time drone position
- `drone:status-change` - Drone status transitions
- `order:assigned` - Order assigned to drone
- `order:status-update` - Order status changes
- `order:delivered` - Delivery completed
- `alert:failure` - Failure alert with recovery action
- `alert:weather-warning` - Weather warnings
- `system:event` - System events

### Client → Server
- `request:drone-list` - Request all drones
- `request:order-tracking` - Subscribe to order tracking
- `request:system-stats` - Request system statistics

## 🗄️ Database Schema

### Core Models
- **Drone**: name, model, battery_level, currentStatus, position, hub coordinates, max_payload
- **Order**: order_number, customer info, locations, weight, status, assigned_drone
- **NoFlyZone**: name, center coordinates, radius, restriction level
- **TelemetryData**: drone positioning, battery, sensor data
- **AuditLog**: complete state change history
- **SystemEvent**: failures, warnings, notifications

## 🔌 API Endpoints

### Drones
```
GET    /api/drones              # List all drones
GET    /api/drones/:id          # Get drone details
GET    /api/drones/available    # Get available drones
GET    /api/drones/:id/telemetry # Get telemetry history
```

### Orders
```
POST   /api/orders              # Create delivery request
GET    /api/orders              # List orders
GET    /api/orders/:id          # Get order details
GET    /api/orders/:id/tracking # Get real-time tracking
```

### Admin
```
GET    /api/admin/dashboard/stats # System statistics
GET    /api/admin/audit-logs      # Audit logs
GET    /api/admin/system-events   # System events
POST   /api/admin/no-fly-zones    # Create no-fly zone
GET    /api/admin/no-fly-zones    # List zones
DELETE /api/admin/no-fly-zones/:id # Delete zone
```

### Health
```
GET    /api/health              # Basic health check
GET    /api/health/detailed     # Detailed metrics
```

## 📊 Test Data

### Test Drones (seeded at central hub)
1. **Drone-01**: SkyLifter, 95% battery, 5kg capacity
2. **Drone-02**: SwiftDelivery, 40% battery, 2kg capacity
3. **Drone-03**: HeavyHauler, 80% battery, 10kg capacity

### No-Fly Zones (seeded)
1. Downtown Restricted Area (Hard)
2. Airport Buffer Zone (Hard)
3. Residential Zone (Soft)

### Sample Orders (available for testing)
- ORD-001: John Smith, 2.5kg package
- ORD-002: Jane Doe, 3.5kg package

## 🧪 Testing

```bash
# Run backend tests
cd backend
npm run test

# Run frontend tests
cd frontend
npm run test
```

## 🔍 End-to-End Testing Flow

1. **Start the system**:
   ```bash
   # Terminal 1: Backend
   cd backend && npm run dev

   # Terminal 2: Frontend
   cd frontend && npm run dev
   ```

2. **Access the dashboard**:
   - Open http://localhost:3000
   - View live drone positions on the map
   - See real-time system statistics

3. **Create a delivery**:
   - Click "New Delivery" button
   - Enter pickup and delivery locations
   - Set package weight (within drone capacity)
   - Submit order

4. **Watch tracking**:
   - Order automatically assigned to optimal drone
   - Real-time position updates every 3 seconds
   - Battery level decreasing with distance
   - Possible failure injection and recovery

5. **Admin dashboard**:
   - View audit logs of all state changes
   - Check system events and failures
   - Monitor no-fly zones
   - View statistics

## 🛠️ Environment Variables

### Backend (.env)
```
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://user:password@localhost:5432/drone_delivery
JWT_SECRET=your_jwt_secret_key
DRONE_UPDATE_INTERVAL_MS=3000
FAILURE_CHECK_INTERVAL_MS=5000
STORMY_PROBABILITY=0.2
LOG_LEVEL=debug
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_SOCKET_URL=ws://localhost:3001
NEXT_PUBLIC_ENABLE_FAILURE_SIMULATION=true
NEXT_PUBLIC_LOG_LEVEL=debug
```

## 📝 Implementation Notes

### GPS Calculation
- Uses Haversine formula for distance calculations
- Linear interpolation for position updates
- Waypoint tolerance: 50 meters

### Battery Consumption
- Base: 2% per km
- Weather modifier: Clear (1.0x), Rain (1.1x), HighWinds (1.3x)
- Low battery (<20%) increases estimated time

### Failure Scenarios
- **LowBattery**: Drone returns to hub when battery < 10%
- **Obstacle**: Route adjusted around detected obstacle
- Both trigger audit logging and client alerts

### State Machine
```
Idle → FlyingToPickup → PickingUp → FlyingToDelivery → Delivering → Returning → Idle
```

## 🤝 Contributing

When making changes:
1. Follow the existing code structure
2. Ensure all code is in English
3. Update related tests
4. Add audit logging for state changes
5. Emit WebSocket events for real-time updates

## 📄 License

ISC
