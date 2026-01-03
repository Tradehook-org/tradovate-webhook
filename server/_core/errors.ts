/**
 * Custom Error Classes for Tradovate Webhook Service
 * 
 * Provides consistent error handling across the application with:
 * - Typed error classes for different failure scenarios
 * - Error cause chaining for debugging
 * - Serialization support for logging
 */

/**
 * Base application error with cause chaining
 */
export class AppError extends Error {
  public readonly timestamp: Date;
  public readonly code: string;

  constructor(
    message: string,
    public readonly cause?: Error,
    code?: string
  ) {
    super(message);
    this.name = this.constructor.name;
    this.timestamp = new Date();
    this.code = code || 'APP_ERROR';
    
    // Maintains proper stack trace for where error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      timestamp: this.timestamp.toISOString(),
      cause: this.cause?.message,
      stack: this.stack,
    };
  }
}

/**
 * Database operation errors
 */
export class DatabaseError extends AppError {
  constructor(
    message: string,
    cause?: Error,
    public readonly operation?: string,
    public readonly table?: string
  ) {
    super(message, cause, 'DATABASE_ERROR');
  }

  toJSON() {
    return {
      ...super.toJSON(),
      operation: this.operation,
      table: this.table,
    };
  }
}

/**
 * Database connection errors
 */
export class DatabaseConnectionError extends DatabaseError {
  constructor(message: string, cause?: Error) {
    super(message, cause, 'connect', undefined);
    this.code = 'DATABASE_CONNECTION_ERROR';
  }
}

/**
 * Database query timeout errors
 */
export class DatabaseTimeoutError extends DatabaseError {
  constructor(
    message: string,
    cause?: Error,
    public readonly timeoutMs?: number
  ) {
    super(message, cause, 'query', undefined);
    this.code = 'DATABASE_TIMEOUT_ERROR';
  }
}

/**
 * Record not found errors
 */
export class NotFoundError extends AppError {
  constructor(
    public readonly entity: string,
    public readonly identifier?: string | number
  ) {
    super(
      identifier 
        ? `${entity} with identifier '${identifier}' not found`
        : `${entity} not found`,
      undefined,
      'NOT_FOUND'
    );
  }

  toJSON() {
    return {
      ...super.toJSON(),
      entity: this.entity,
      identifier: this.identifier,
    };
  }
}

/**
 * Authentication errors
 */
export class AuthenticationError extends AppError {
  constructor(message: string, cause?: Error) {
    super(message, cause, 'AUTHENTICATION_ERROR');
  }
}

/**
 * Authorization errors (user authenticated but not permitted)
 */
export class AuthorizationError extends AppError {
  constructor(
    message: string,
    public readonly requiredPermission?: string
  ) {
    super(message, undefined, 'AUTHORIZATION_ERROR');
  }
}

/**
 * Subscription/paywall errors
 */
export class SubscriptionError extends AppError {
  constructor(
    message: string,
    public readonly userId?: number,
    public readonly requiredTier?: string
  ) {
    super(message, undefined, 'SUBSCRIPTION_ERROR');
  }
}

/**
 * External API errors (Tradovate, Stripe, etc.)
 */
export class ExternalApiError extends AppError {
  constructor(
    message: string,
    cause?: Error,
    public readonly service: string,
    public readonly statusCode?: number,
    public readonly responseBody?: unknown
  ) {
    super(message, cause, 'EXTERNAL_API_ERROR');
  }

  toJSON() {
    return {
      ...super.toJSON(),
      service: this.service,
      statusCode: this.statusCode,
      responseBody: this.responseBody,
    };
  }
}

/**
 * Tradovate-specific API errors
 */
export class TradovateApiError extends ExternalApiError {
  constructor(
    message: string,
    cause?: Error,
    statusCode?: number,
    responseBody?: unknown
  ) {
    super(message, cause, 'tradovate', statusCode, responseBody);
    this.code = 'TRADOVATE_API_ERROR';
  }
}

/**
 * Rate limiting errors
 */
export class RateLimitError extends AppError {
  constructor(
    message: string,
    public readonly retryAfterMs?: number
  ) {
    super(message, undefined, 'RATE_LIMIT_ERROR');
  }

