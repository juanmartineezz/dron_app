# Quick Reference Guide

## 🎯 Use Cases Implementation Map

### UC-1: Delivery Request & Optimization
**Entry Point**: `POST /api/orders` (frontend: `/src/app/orders/page.tsx`)

**Flow**:
1. Validate package weight: `backend/src/utils/validators.ts:validateOrderWeight()`
2. Check weather: `backend/src/services/weather.service.ts:checkWeatherConditions()`
3. Reject if stormy: `backend/src/services/weather.service.ts:rejectIfStormy()`
4. Select drone: `backend/src/services/optimization.service.ts:selectOptimalDrone()` ⭐
5. Create order: `backend/src/services/delivery.service.ts:createDeliveryRequest()`
6. Assign drone: `backend/src/services/delivery.service.ts:assignDroneToOrder()`
7. Emit event: `backend/src/events/socket-handlers.ts:emitOrderAssigned()`

**Files**:
- Core: `delivery.service.ts`, `optimization.service.ts`
- Utils: `validators.ts`, `weather.service.ts`
- Routes: `order.routes.ts`
- Frontend: `orders/page.tsx`

---

### UC-2: Flight Simulation Engine
**Trigger**: Background job runs every 3 seconds

**Flow**:
1. Get in-transit orders: `flight-simulation.job.ts:interval(3000)`
2. Update position: `flight-engine.service.ts:updateDronePosition()`
3. Calculate interpolation: `gps-calculator.ts:interpolatePosition()`
4. Update battery: `eta-calculator.ts:calculateBatteryConsumption()`
5. Create telemetry: `Prisma.telemetryData.create()`
6. Check waypoint arrival: `gps-calculator.ts:hasReachedWaypoint()`
7. Transition state: `flight-engine.service.ts:transitionDroneStatus()`
8. Emit position: `socket-handlers.ts:emitDronePositionUpdate()`

**Files**:
- Core: `flight-engine.service.ts`, `flight-simulation.job.ts`
- Utils: `gps-calculator.ts`, `eta-calculator.ts`
- Emit: `socket-handlers.ts`
- Frontend: `dashboard/page.tsx` (receives updates)

---

### UC-3: Failure Simulation & Recovery
**Trigger**: Background job runs every 5 seconds (10% probability)

**Flow**:
1. Random failure: `failure-injection.job.ts:Math.random() < 0.1`
2. Select type: LowBattery or Obstacle
3. Handle failure: `failure-simulation.service.ts:handleFailure()`
4. Recovery action:
   - If LowBattery: `redirectToHub()` → drone returns, order fails
   - If Obstacle: `computeAlternateRoute()` → route updated, delivery continues
5. Log failure: `audit.service.ts:logFailureEvent()`
6. Create event: `Prisma.systemEvent.create()`
7. Emit alert: `socket-handlers.ts:emitFailureAlert()`

**Files**:
- Core: `failure-simulation.service.ts`
- Jobs: `failure-injection.job.ts`
- Logging: `audit.service.ts`
- Events: `socket-handlers.ts`
- Frontend: Dashboard shows alerts

---

### UC-4: Real-Time Tracking
**Entry Point**: Customer orders page or tracking link

**Flow**:
1. Frontend subscribes: `socket-client.ts:socketEmit.requestOrderTracking(orderId)`
2. Backend joins room: `socket-handlers.ts:socket.join('order:' + orderId)`
3. Every 3 seconds:
   - Backend emits: `socket-handlers.ts:emitDronePositionUpdate()`
   - Frontend receives: `socket-client.ts:socketEvents.onDronePositionUpdate()`
   - Update position: UI component rerenders with new data
4. Calculate ETA: `eta-calculator.ts:calculateETA()`
5. Show on map: (Future Leaflet component)

**Files**:
- Backend: `socket-handlers.ts`, `flight-engine.service.ts`
- Frontend: `socket-client.ts`, `dashboard/page.tsx`
- Hooks: `useSocket.ts`

---

