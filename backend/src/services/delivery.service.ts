import { prisma } from '../config/database';
import { Drone, Order } from '@prisma/client';
import { OptimizationService } from './optimization.service';
import { WeatherService } from './weather.service';
import { FlightEngineService } from './flight-engine.service';
import { GeofenceService } from './geofence.service';
import { AuditService } from './audit.service';
import { logger } from '../utils/logger';
import {
  DeliveryUnavailableException,
  ValidationError,
  WeatherException,
} from '../middleware/error.middleware';
import { calculateETA } from '../utils/eta-calculator';
import type { Server } from 'socket.io';

interface CreateOrderRequest {
  customerName: string;
  customerEmail: string;
  pickupLatitude: number;
  pickupLongitude: number;
  deliveryLatitude: number;
  deliveryLongitude: number;
  packageWeightKg: number;
}

export class DeliveryService {
  /**
   * Create delivery request (UC-1: Main Entry Point)
   * Handles validation, weather check, drone selection, and order creation
   */
  static async createDeliveryRequest(
    orderData: CreateOrderRequest,
    io: Server,
    hubLatitude: number = 40.7489,
    hubLongitude: number = -73.9680
  ): Promise<Order> {
    try {
      logger.info('Processing new delivery request', {
        customer: orderData.customerName,
        weight: orderData.packageWeightKg,
      });

      // Step 1: Validate order weight (BR-1)
      if (orderData.packageWeightKg <= 0 || orderData.packageWeightKg > 20) {
        logger.warn('Invalid package weight', { weight: orderData.packageWeightKg });
        throw new ValidationError('Package weight must be between 0.1 and 20 kg');
      }

      // Step 2: Check weather conditions (UC-1: Weather Check)
      const weather = await WeatherService.checkWeatherConditions(
        orderData.pickupLatitude,
        orderData.pickupLongitude
      );

      WeatherService.rejectIfStormy(weather);

      // Step 3: Select optimal drone (UC-1: Optimal Selection)
      const selectedDrone = await OptimizationService.selectOptimalDrone(
        {
          pickupLatitude: orderData.pickupLatitude,
          pickupLongitude: orderData.pickupLongitude,
          packageWeightKg: orderData.packageWeightKg,
        },
        hubLatitude,
        hubLongitude
      );

      // Step 4: Create order record with status "Pending"
      const orderNumber = `ORD-${Date.now()}`;
      const order = await prisma.order.create({
        data: {
          orderNumber,
          customerName: orderData.customerName,
          customerEmail: orderData.customerEmail,
          pickupLatitude: orderData.pickupLatitude,
          pickupLongitude: orderData.pickupLongitude,
          deliveryLatitude: orderData.deliveryLatitude,
          deliveryLongitude: orderData.deliveryLongitude,
          packageWeightKg: orderData.packageWeightKg,
          orderStatus: 'Pending',
          weatherCondition: weather.condition,
        },
      });

      logger.info(`Order created: ${orderNumber}`, { orderId: order.id });

      // Step 5: Assign drone to order
      await this.assignDroneToOrder(selectedDrone, order, io);

      // Step 6: Initiate flight
      const flightRoute = await FlightEngineService.initiateFlight(order, selectedDrone, io);

      // Step 7: Calculate and set ETA
      const eta = calculateETA(
        {
          latitude: parseFloat(selectedDrone.currentLatitude.toString()),
          longitude: parseFloat(selectedDrone.currentLongitude.toString()),
        },
        {
          latitude: orderData.deliveryLatitude,
          longitude: orderData.deliveryLongitude,
        },
        parseFloat(selectedDrone.speedKmh.toString()),
        selectedDrone.batteryLevel
      );

      const estimatedDeliveryTime = new Date();
      estimatedDeliveryTime.setMinutes(estimatedDeliveryTime.getMinutes() + eta);

      const updatedOrder = await prisma.order.update({
        where: { id: order.id },
        data: {
          orderStatus: 'Assigned',
          estimatedDeliveryTime,
        },
      });

      // Step 8: Emit order:assigned event
      io.emit('order:assigned', {
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        droneId: selectedDrone.id,
        droneName: selectedDrone.name,
        estimatedDeliveryTime: estimatedDeliveryTime.toISOString(),
        eta: eta,
      });

      logger.info(`Delivery assigned successfully`, {
        orderId: updatedOrder.id,
        droneId: selectedDrone.id,
        eta: eta,
      });

      // Log audit entry
      await AuditService.logEvent(
        'DeliveryAssigned',
        'Order',
        updatedOrder.id,
        `Delivery assigned to ${selectedDrone.name}`,
        'system',
        {
          droneId: selectedDrone.id,
          eta: eta,
        },
        selectedDrone.id,
        updatedOrder.id
      );

      return updatedOrder;
    } catch (error) {
      if (
        error instanceof ValidationError ||
        error instanceof WeatherException ||
        error instanceof DeliveryUnavailableException
      ) {
        throw error;
      }
      logger.error('Error creating delivery request', error);
      throw new Error('Failed to create delivery request');
    }
  }

