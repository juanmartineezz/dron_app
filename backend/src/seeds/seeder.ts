import { prisma } from '../config/database';
import { logger } from '../utils/logger';
import { randomUUID } from 'crypto';

async function seedDatabase() {
  try {
    logger.info('Starting database seeding...');

    // Clean up existing data
    logger.info('Cleaning up existing data...');
    await prisma.telemetryData.deleteMany({});
    await prisma.flightRoute.deleteMany({});
    await prisma.systemEvent.deleteMany({});
    await prisma.auditLog.deleteMany({});
    await prisma.order.deleteMany({});
    await prisma.drone.deleteMany({});
    await prisma.noFlyZone.deleteMany({});
    logger.info('Existing data cleaned up');

    /**
     * SEED NO-FLY ZONES (BR-2, BR-3)
     */
    logger.info('Creating no-fly zones...');

    const zone1 = await prisma.noFlyZone.create({
      data: {
        name: 'Downtown Restricted Area',
        centerLatitude: 63.4269,
        centerLongitude: 10.3952,
        radiusMeters: 500,
        restrictionLevel: 'Hard',
        active: true,
      },
    });

    const zone2 = await prisma.noFlyZone.create({
      data: {
        name: 'Airport Buffer Zone',
        centerLatitude: 63.4573,
        centerLongitude: 10.9110,
        radiusMeters: 2000,
        restrictionLevel: 'Hard',
        active: true,
      },
    });

    const zone3 = await prisma.noFlyZone.create({
      data: {
        name: 'Residential Zone',
        centerLatitude: 63.3850,
        centerLongitude: 10.3500,
        radiusMeters: 1500,
        restrictionLevel: 'Soft',
        active: true,
      },
    });

    logger.info('No-fly zones created successfully', {
      zone1: zone1.name,
      zone2: zone2.name,
      zone3: zone3.name,
    });

    /**
     * SEED TEST DRONES with initial location at hub
     */
    logger.info('Creating test drones...');

    const hubLatitude = 63.4269;
    const hubLongitude = 10.3952;

    const drone1 = await prisma.drone.create({
      data: {
        name: 'Drone-01',
        model: 'SkyLifter',
        batteryLevel: 95,
        currentStatus: 'Idle',
        currentLatitude: hubLatitude,
        currentLongitude: hubLongitude,
        maxPayloadKg: 5,
        speedKmh: 50,
        hubLatitude,
        hubLongitude,
      },
    });

    const drone2 = await prisma.drone.create({
      data: {
        name: 'Drone-02',
        model: 'SwiftDelivery',
        batteryLevel: 40,
        currentStatus: 'Idle',
        currentLatitude: hubLatitude,
        currentLongitude: hubLongitude,
        maxPayloadKg: 2,
        speedKmh: 60,
        hubLatitude,
        hubLongitude,
      },
    });

    const drone3 = await prisma.drone.create({
      data: {
        name: 'Drone-03',
        model: 'HeavyHauler',
        batteryLevel: 80,
        currentStatus: 'Idle',
        currentLatitude: hubLatitude,
        currentLongitude: hubLongitude,
        maxPayloadKg: 10,
        speedKmh: 45,
        hubLatitude,
        hubLongitude,
      },
    });

    logger.info('Test drones created successfully', {
      drone1: drone1.name,
      drone1Status: drone1.currentStatus,
      drone2: drone2.name,
      drone2Status: drone2.currentStatus,
      drone3: drone3.name,
      drone3Status: drone3.currentStatus,
    });

    /**
     * SEED SAMPLE ORDERS (for testing)
     */
    logger.info('Creating sample orders...');

    const order1 = await prisma.order.create({
      data: {
        orderNumber: 'ORD-001',
        customerName: 'John Smith',
        customerEmail: 'john.smith@example.com',
        pickupLatitude: 63.4300,
        pickupLongitude: 10.3900,
        deliveryLatitude: 63.4200,
        deliveryLongitude: 10.4000,
        packageWeightKg: 2.5,
        orderStatus: 'Pending',
        weatherCondition: 'Clear',
      },
    });

    const order2 = await prisma.order.create({
      data: {
        orderNumber: 'ORD-002',
        customerName: 'Jane Doe',
        customerEmail: 'jane.doe@example.com',
        pickupLatitude: 63.4400,
        pickupLongitude: 10.3800,
        deliveryLatitude: 63.4100,
        deliveryLongitude: 10.4100,
        packageWeightKg: 3.5,
        orderStatus: 'Pending',
        weatherCondition: 'Clear',
      },
    });

    logger.info('Sample orders created successfully', {
      order1: order1.orderNumber,
      order1Status: order1.orderStatus,
      order2: order2.orderNumber,
      order2Status: order2.orderStatus,
    });

    /**
     * SEED INITIAL AUDIT LOG ENTRY
     */
    logger.info('Creating initial audit log...');

    await prisma.auditLog.create({
      data: {
        eventType: 'SystemInit',
        entityType: 'System',
        entityId: randomUUID(),
        newState: { message: 'Database seeding completed' },
        userId: 'seeder',
        details: {
          dronesCreated: 3,
          droneNames: [drone1.name, drone2.name, drone3.name],
          noFlyZonesCreated: 3,
          ordersCreated: 2,
        },
      },
    });

    logger.info('✅ Database seeding completed successfully!');
    logger.info('Summary:');
    logger.info(`  - ${3} test drones created at central hub (63.4269, 10.3952) - Trondheim`);
    logger.info(`  - ${3} no-fly zones created (1 Hard, 1 Hard, 1 Soft)`);
    logger.info(`  - ${2} sample orders created for testing`);

    process.exit(0);
  } catch (error) {
    logger.error('Error seeding database', error);
    process.exit(1);
  }
}

seedDatabase();
