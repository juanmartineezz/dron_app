# Setup Guide - Autonomous Drone Delivery System

## Prerequisites

- **Node.js**: 18+ (download from https://nodejs.org/)
- **PostgreSQL**: 12+ (download from https://www.postgresql.org/download/)
- **Git** (download from https://git-scm.com/)

## Step 1: PostgreSQL Setup

### Windows / macOS (PostgreSQL Official Installer)

1. Download PostgreSQL from https://www.postgresql.org/download/
2. Run the installer
3. During installation:
   - Set password for `postgres` user (e.g., `password`)
   - Keep port as `5432`
4. After installation, open **pgAdmin** (comes with PostgreSQL)

### Create Database

Open pgAdmin or use command line:

```bash
# Using psql command line
psql -U postgres

# Inside psql shell, create database:
CREATE DATABASE drone_delivery;
```

## Step 2: Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create .env file from example
cp .env.example .env

# Edit .env and set your database URL:
# DATABASE_URL="postgresql://drone_user:password@localhost:5432/drone_delivery"

# Or use default setup (update if needed):
# DATABASE_URL="postgresql://postgres:password@localhost:5432/drone_delivery"

# Generate Prisma Client
npm run prisma:generate

# Run migrations (creates tables)
npm run prisma:migrate

# Seed database with test data
npm run seed

# Verify success - you should see:
# ✅ Database seeding completed successfully!
# Summary:
#   - 3 test drones created at central hub (40.7489, -73.9680)
#   - 3 no-fly zones created
#   - 2 sample orders created for testing
```

## Step 3: Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Create .env.local from example
cp .env.local.example .env.local

# No modifications needed - defaults point to localhost:3001
```

## Step 4: Running the System

### Terminal 1: Start Backend

```bash
cd backend
npm run dev
```

Expected output:
```
🚀 Server running on port 3001
Environment: development
WebSocket: ws://localhost:3001
```

### Terminal 2: Start Frontend

```bash
cd frontend
npm run dev
```

Expected output:
```
 ▲ Next.js 14.0.0
 - Local:        http://localhost:3000
```

## Step 5: Access the Application

Open your browser and navigate to:
```
http://localhost:3000
```

## Using the System

### Home Page (`/`)
- Overview of system features
- Links to dashboard and new order creation

### Dashboard (`/dashboard`)
- **Live Statistics**: Active drones, deliveries, battery levels, success rates
- **Active Drones**: List of all drones with status and battery
- **Recent Orders**: List of latest delivery orders
- **Map Placeholder**: Area for live drone position map (future feature)

### Create Order (`/orders`)
1. Fill in customer information
2. Set package weight (0.1-20 kg)
3. Enter pickup coordinates (default: NYC area)
4. Enter delivery coordinates
5. Click "Create Order"
6. System automatically:
   - Checks weather (rejects if Stormy)
   - Selects optimal drone
   - Creates delivery order
   - Broadcasts to dashboard via WebSocket

## API Endpoints

### Test Endpoints (via curl or Postman)

```bash
# Get all drones
curl http://localhost:3001/api/drones

# Get dashboard stats
curl http://localhost:3001/api/admin/dashboard/stats

# Get no-fly zones
curl http://localhost:3001/api/admin/no-fly-zones

# Get all orders
curl http://localhost:3001/api/orders

# Health check
curl http://localhost:3001/api/health
```

## Troubleshooting

### Database Connection Failed
- Verify PostgreSQL is running
- Check DATABASE_URL in .env is correct
- Ensure database `drone_delivery` exists
- Try resetting database:
  ```bash
  cd backend
  npm run prisma:migrate reset
  ```

### Port Already in Use
- Port 3001 (backend): `lsof -i :3001` then `kill -9 <PID>`
- Port 3000 (frontend): `lsof -i :3000` then `kill -9 <PID>`
- Or change port in .env

### WebSocket Connection Failed
- Ensure backend is running on port 3001
- Check NEXT_PUBLIC_SOCKET_URL in frontend/.env.local
- Look for CORS errors in browser console

### Seeding Failed
- Drop and recreate database:
  ```bash
  psql -U postgres
  DROP DATABASE drone_delivery;
  CREATE DATABASE drone_delivery;
  ```
- Re-run migrations:
  ```bash
  npm run prisma:migrate
  npm run seed
  ```

### Prisma Client Not Found
```bash
cd backend
npm run prisma:generate
```

## Environment Variables Reference

### Backend (.env)
```
NODE_ENV=development              # Environment mode
PORT=3001                          # Backend port
DATABASE_URL=...                   # PostgreSQL connection
JWT_SECRET=your_secret_key         # JWT signing key
DRONE_UPDATE_INTERVAL_MS=3000      # Position update frequency (ms)
FAILURE_CHECK_INTERVAL_MS=5000     # Failure injection frequency (ms)
STORMY_PROBABILITY=0.2             # Probability of stormy weather (0-1)
LOG_LEVEL=debug                    # Logging level
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3001/api    # Backend API URL
NEXT_PUBLIC_SOCKET_URL=ws://localhost:3001       # WebSocket URL
NEXT_PUBLIC_ENABLE_FAILURE_SIMULATION=true       # Enable failure testing
NEXT_PUBLIC_LOG_LEVEL=debug                      # Frontend logging
```

## Building for Production

### Backend
```bash
cd backend
npm run build
npm start
```

### Frontend
```bash
cd frontend
npm run build
npm start
```

## Key Features to Test

1. **Optimal Drone Selection**
   - Create order > 5kg: Should select HeavyHauler
   - Create order: Should select closest idle drone

2. **Real-time Updates**
   - Open dashboard while order processes
   - Watch drone position update every 3 seconds
   - See battery level decrease with distance

3. **Failure Injection**
   - Watch logs for random failures
   - See drone redirect to hub or take alternate route
   - Check audit logs for failure records

4. **Weather Check**
   - ~20% orders rejected for stormy weather
   - Check error message in frontend

5. **No-Fly Zone Validation**
   - Routes validated against 3 seeded zones
   - Hard zones block route
   - Soft zones log warnings

## Performance Optimization

- Backend runs background jobs every 3 seconds
- WebSocket broadcasts position updates in real-time
- Frontend uses Zustand for efficient state management
- Database queries optimized with indexes

## Next Steps

1. Implement real Leaflet map in DashboardMap component
2. Add order tracking page with live ETA
3. Implement advanced filtering and search
4. Add user authentication and authorization
5. Deploy to cloud (Vercel, Railway, or similar)
6. Set up monitoring and alerting

---

For issues or questions, check the main README.md file.
