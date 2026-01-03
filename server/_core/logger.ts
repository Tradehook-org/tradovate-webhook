/**
 * Structured Logger Module
 * 
 * Provides structured JSON logging with log levels for production use.
 * Replaces console.log/error/warn with proper logging that:
 * - Supports log levels (debug, info, warn, error)
 * - Outputs structured JSON for log aggregation (ELK, Datadog, CloudWatch)
 * - Redacts sensitive data (passwords, tokens, API keys)
 * - Includes timestamps and context
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: string;
  data?: Record<string, any>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

// Sensitive field patterns to redact
const SENSITIVE_PATTERNS = [
  /password/i,
  /token/i,
  /secret/i,
  /apikey/i,
  /api_key/i,
  /authorization/i,
  /credential/i,
  /private/i,
  /accesstoken/i,
  /refreshtoken/i,
];

// Log level hierarchy
const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

// Current log level from environment
const currentLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) || 
  (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

/**
 * Redact sensitive values from an object
 */
function redactSensitive(obj: any, depth = 0): any {
  if (depth > 10) return '[MAX_DEPTH]';
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    // Redact JWT tokens
    if (obj.match(/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/)) {
      return '[REDACTED_JWT]';
    }
    // Redact long strings that look like secrets
    if (obj.length > 20 && obj.match(/^[A-Za-z0-9+/=_-]+$/)) {
      return '[REDACTED_SECRET]';
    }
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => redactSensitive(item, depth + 1));
  }
  
  if (typeof obj === 'object') {
    const redacted: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      const isSensitive = SENSITIVE_PATTERNS.some(pattern => pattern.test(key));
      if (isSensitive) {
        redacted[key] = '[REDACTED]';
      } else {
        redacted[key] = redactSensitive(value, depth + 1);
      }
    }
    return redacted;
  }
  
  return obj;
}

/**
 * Format and output a log entry
 */
function writeLog(entry: LogEntry): void {
  const output = JSON.stringify(entry);
  
  if (entry.level === 'error') {
    process.stderr.write(output + '\n');
  } else {
    process.stdout.write(output + '\n');
  }
}

/**
 * Check if a log level should be output
 */
function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[currentLevel];
}

/**
 * Create a log entry
 */
function createLogEntry(
  level: LogLevel,
  message: string,
  context?: string,
  data?: Record<string, any>,
  error?: Error
): LogEntry {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
  };
  
  if (context) {
    entry.context = context;
  }
  
  if (data) {
    entry.data = redactSensitive(data);
  }
  
  if (error) {
    entry.error = {
      name: error.name,
      message: error.message,
      stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined,
    };
  }
  
  return entry;
}

/**
 * Logger class with context support
 */
export class Logger {
  private context: string;
  
  constructor(context: string) {
    this.context = context;
  }
  
  debug(message: string, data?: Record<string, any>): void {
    if (shouldLog('debug')) {
      writeLog(createLogEntry('debug', message, this.context, data));
    }
  }
  
  info(message: string, data?: Record<string, any>): void {
    if (shouldLog('info')) {
      writeLog(createLogEntry('info', message, this.context, data));
    }
  }
  
  warn(message: string, data?: Record<string, any>): void {
    if (shouldLog('warn')) {
      writeLog(createLogEntry('warn', message, this.context, data));
    }
  }
  
  error(message: string, error?: Error | any, data?: Record<string, any>): void {
    if (shouldLog('error')) {
      const err = error instanceof Error ? error : undefined;
      const extraData = error instanceof Error ? data : { ...data, errorDetails: error };
      writeLog(createLogEntry('error', message, this.context, extraData, err));
    }
  }
}

/**
 * Create a logger instance for a specific context
 */
export function createLogger(context: string): Logger {
  return new Logger(context);
}

/**
 * Default logger for quick use
 */
export const logger = createLogger('app');

/**
 * Log levels for reference
 */
export { LOG_LEVELS, currentLevel };
