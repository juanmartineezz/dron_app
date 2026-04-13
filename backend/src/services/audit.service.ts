import { prisma } from '../config/database';
import { AuditLog } from '@prisma/client';
import { logger } from '../utils/logger';

export class AuditService {
  /**
   * Log state change for entity (Drone, Order, etc.)
   * Records all state transitions for audit trail
   */
  static async logStateChange(
    entityType: string,
    entityId: string,
    oldState: any,
    newState: any,
    userId: string = 'system',
    details?: any,
    droneId?: string,
    orderId?: string
  ): Promise<AuditLog> {
    try {
      const auditLog = await prisma.auditLog.create({
        data: {
          eventType: 'StateChange',
          entityType,
          entityId,
          oldState: oldState || null,
          newState: newState || null,
          userId,
          details: details || null,
          droneId,
          orderId,
        },
      });

      logger.debug(`Audit log created: ${entityType} ${entityId}`, {
        auditLogId: auditLog.id,
        oldState,
        newState,
      });

      return auditLog;
    } catch (error) {
      logger.error('Error creating audit log', error);
      throw new Error('Failed to create audit log');
    }
  }

  /**
   * Log event (failure, warning, recovery, etc.)
   */
  static async logEvent(
    eventType: string,
    entityType: string,
    entityId: string,
    message: string,
    userId: string = 'system',
    details?: any,
    droneId?: string,
    orderId?: string
  ): Promise<AuditLog> {
    try {
      const auditLog = await prisma.auditLog.create({
        data: {
          eventType,
          entityType,
          entityId,
          userId,
          details: { message, ...details },
          droneId,
          orderId,
        },
      });

      logger.info(`Event logged: ${eventType} for ${entityType}`, {
        auditLogId: auditLog.id,
        message,
      });

      return auditLog;
    } catch (error) {
      logger.error('Error logging event', error);
      throw new Error('Failed to log event');
    }
  }

  /**
   * Get full history of an entity
   * Returns all state changes and events for an entity
   */
  static async getEntityHistory(
    entityType: string,
    entityId: string
  ): Promise<AuditLog[]> {
    try {
      const history = await prisma.auditLog.findMany({
        where: {
          entityType,
          entityId,
        },
        orderBy: {
          timestamp: 'desc',
        },
      });

      return history;
    } catch (error) {
      logger.error('Error fetching entity history', error);
      return [];
    }
  }

  /**
   * Get audit logs with filtering
   */
  static async getAuditLogs(
    filters?: {
      entityType?: string;
      eventType?: string;
      userId?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<AuditLog[]> {
    try {
      const limit = filters?.limit || 100;
      const offset = filters?.offset || 0;

      const auditLogs = await prisma.auditLog.findMany({
        where: {
          ...(filters?.entityType && { entityType: filters.entityType }),
          ...(filters?.eventType && { eventType: filters.eventType }),
          ...(filters?.userId && { userId: filters.userId }),
        },
        orderBy: {
          timestamp: 'desc',
        },
        take: limit,
        skip: offset,
      });

      return auditLogs;
    } catch (error) {
      logger.error('Error fetching audit logs', error);
      return [];
    }
  }

  /**
   * Log drone status change
   */
  static async logDroneStatusChange(
    droneId: string,
    oldStatus: string,
    newStatus: string
  ): Promise<void> {
    await this.logStateChange(
      'Drone',
      droneId,
      { status: oldStatus },
      { status: newStatus },
      'system',
      {
        statusTransition: `${oldStatus} -> ${newStatus}`,
      },
      droneId
    );
  }

  /**
   * Log order status change
   */
  static async logOrderStatusChange(
    orderId: string,
    oldStatus: string,
    newStatus: string
  ): Promise<void> {
    await this.logStateChange(
      'Order',
      orderId,
      { status: oldStatus },
      { status: newStatus },
      'system',
      {
        statusTransition: `${oldStatus} -> ${newStatus}`,
      },
      undefined,
      orderId
    );
  }

  /**
   * Log failure event
   */
  static async logFailureEvent(
    droneId: string,
    failureType: string,
    recoveryAction: string,
    message?: string
  ): Promise<void> {
    await this.logEvent(
      'Failure',
      'Drone',
      droneId,
      message || `Failure: ${failureType} - Recovery: ${recoveryAction}`,
      'system',
      {
        failureType,
        recoveryAction,
      },
      droneId
    );
  }

  /**
   * Get drone audit history
   */
  static async getDroneHistory(droneId: string): Promise<AuditLog[]> {
    try {
      const history = await prisma.auditLog.findMany({
        where: {
          OR: [
            { droneId },
            { entityType: 'Drone', entityId: droneId },
          ],
        },
        orderBy: {
          timestamp: 'desc',
        },
      });

      return history;
    } catch (error) {
      logger.error('Error fetching drone history', error);
      return [];
    }
  }

  /**
   * Get order audit history
   */
  static async getOrderHistory(orderId: string): Promise<AuditLog[]> {
    try {
      const history = await prisma.auditLog.findMany({
        where: {
          OR: [
            { orderId },
            { entityType: 'Order', entityId: orderId },
          ],
        },
        orderBy: {
          timestamp: 'desc',
        },
      });

      return history;
    } catch (error) {
      logger.error('Error fetching order history', error);
      return [];
    }
  }
}