  /**
   * Assign drone to order (internal step)
   */
  static async assignDroneToOrder(
    drone: Drone,
    order: Order,
    io: Server
  ): Promise<void> {
    try {
      logger.info(`Assigning drone to order`, {
        droneId: drone.id,
        orderId: order.id,
      });

      // Update order with assigned drone
      await prisma.order.update({
        where: { id: order.id },
        data: {
          assignedDroneId: drone.id,
          orderStatus: 'Assigned',
        },
      });

      // Log assignment
      await AuditService.logEvent(
        'DroneAssigned',
        'Order',
        order.id,
        `Drone assigned: ${drone.name}`,
        'system',
        {},
        drone.id,
        order.id
      );
    } catch (error) {
      logger.error('Error assigning drone to order', error);
      throw new Error('Failed to assign drone');
    }
  }

  /**
   * Handle delivery completion
   */
  static async handleDeliveryCompletion(order: Order, io: Server): Promise<void> {
    try {
      logger.info(`Completing delivery: ${order.orderNumber}`, {
        orderId: order.id,
      });

      const actualDeliveryTime = new Date();

      // Update order status to Delivered
      await prisma.order.update({
        where: { id: order.id },
        data: {
          orderStatus: 'Delivered',
          actualDeliveryTime,
        },
      });

      // Update drone status to Idle
      if (order.assignedDroneId) {
        await FlightEngineService.transitionDroneStatus(
          order.assignedDroneId,
          'Idle',
          order.id,
          io
        );
      }

      // Clear assigned drone from order
      await prisma.order.update({
        where: { id: order.id },
        data: {
          assignedDroneId: null,
        },
      });

      // Emit order:delivered event
      io.emit('order:delivered', {
        orderId: order.id,
        orderNumber: order.orderNumber,
        droneId: order.assignedDroneId,
        actualDeliveryTime: actualDeliveryTime.toISOString(),
      });

      // Log completion
      await AuditService.logOrderStatusChange(order.id, 'InTransit', 'Delivered');

      logger.info(`Delivery completed: ${order.orderNumber}`, {
        orderId: order.id,
      });
    } catch (error) {
      logger.error('Error handling delivery completion', error);
      throw new Error('Failed to complete delivery');
    }
  }

  /**
   * Handle delivery failure
   */
  static async handleDeliveryFailure(
    order: Order,
    failureReason: string,
    io: Server
  ): Promise<void> {
    try {
      logger.warn(`Delivery failed: ${order.orderNumber}`, {
        orderId: order.id,
        reason: failureReason,
      });

      // Update order status to Failed
      await prisma.order.update({
        where: { id: order.id },
        data: {
          orderStatus: 'Failed',
          failureReason,
        },
      });

      // Update drone status back to Idle
      if (order.assignedDroneId) {
        await FlightEngineService.transitionDroneStatus(
          order.assignedDroneId,
          'Idle',
          order.id,
          io
        );
      }

      // Clear assigned drone from order
      await prisma.order.update({
        where: { id: order.id },
        data: {
          assignedDroneId: null,
        },
      });

      // Emit failure alert
      io.emit('order:delivery-failed', {
        orderId: order.id,
        orderNumber: order.orderNumber,
        droneId: order.assignedDroneId,
        failureReason,
      });

      // Log failure
      await AuditService.logOrderStatusChange(order.id, 'InTransit', 'Failed');
      await AuditService.logEvent(
        'DeliveryFailed',
        'Order',
        order.id,
        `Delivery failed: ${failureReason}`,
        'system',
        { reason: failureReason },
        order.assignedDroneId || undefined,
        order.id
      );
    } catch (error) {
      logger.error('Error handling delivery failure', error);
      throw new Error('Failed to handle delivery failure');
    }
  }

  /**
   * Get order details
   */
  static async getOrderDetails(orderId: string) {
    try {
      return await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          assignedDrone: true,
        },
      });
    } catch (error) {
      logger.error('Error fetching order details', error);
      return null;
    }
  }
}
