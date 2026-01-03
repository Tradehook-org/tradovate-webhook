/**
 * Structured Request Logger
 * 
 * Provides comprehensive request/response logging for:
 * - Audit trail compliance
 * - Performance monitoring
 * - Debugging and troubleshooting
 * - Security analysis
 * 
 * Log Format: JSON for easy parsing by log aggregators (ELK, Datadog, etc.)
 */

import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

// Extend Express Request to include request ID
declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      startTime?: number;
    }
  }
}

export interface RequestLog {
  timestamp: string;
  requestId: string;
  method: string;
  path: string;
  query?: Record<string, unknown>;
  statusCode: number;
  duration_ms: number;
  ip: string;
  userAgent?: string;
  userId?: number;
  error?: string;
  // Sensitive data is redacted
  hasBody: boolean;
  bodySize?: number;
  responseSize?: number;
}

// Paths to exclude from logging (health checks, static assets)
const EXCLUDED_PATHS = [
  '/api/health',
  '/api/health/live',
  '/api/health/ready',
  '/favicon.ico',
  '/assets/',
];

// Paths with sensitive data that need extra redaction
const SENSITIVE_PATHS = [
  '/api/auth',
  '/api/trpc/tradovate.connect',
  '/api/trpc/auth',
];

/**
 * Check if path should be excluded from logging
 */
function shouldExclude(path: string): boolean {
  return EXCLUDED_PATHS.some(excluded => path.startsWith(excluded));
}

/**
 * Check if path contains sensitive data
 */
function isSensitivePath(path: string): boolean {
  return SENSITIVE_PATHS.some(sensitive => path.includes(sensitive));
}

/**
 * Extract user ID from request if available
 */
function extractUserId(req: Request): number | undefined {
  // Try to get from session/auth context
  if ((req as any).user?.id) {
    return (req as any).user.id;
  }
  // Try to get from tRPC context
  if ((req as any).ctx?.user?.id) {
    return (req as any).ctx.user.id;
  }
  return undefined;
}

/**
 * Get client IP address, handling proxies
 */
function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

/**
 * Format log entry as JSON string
 */
function formatLog(log: RequestLog): string {
  return JSON.stringify(log);
}

/**
 * Request logging middleware
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  // Skip excluded paths
  if (shouldExclude(req.path)) {
    return next();
  }

  // Assign request ID for tracing
  req.requestId = uuidv4();
  req.startTime = Date.now();

  // Add request ID to response headers for client-side correlation
  res.setHeader('X-Request-ID', req.requestId);

  // Capture original end function
  const originalEnd = res.end;
  let responseSize = 0;

  // Override end to capture response size
  res.end = function(chunk?: any, ...args: any[]): Response {
    if (chunk) {
      responseSize = Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk);
    }
    return originalEnd.call(this, chunk, ...args);
  };

  // Log on response finish
  res.on('finish', () => {
    const duration = Date.now() - (req.startTime || Date.now());
    
    const log: RequestLog = {
      timestamp: new Date().toISOString(),
      requestId: req.requestId!,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration_ms: duration,
      ip: getClientIp(req),
      userAgent: req.headers['user-agent'],
      userId: extractUserId(req),
      hasBody: !!req.body && Object.keys(req.body).length > 0,
      responseSize,
    };

    // Add query params (redacted for sensitive paths)
    if (Object.keys(req.query).length > 0) {
      log.query = isSensitivePath(req.path) ? { redacted: true } : req.query as Record<string, unknown>;
    }

    // Add body size for POST/PUT requests
    if (req.body && ['POST', 'PUT', 'PATCH'].includes(req.method)) {
      log.bodySize = JSON.stringify(req.body).length;
    }

    // Log level based on status code
    if (res.statusCode >= 500) {
      console.error(`[REQUEST] ${formatLog(log)}`);
    } else if (res.statusCode >= 400) {
      console.warn(`[REQUEST] ${formatLog(log)}`);
    } else if (duration > 1000) {
      // Slow request warning
      console.warn(`[REQUEST] [SLOW] ${formatLog(log)}`);
    } else {
      console.log(`[REQUEST] ${formatLog(log)}`);
    }
  });

  next();
}

/**
 * Error logging middleware (use after routes)
 */
export function errorLogger(err: Error, req: Request, res: Response, next: NextFunction): void {
  const log = {
    timestamp: new Date().toISOString(),
    requestId: req.requestId || 'unknown',
    method: req.method,
    path: req.path,
    error: {
      name: err.name,
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    },
    ip: getClientIp(req),
    userId: extractUserId(req),
  };

  console.error(`[ERROR] ${JSON.stringify(log)}`);

  // Pass to next error handler
  next(err);
}

/**
 * Webhook-specific logger with additional context
 */
export function webhookLogger(
  webhookId: number,
  action: string,
  details: Record<string, unknown>,
  requestId?: string
): void {
  const log = {
    timestamp: new Date().toISOString(),
    requestId: requestId || 'system',
    type: 'webhook',
    webhookId,
    action,
    ...details,
  };

  console.log(`[WEBHOOK] ${JSON.stringify(log)}`);
}

/**
 * Trade execution logger
 */
export function tradeLogger(
  userId: number,
  action: 'buy' | 'sell',
  symbol: string,
  quantity: number,
  result: 'success' | 'failed',
  details: Record<string, unknown>,
  requestId?: string
): void {
  const log = {
    timestamp: new Date().toISOString(),
    requestId: requestId || 'system',
    type: 'trade',
    userId,
    action,
    symbol,
    quantity,
    result,
    ...details,
  };

  if (result === 'success') {
    console.log(`[TRADE] ${JSON.stringify(log)}`);
  } else {
    console.error(`[TRADE] ${JSON.stringify(log)}`);
  }
}

/**
 * Security event logger
 */
export function securityLogger(
  event: string,
  ip: string,
  details: Record<string, unknown>,
  userId?: number
): void {
  const log = {
    timestamp: new Date().toISOString(),
    type: 'security',
    event,
    ip,
    userId,
    ...details,
  };

  console.warn(`[SECURITY] ${JSON.stringify(log)}`);
}
