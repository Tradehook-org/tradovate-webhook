/**
 * Database Wrapper with Comprehensive Error Handling
 * 
 * This module provides:
 * - Automatic error wrapping for all database operations
 * - Connection health monitoring
 * - Automatic reconnection on failure
 * - Detailed error logging with context
 * - Metrics collection for monitoring
 */

import { DatabaseError, DatabaseConnectionError, DatabaseTimeoutError, NotFoundError } from './errors';

// Metrics for monitoring
interface DbMetrics {
  totalQueries: number;
  successfulQueries: number;
  failedQueries: number;
  totalLatencyMs: number;
  lastError: Error | null;
  lastErrorTime: Date | null;
  connectionErrors: number;
  timeoutErrors: number;
}

const metrics: DbMetrics = {
  totalQueries: 0,
  successfulQueries: 0,
  failedQueries: 0,
  totalLatencyMs: 0,
  lastError: null,
  lastErrorTime: null,
  connectionErrors: 0,
  timeoutErrors: 0,
};

/**
 * Get current database metrics
 */
export function getDbMetrics(): DbMetrics & { avgLatencyMs: number } {
  return {
    ...metrics,
    avgLatencyMs: metrics.totalQueries > 0 
      ? Math.round(metrics.totalLatencyMs / metrics.totalQueries) 
      : 0,
  };
}

/**
 * Reset database metrics (useful for testing)
 */
export function resetDbMetrics(): void {
  metrics.totalQueries = 0;
  metrics.successfulQueries = 0;
  metrics.failedQueries = 0;
  metrics.totalLatencyMs = 0;
  metrics.lastError = null;
  metrics.lastErrorTime = null;
  metrics.connectionErrors = 0;
  metrics.timeoutErrors = 0;
}

/**
 * Categorize database errors for proper handling
 */
function categorizeError(error: Error, operation: string, table?: string): DatabaseError {
  const message = error.message.toLowerCase();
  
  // Connection errors
  if (
    message.includes('econnrefused') ||
    message.includes('econnreset') ||
    message.includes('connection lost') ||
    message.includes('cannot connect') ||
    message.includes('connection refused')
  ) {
    metrics.connectionErrors++;
    return new DatabaseConnectionError(
      `Database connection failed during '${operation}': ${error.message}`,
      error
    );
  }
  
  // Timeout errors
  if (
    message.includes('etimedout') ||
    message.includes('timeout') ||
    message.includes('lock wait')
  ) {
    metrics.timeoutErrors++;
    return new DatabaseTimeoutError(
      `Database operation '${operation}' timed out: ${error.message}`,
      error
    );
  }
  
  // Generic database error
  return new DatabaseError(
    `Database operation '${operation}' failed: ${error.message}`,
    error,
    operation,
    table
  );
}

/**
 * Wrap a database operation with error handling and metrics
 */
export async function withDbErrorHandling<T>(
  operation: () => Promise<T>,
  operationName: string,
  tableName?: string
): Promise<T> {
  const startTime = Date.now();
  metrics.totalQueries++;
  
  try {
    const result = await operation();
    const duration = Date.now() - startTime;
    
    metrics.successfulQueries++;
    metrics.totalLatencyMs += duration;
    
    // Log slow queries (>500ms)
    if (duration > 500) {
      console.warn(`[DB] Slow query detected: ${operationName} took ${duration}ms`);
    }
    
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    metrics.failedQueries++;
    metrics.totalLatencyMs += duration;
    metrics.lastError = error as Error;
    metrics.lastErrorTime = new Date();
    
    const dbError = categorizeError(error as Error, operationName, tableName);
    
    console.error(`[DB] ${operationName} failed after ${duration}ms:`, {
      operation: operationName,
      table: tableName,
      errorType: dbError.constructor.name,
      errorCode: dbError.code,
      message: dbError.message,
      originalError: (error as Error).message,
    });
    
    throw dbError;
  }
}

/**
 * Wrap a database operation that returns a single result
 * Throws NotFoundError if result is null/undefined
 */
