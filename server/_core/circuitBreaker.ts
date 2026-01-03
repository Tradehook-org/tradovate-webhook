/**
 * Circuit Breaker Pattern Implementation
 * 
 * Prevents cascading failures when external services (Tradovate API) are unavailable.
 * 
 * States:
 * - CLOSED: Normal operation, requests pass through
 * - OPEN: Service is failing, requests are rejected immediately
 * - HALF_OPEN: Testing if service has recovered
 * 
 * Configuration:
 * - failureThreshold: Number of failures before opening circuit
 * - successThreshold: Number of successes in half-open before closing
 * - timeout: Time in ms before attempting recovery (half-open)
 */

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerConfig {
  name: string;
  failureThreshold: number;  // Failures before opening
  successThreshold: number;  // Successes in half-open before closing
  timeout: number;           // Ms before attempting recovery
  monitorInterval?: number;  // Ms between health checks (optional)
}

export interface CircuitBreakerStats {
  name: string;
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailure: Date | null;
  lastSuccess: Date | null;
  totalRequests: number;
  totalFailures: number;
  totalSuccesses: number;
}

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failures: number = 0;
  private successes: number = 0;
  private lastFailure: Date | null = null;
  private lastSuccess: Date | null = null;
  private nextAttempt: number = 0;
  private totalRequests: number = 0;
  private totalFailures: number = 0;
  private totalSuccesses: number = 0;

  constructor(private config: CircuitBreakerConfig) {
    console.log(`[CircuitBreaker] Initialized "${config.name}" with threshold=${config.failureThreshold}, timeout=${config.timeout}ms`);
  }

  /**
   * Execute a function with circuit breaker protection
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    this.totalRequests++;

    // Check if circuit is open
    if (this.state === 'OPEN') {
      // Check if timeout has passed
      if (Date.now() < this.nextAttempt) {
        console.warn(`[CircuitBreaker] "${this.config.name}" is OPEN, rejecting request`);
        throw new CircuitBreakerError(
          `Circuit breaker "${this.config.name}" is open. Service temporarily unavailable.`,
          this.config.name,
          this.state
        );
      }
      
      // Transition to half-open
      this.state = 'HALF_OPEN';
      console.log(`[CircuitBreaker] "${this.config.name}" transitioning to HALF_OPEN`);
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  /**
   * Record a successful call
   */
  private onSuccess(): void {
    this.lastSuccess = new Date();
    this.totalSuccesses++;

    if (this.state === 'HALF_OPEN') {
      this.successes++;
      
      if (this.successes >= this.config.successThreshold) {
        this.state = 'CLOSED';
        this.failures = 0;
        this.successes = 0;
        console.log(`[CircuitBreaker] "${this.config.name}" CLOSED after ${this.config.successThreshold} successes`);
      }
    } else {
      // Reset failure count on success in closed state
      this.failures = 0;
    }
  }

  /**
   * Record a failed call
   */
  private onFailure(): void {
    this.lastFailure = new Date();
    this.totalFailures++;
    this.failures++;

    if (this.state === 'HALF_OPEN') {
      // Any failure in half-open reopens the circuit
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.config.timeout;
      this.successes = 0;
      console.warn(`[CircuitBreaker] "${this.config.name}" reopened after failure in HALF_OPEN`);
    } else if (this.failures >= this.config.failureThreshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.config.timeout;
      console.warn(`[CircuitBreaker] "${this.config.name}" OPENED after ${this.failures} failures`);
    }
  }

  /**
   * Get current circuit breaker statistics
   */
  getStats(): CircuitBreakerStats {
    return {
      name: this.config.name,
      state: this.state,
      failures: this.failures,
      successes: this.successes,
      lastFailure: this.lastFailure,
      lastSuccess: this.lastSuccess,
      totalRequests: this.totalRequests,
      totalFailures: this.totalFailures,
      totalSuccesses: this.totalSuccesses,
    };
  }

  /**
   * Get current state
   */
  getState(): CircuitState {
    return this.state;
  }

  /**
   * Check if circuit is allowing requests
   */
  isAvailable(): boolean {
    if (this.state === 'CLOSED') return true;
    if (this.state === 'OPEN' && Date.now() >= this.nextAttempt) return true;
    if (this.state === 'HALF_OPEN') return true;
    return false;
  }

  /**
   * Manually reset the circuit breaker
   */
  reset(): void {
    this.state = 'CLOSED';
    this.failures = 0;
    this.successes = 0;
    console.log(`[CircuitBreaker] "${this.config.name}" manually reset`);
  }

  /**
   * Force the circuit open (for maintenance)
   */
  forceOpen(): void {
    this.state = 'OPEN';
    this.nextAttempt = Date.now() + this.config.timeout;
    console.warn(`[CircuitBreaker] "${this.config.name}" forced OPEN`);
  }
}

/**
 * Custom error for circuit breaker rejections
 */
export class CircuitBreakerError extends Error {
  constructor(
    message: string,
    public readonly circuitName: string,
    public readonly circuitState: CircuitState
  ) {
    super(message);
    this.name = 'CircuitBreakerError';
  }
}

// ============================================================================
// PRE-CONFIGURED CIRCUIT BREAKERS
// ============================================================================

/**
 * Circuit breaker for Tradovate API calls
 * - Opens after 5 consecutive failures
 * - Waits 30 seconds before attempting recovery
 * - Needs 3 successes to close
 */
export const tradovateCircuitBreaker = new CircuitBreaker({
  name: 'tradovate-api',
  failureThreshold: 5,
  successThreshold: 3,
  timeout: 30000, // 30 seconds
});

/**
 * Circuit breaker for authentication calls
 * - More sensitive (opens after 3 failures)
 * - Longer recovery time (60 seconds)
 */
export const authCircuitBreaker = new CircuitBreaker({
  name: 'tradovate-auth',
  failureThreshold: 3,
  successThreshold: 2,
  timeout: 60000, // 60 seconds
});

/**
 * Get all circuit breaker stats for monitoring
 */
export function getAllCircuitBreakerStats(): CircuitBreakerStats[] {
  return [
    tradovateCircuitBreaker.getStats(),
    authCircuitBreaker.getStats(),
  ];
}

/**
 * Reset all circuit breakers (for admin use)
 */
export function resetAllCircuitBreakers(): void {
  tradovateCircuitBreaker.reset();
  authCircuitBreaker.reset();
  console.log('[CircuitBreaker] All circuit breakers reset');
}
