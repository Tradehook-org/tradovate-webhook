/**
 * Health Check Module
 * 
 * Provides comprehensive health monitoring for the application including:
 * - Database connectivity
 * - External service status
 * - System metrics
 */

import { Request, Response } from 'express';
import { getDb, getPool } from '../db';
import { getAllCircuitBreakerStats } from './circuitBreaker';

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  version: string;
  uptime: number;
  checks: {
    database: ComponentHealth;
    memory: ComponentHealth;
    eventLoop: ComponentHealth;
  };
}

interface ComponentHealth {
  status: 'healthy' | 'unhealthy';
  latency_ms?: number;
  details?: Record<string, unknown>;
  error?: string;
}

const startTime = Date.now();
const APP_VERSION = process.env.npm_package_version || '1.0.0';

/**
 * Check database connectivity and measure latency
 */
async function checkDatabase(): Promise<ComponentHealth> {
  const start = Date.now();
  
  try {
    const db = await getDb();
    if (!db) {
      return {
        status: 'unhealthy',
        error: 'Database connection not available',
      };
    }

    // Execute a simple query to verify connectivity
    const pool = getPool();
    if (pool) {
      const conn = await pool.getConnection();
      await conn.query('SELECT 1');
      conn.release();
    }

    const latency = Date.now() - start;
    
    return {
      status: 'healthy',
      latency_ms: latency,
      details: {
        connected: true,
      },
    };
  } catch (error: any) {
    return {
      status: 'unhealthy',
      latency_ms: Date.now() - start,
      error: error.message,
    };
  }
}

/**
 * Check memory usage
 */
function checkMemory(): ComponentHealth {
  const usage = process.memoryUsage();
  const heapUsedMB = Math.round(usage.heapUsed / 1024 / 1024);
  const heapTotalMB = Math.round(usage.heapTotal / 1024 / 1024);
  const rssMB = Math.round(usage.rss / 1024 / 1024);
  
  // Consider unhealthy if heap usage > 95%
  // Note: Node.js V8 heap naturally operates at high utilization (90%+)
  // This is normal behavior - V8 allocates small initial heap and GCs when needed
  const heapPercentage = (usage.heapUsed / usage.heapTotal) * 100;
  const isHealthy = heapPercentage < 95;
  
  return {
    status: isHealthy ? 'healthy' : 'unhealthy',
    details: {
      heapUsedMB,
      heapTotalMB,
      heapPercentage: Math.round(heapPercentage),
      rssMB,
    },
  };
}

/**
 * Check event loop latency
 */
async function checkEventLoop(): Promise<ComponentHealth> {
  return new Promise((resolve) => {
    const start = Date.now();
    
    setImmediate(() => {
      const latency = Date.now() - start;
      
      // Consider unhealthy if event loop latency > 100ms
      const isHealthy = latency < 100;
      
      resolve({
        status: isHealthy ? 'healthy' : 'unhealthy',
        latency_ms: latency,
        details: {
          threshold_ms: 100,
        },
      });
    });
  });
}

/**
 * Main health check endpoint handler
 * Returns 200 if healthy, 503 if unhealthy
 */
export async function healthCheckHandler(req: Request, res: Response) {
  const [database, eventLoop] = await Promise.all([
    checkDatabase(),
    checkEventLoop(),
  ]);
  
  const memory = checkMemory();
  
  const checks = { database, memory, eventLoop };
  
  // Determine overall status
  const allHealthy = Object.values(checks).every(c => c.status === 'healthy');
  const anyUnhealthy = Object.values(checks).some(c => c.status === 'unhealthy');
  
  let overallStatus: 'healthy' | 'degraded' | 'unhealthy';
  if (allHealthy) {
    overallStatus = 'healthy';
  } else if (anyUnhealthy && checks.database.status === 'unhealthy') {
    overallStatus = 'unhealthy';
  } else {
    overallStatus = 'degraded';
  }
  
  const health: HealthStatus & { circuitBreakers?: any[] } = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    version: APP_VERSION,
    uptime: Math.round((Date.now() - startTime) / 1000),
    checks,
    circuitBreakers: getAllCircuitBreakerStats(),
  };
  
  const statusCode = overallStatus === 'unhealthy' ? 503 : 200;
  res.status(statusCode).json(health);
}

/**
 * Simple liveness probe - just returns 200 if server is running
 */
export function livenessHandler(req: Request, res: Response) {
  res.status(200).json({ status: 'alive', timestamp: new Date().toISOString() });
}

/**
 * Readiness probe - checks if server is ready to accept traffic
 */
export async function readinessHandler(req: Request, res: Response) {
  try {
    const db = await getDb();
    if (!db) {
      return res.status(503).json({ 
        status: 'not ready', 
        reason: 'database not connected' 
      });
    }
    
    res.status(200).json({ status: 'ready', timestamp: new Date().toISOString() });
  } catch (error: any) {
    res.status(503).json({ 
      status: 'not ready', 
      reason: error.message 
    });
  }
}