export async function withDbErrorHandlingRequired<T>(
  operation: () => Promise<T | null | undefined>,
  operationName: string,
  entityName: string,
  identifier?: string | number,
  tableName?: string
): Promise<T> {
  const result = await withDbErrorHandling(operation, operationName, tableName);
  
  if (result === null || result === undefined) {
    throw new NotFoundError(entityName, identifier);
  }
  
  return result;
}

/**
 * Wrap a database operation that returns an array
 * Returns empty array on failure (graceful degradation)
 */
export async function withDbErrorHandlingArray<T>(
  operation: () => Promise<T[]>,
  operationName: string,
  tableName?: string,
  throwOnError: boolean = false
): Promise<T[]> {
  try {
    return await withDbErrorHandling(operation, operationName, tableName);
  } catch (error) {
    if (throwOnError) {
      throw error;
    }
    console.error(`[DB] ${operationName} failed, returning empty array:`, (error as Error).message);
    return [];
  }
}

/**
 * Execute a database operation with automatic retry
 */
export async function withDbRetry<T>(
  operation: () => Promise<T>,
  operationName: string,
  maxRetries: number = 3,
  baseDelayMs: number = 100
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry on non-retryable errors
      if (!isRetryableDbError(error as Error)) {
        throw error;
      }
      
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        console.warn(`[DB] ${operationName} failed (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
}

/**
 * Check if a database error is retryable
 */
function isRetryableDbError(error: Error): boolean {
  if (error instanceof DatabaseConnectionError) return true;
  if (error instanceof DatabaseTimeoutError) return true;
  
  const message = error.message.toLowerCase();
  return (
    message.includes('deadlock') ||
    message.includes('lock wait timeout') ||
    message.includes('too many connections') ||
    message.includes('connection pool') ||
    message.includes('econnrefused') ||
    message.includes('econnreset')
  );
}

/**
 * Transaction wrapper with error handling
 */
export async function withTransaction<T>(
  db: any,
  operation: (tx: any) => Promise<T>,
  operationName: string
): Promise<T> {
  return withDbErrorHandling(
    async () => {
      return await db.transaction(async (tx: any) => {
        return await operation(tx);
      });
    },
    `transaction:${operationName}`,
    undefined
  );
}

/**
 * Batch operation wrapper with partial success handling
 */
export async function withBatchOperation<T, R>(
  items: T[],
  operation: (item: T) => Promise<R>,
  operationName: string,
  options: {
    continueOnError?: boolean;
    maxConcurrent?: number;
  } = {}
): Promise<{ results: R[]; errors: Array<{ item: T; error: Error }> }> {
  const { continueOnError = true, maxConcurrent = 10 } = options;
  const results: R[] = [];
  const errors: Array<{ item: T; error: Error }> = [];
  
  // Process in batches to avoid overwhelming the database
  for (let i = 0; i < items.length; i += maxConcurrent) {
    const batch = items.slice(i, i + maxConcurrent);
    
    const batchPromises = batch.map(async (item, index) => {
      try {
        const result = await withDbErrorHandling(
          () => operation(item),
          `${operationName}[${i + index}]`
        );
        return { success: true as const, result, item };
      } catch (error) {
        if (!continueOnError) {
          throw error;
        }
        return { success: false as const, error: error as Error, item };
      }
    });
    
    const batchResults = await Promise.all(batchPromises);
    
    for (const result of batchResults) {
      if (result.success) {
        results.push(result.result);
      } else {
        errors.push({ item: result.item, error: result.error });
      }
    }
  }
  
  if (errors.length > 0) {
    console.warn(`[DB] ${operationName} completed with ${errors.length} errors out of ${items.length} items`);
  }
  
  return { results, errors };
}

/**
 * Health check for database connection
 */
export async function checkDbHealth(pool: any): Promise<{
  healthy: boolean;
  latencyMs: number;
  error?: string;
}> {
  const startTime = Date.now();
  
  try {
    const conn = await pool.getConnection();
    await conn.query('SELECT 1');
    conn.release();
    
    return {
      healthy: true,
      latencyMs: Date.now() - startTime,
    };
  } catch (error) {
    return {
      healthy: false,
      latencyMs: Date.now() - startTime,
      error: (error as Error).message,
    };
  }
}
