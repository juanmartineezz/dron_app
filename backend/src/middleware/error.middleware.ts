import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public errorId: string = Math.random().toString(36).substring(7)
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, message);
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized Access') {
    super(401, message);
    this.name = 'UnauthorizedError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message);
    this.name = 'ConflictError';
  }
}

export class WeatherException extends AppError {
  constructor(message: string = 'Delivery rejected: Weather too severe') {
    super(422, message);
    this.name = 'WeatherException';
  }
}

export class DeliveryUnavailableException extends AppError {
  constructor(message: string = 'No available drones for this delivery') {
    super(422, message);
    this.name = 'DeliveryUnavailableException';
  }
}

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Log the error
  logger.error('Error occurred', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  // Default to 500 if not an AppError
  if (!(err instanceof AppError)) {
    const errorId = Math.random().toString(36).substring(7);
    return res.status(500).json({
      error: 'Internal Server Error',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred',
      errorId,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  }

  // Send AppError response
  res.status(err.statusCode).json({
    error: err.name,
    message: err.message,
    errorId: err.errorId,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
