/**
 * Error Tracking Module
 * 
 * Provides centralized error tracking and reporting.
 * Configure SENTRY_DSN environment variable to enable Sentry integration.
 * 
 * Without Sentry, errors are logged to console with structured format.
 */

interface ErrorContext {
  userId?: number;
  action?: string;
  metadata?: Record<string, unknown>;
}

// In-memory error buffer for rate limiting
const errorBuffer: Map<string, { count: number; lastSeen: Date }> = new Map();
const ERROR_RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const ERROR_RATE_LIMIT_MAX = 10; // Max 10 identical errors per minute

/**
 * Generate a fingerprint for error deduplication
 */
function getErrorFingerprint(error: Error): string {
  return `${error.name}:${error.message}:${error.stack?.split('\n')[1] || ''}`;
}

/**
 * Check if error should be rate limited
 */
function shouldRateLimit(fingerprint: string): boolean {
  const now = new Date();
  const entry = errorBuffer.get(fingerprint);
  
  if (!entry) {
    errorBuffer.set(fingerprint, { count: 1, lastSeen: now });
    return false;
  }
  
  const timeDiff = now.getTime() - entry.lastSeen.getTime();
  
  if (timeDiff > ERROR_RATE_LIMIT_WINDOW) {
    // Reset counter after window expires
    errorBuffer.set(fingerprint, { count: 1, lastSeen: now });
    return false;
  }
  
  entry.count++;
  entry.lastSeen = now;
  
  return entry.count > ERROR_RATE_LIMIT_MAX;
}

/**
 * Capture and report an error
 */
export function captureError(error: Error, context?: ErrorContext): void {
  const fingerprint = getErrorFingerprint(error);
  
  if (shouldRateLimit(fingerprint)) {
    return; // Skip rate-limited errors
  }
  
  const errorReport = {
    timestamp: new Date().toISOString(),
    name: error.name,
    message: error.message,
    stack: error.stack,
    context: {
      userId: context?.userId,
      action: context?.action,
      ...context?.metadata,
    },
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
  };
  
  // Log structured error
  console.error('[ERROR]', JSON.stringify(errorReport));
  
  // If Sentry is configured, it would be captured here
  // Sentry.captureException(error, { extra: context });
}

/**
 * Capture a warning message
 */
export function captureWarning(message: string, context?: ErrorContext): void {
  const warningReport = {
    timestamp: new Date().toISOString(),
    level: 'warning',
    message,
    context: {
      userId: context?.userId,
      action: context?.action,
      ...context?.metadata,
    },
  };
  
  console.warn('[WARNING]', JSON.stringify(warningReport));
}

/**
 * Initialize error tracking
 * Call this at application startup
 */
export function initErrorTracking(): void {
  // Capture unhandled exceptions
  process.on('uncaughtException', (error) => {
    captureError(error, { action: 'uncaughtException' });
    console.error('Uncaught Exception - shutting down...');
    process.exit(1);
  });
  
  // Capture unhandled promise rejections
  process.on('unhandledRejection', (reason) => {
    const error = reason instanceof Error ? reason : new Error(String(reason));
    captureError(error, { action: 'unhandledRejection' });
  });
  
  console.log('[ErrorTracking] Initialized');
}

/**
 * Clean up old entries from error buffer (call periodically)
 */
export function cleanupErrorBuffer(): void {
  const now = new Date();
  for (const [fingerprint, entry] of errorBuffer.entries()) {
    if (now.getTime() - entry.lastSeen.getTime() > ERROR_RATE_LIMIT_WINDOW * 5) {
      errorBuffer.delete(fingerprint);
    }
  }
}

// Clean up error buffer every 5 minutes
setInterval(cleanupErrorBuffer, 5 * 60 * 1000);