  toJSON() {
    return {
      ...super.toJSON(),
      retryAfterMs: this.retryAfterMs,
    };
  }
}

/**
 * Validation errors
 */
export class ValidationError extends AppError {
  constructor(
    message: string,
    public readonly field?: string,
    public readonly value?: unknown
  ) {
    super(message, undefined, 'VALIDATION_ERROR');
  }

  toJSON() {
    return {
      ...super.toJSON(),
      field: this.field,
      value: this.value,
    };
  }
}

/**
 * Circuit breaker open errors
 */
export class CircuitBreakerOpenError extends AppError {
  constructor(
    public readonly circuitName: string,
    public readonly resetTimeMs?: number
  ) {
    super(
      `Circuit breaker '${circuitName}' is open. Service temporarily unavailable.`,
      undefined,
      'CIRCUIT_BREAKER_OPEN'
    );
  }

  toJSON() {
    return {
      ...super.toJSON(),
      circuitName: this.circuitName,
      resetTimeMs: this.resetTimeMs,
    };
  }
}

/**
 * Webhook processing errors
 */
export class WebhookError extends AppError {
  constructor(
    message: string,
    cause?: Error,
    public readonly webhookId?: string,
    public readonly payload?: unknown
  ) {
    super(message, cause, 'WEBHOOK_ERROR');
  }

  toJSON() {
    return {
      ...super.toJSON(),
      webhookId: this.webhookId,
      // Don't log full payload for security
      hasPayload: !!this.payload,
    };
  }
}

/**
 * Trade execution errors
 */
export class TradeExecutionError extends AppError {
  constructor(
    message: string,
    cause?: Error,
    public readonly symbol?: string,
    public readonly action?: string,
    public readonly quantity?: number
  ) {
    super(message, cause, 'TRADE_EXECUTION_ERROR');
  }

  toJSON() {
    return {
      ...super.toJSON(),
      symbol: this.symbol,
      action: this.action,
      quantity: this.quantity,
    };
  }
}

/**
 * Helper function to wrap async operations with error handling
 */
export function wrapDatabaseOperation<T>(
  operation: () => Promise<T>,
  operationName: string,
  tableName?: string
): Promise<T> {
  return operation().catch((err: Error) => {
    console.error(`[DB] ${operationName} failed:`, err.message);
    throw new DatabaseError(
      `Database operation '${operationName}' failed: ${err.message}`,
      err,
      operationName,
      tableName
    );
  });
}

/**
 * Helper to check if error is retryable
 */
export function isRetryableError(error: Error): boolean {
  if (error instanceof DatabaseConnectionError) return true;
  if (error instanceof DatabaseTimeoutError) return true;
  if (error instanceof RateLimitError) return true;
  if (error instanceof ExternalApiError && error.statusCode) {
    return error.statusCode >= 500 || error.statusCode === 429;
  }
  
  // Check for common retryable error messages
  const retryableMessages = [
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ECONNRESET',
    'EPIPE',
    'connection lost',
    'deadlock',
    'lock wait timeout',
  ];
  
  return retryableMessages.some(msg => 
    error.message.toLowerCase().includes(msg.toLowerCase())
  );
}

/**
 * Helper to extract user-friendly error message
 */
export function getUserFriendlyMessage(error: Error): string {
  if (error instanceof NotFoundError) {
    return `The requested ${error.entity} could not be found.`;
  }
  if (error instanceof AuthenticationError) {
    return 'Authentication failed. Please log in again.';
  }
  if (error instanceof AuthorizationError) {
    return 'You do not have permission to perform this action.';
  }
  if (error instanceof SubscriptionError) {
    return 'This feature requires an active subscription.';
  }
  if (error instanceof RateLimitError) {
    return 'Too many requests. Please try again later.';
  }
  if (error instanceof ValidationError) {
    return error.field 
      ? `Invalid value for ${error.field}: ${error.message}`
      : error.message;
  }
  if (error instanceof CircuitBreakerOpenError) {
    return 'Service temporarily unavailable. Please try again in a few moments.';
  }
  if (error instanceof DatabaseError) {
    return 'A database error occurred. Please try again.';
  }
  if (error instanceof ExternalApiError) {
    return `External service (${error.service}) is temporarily unavailable.`;
  }
  
  return 'An unexpected error occurred. Please try again.';
}