## 🗄️ Business Rules Implementation

### BR-1: Package Weight Validation
```
File: optimization.service.ts:selectOptimalDrone()
Logic: drone.maxPayloadKg >= order.packageWeightKg
Error: DeliveryUnavailableException if no matching drone
```

### BR-2 & BR-3: No-Fly Zone Avoidance
```
File: geofence.service.ts:validateRoute()
Logic: Check each waypoint against all zones
Hard: Throw ValidationError
Soft: Log warning, continue
```

### Audit Logging (All State Changes)
```
File: audit.service.ts
Methods:
  - logStateChange() → AuditLog entry
  - logDroneStatusChange() → Drone transition logged
  - logOrderStatusChange() → Order transition logged
  - logFailureEvent() → Failures with context
```

---

## 📡 Key Data Flows

### Order Creation Flow
```
User Form
    ↓
POST /api/orders (order.routes.ts)
    ↓
DeliveryService.createDeliveryRequest()
    ├─ Validate weight
    ├─ Check weather
    ├─ Select optimal drone (OptimizationService)
    └─ Create Order record
    ↓
Emit: order:assigned (Socket)
    ↓
Frontend: Update dashboard
```

### Position Update Flow
```
flight-simulation.job.ts (every 3s)
    ↓
FlightEngineService.updateDronePosition()
    ├─ Interpolate position
    ├─ Consume battery
    └─ Check waypoint
    ↓
Emit: drone:position-update (Socket)
    ↓
Frontend: Receive via useSocket hook
    ↓
Update map marker / display
```

### Failure Recovery Flow
```
failure-injection.job.ts (every 5s)
    ↓
Random check: 10% probability
    ↓
FailureSimulationService.handleFailure()
    ├─ If LowBattery → redirectToHub()
    └─ If Obstacle → computeAlternateRoute()
    ↓
Create SystemEvent
    ↓
Log to AuditLog
    ↓
Emit: alert:failure (Socket)
    ↓
Frontend: Show alert / notification
```

---

## 🔧 Critical Files by Function

### Database & ORM
- `backend/src/config/database.ts` - Prisma setup
- `backend/prisma/schema.prisma` - Schema definition
- `backend/src/seeds/seeder.ts` - Test data

### GPS & Calculations
- `backend/src/utils/gps-calculator.ts` - Haversine, waypoints
- `backend/src/utils/eta-calculator.ts` - ETA, battery

### Services (Business Logic)
- `backend/src/services/delivery.service.ts` ⭐ Orchestrator
- `backend/src/services/optimization.service.ts` ⭐ Drone selection
- `backend/src/services/flight-engine.service.ts` ⭐ State machine
- `backend/src/services/failure-simulation.service.ts` - Failures
- `backend/src/services/geofence.service.ts` - No-fly zones
- `backend/src/services/weather.service.ts` - Weather simulation
- `backend/src/services/audit.service.ts` - Audit logging

### Background Jobs
- `backend/src/jobs/flight-simulation.job.ts` - Position updates (3s)
- `backend/src/jobs/failure-injection.job.ts` - Failures (5s)

### Real-Time Communication
- `backend/src/events/socket-handlers.ts` - WebSocket events
- `frontend/src/services/socket-client.ts` - Socket.io client
- `frontend/src/hooks/useSocket.ts` - Socket hook

### API Endpoints
- `backend/src/routes/order.routes.ts` - Order endpoints
- `backend/src/routes/drone.routes.ts` - Drone endpoints
- `backend/src/routes/admin.routes.ts` - Admin endpoints

### Frontend
- `frontend/src/app/page.tsx` - Home page
- `frontend/src/app/dashboard/page.tsx` - Dashboard
- `frontend/src/app/orders/page.tsx` - Order form
- `frontend/src/services/api.ts` - API client

---

## 🔌 WebSocket Events Quick Reference

### Receiving (Server → Client)
```typescript
socket.on('drone:position-update', (data) => {})    // Every 3s
socket.on('drone:status-change', (data) => {})      // Status change
socket.on('order:assigned', (data) => {})           // Order assigned
socket.on('order:delivered', (data) => {})          // Delivery complete
socket.on('alert:failure', (data) => {})            // Failure alert
socket.on('alert:weather-warning', (data) => {})    // Weather alert
```

### Sending (Client → Server)
```typescript
socket.emit('request:drone-list', {})               // Get drones
socket.emit('request:order-tracking', { orderId })  // Track order
socket.emit('request:system-stats', {})             // Get stats
```

---

## 🧪 Testing Key Flows

### Test Optimal Drone Selection
1. Create order with 2kg weight
   - Should select SwiftDelivery (closest, minimal overkill)
2. Create order with 8kg weight
   - Should select HeavyHauler (only drone with capacity)
3. Create order with 15kg weight
   - Should fail (exceeds all drones)

### Test Flight Simulation
1. Create order
2. Watch dashboard every 3 seconds
   - Drone position should change
   - Battery should decrease
   - Status should transition through states

### Test Failure Recovery
1. Create delivery
2. Watch logs for random failures (10% per cycle)
3. Check audit logs for failure records
4. Verify recovery action (redirect or alternate route)

### Test Weather Rejection
1. Create orders multiple times
2. ~20% should be rejected with "Weather too severe"
3. Check audit logs for weather rejection events

### Test No-Fly Zones
1. Create order to location inside hard zone
   - Should fail with geofence error
2. Create order through soft zone area
   - Should succeed but log warning

---

## 🚀 Environment Variables Checklist

### Backend .env
- [ ] NODE_ENV=development
- [ ] PORT=3001
- [ ] DATABASE_URL correctly set to PostgreSQL
- [ ] JWT_SECRET set
- [ ] DRONE_UPDATE_INTERVAL_MS=3000
- [ ] FAILURE_CHECK_INTERVAL_MS=5000
- [ ] STORMY_PROBABILITY=0.2

### Frontend .env.local
- [ ] NEXT_PUBLIC_API_URL=http://localhost:3001/api
- [ ] NEXT_PUBLIC_SOCKET_URL=ws://localhost:3001

---

## 📊 Database Query Examples

### Get all active drones
```sql
SELECT * FROM "Drone" WHERE "currentStatus" = 'Idle'
```

### Get orders in transit
```sql
SELECT * FROM "Order" WHERE "orderStatus" = 'InTransit'
```

### Get audit trail for specific order
```sql
SELECT * FROM "AuditLog" WHERE "orderId" = 'order-uuid' ORDER BY timestamp DESC
```

### Get system events (failures)
```sql
SELECT * FROM "SystemEvent" WHERE "eventCategory" = 'Failure' ORDER BY "createdAt" DESC LIMIT 10
```

### Check no-fly zones
```sql
SELECT * FROM "NoFlyZone" WHERE active = true
```

---

## 🎯 Performance Optimization Tips

1. **Database Indexes**: Already created on status, battery, timestamps
2. **WebSocket**: Use rooms for order-specific tracking
3. **Battery: Adjust `BATTERY_CONSUMPTION_PER_KM` in .env
4. **Update Frequency**: Change `DRONE_UPDATE_INTERVAL_MS` (3000 = 3s)
5. **Frontend**: Limit drone list to 20 most recent

---

## 🐛 Debugging Tools

### View Logs
```bash
# Backend logs
tail -f backend/logs/combined.log

# Frontend console
Open browser DevTools → Console
```

### WebSocket Inspector
```
Browser DevTools → Network → WS (WebSocket tab)
```

### Database Inspector
```
pgAdmin or psql:
\dt                    # List tables
SELECT * FROM "Drone"; # Query table
```

### API Testing
```bash
# Test health
curl http://localhost:3001/api/health

# Get all drones
curl http://localhost:3001/api/drones

# Get dashboard stats
curl http://localhost:3001/api/admin/dashboard/stats
```

---

This quick reference should help you navigate the codebase quickly!
