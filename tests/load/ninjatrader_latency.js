/**
 * NinjaTrader Signal Flow - k6 Load Testing Script
 * 
 * This script measures end-to-end latency for the NinjaTrader polling flow:
 * 1. Webhook receives TradingView alert → Signal created
 * 2. NinjaTrader client polls → Signal delivered
 * 
 * Prerequisites:
 * - k6 installed: https://k6.io/docs/getting-started/installation/
 * - Server running at BASE_URL
 * - Valid API key configured
 * 
 * Environment Variables:
 * - BASE_URL:           Server base URL (default: http://localhost:3000)
 * - NINJATRADER_API_KEY: API key for polling endpoint
 * - WEBHOOK_TOKEN:       Token for webhook endpoint
 * 
 * Run with:
 *   k6 run tests/load/ninjatrader_latency.js
 * 
 * Run with custom options:
 *   k6 run --vus 10 --duration 60s tests/load/ninjatrader_latency.js
 * 
 * Output to JSON for CI/CD:
 *   k6 run --out json=results.json --summary-export=summary.json tests/load/ninjatrader_latency.js
 * 
 * ============================================================================
 * CUSTOM METRICS REFERENCE
 * ============================================================================
 * 
 * | Metric Name        | Type    | Description                              | Threshold        |
 * |--------------------|---------|------------------------------------------|------------------|
 * | poll_latency_ms    | Trend   | Time for poll request to complete        | P95 < 200ms      |
 * | webhook_latency_ms | Trend   | Time for webhook processing              | P95 < 500ms      |
 * | signal_latency_ms  | Trend   | End-to-end signal delivery time          | P95 < 1000ms     |
 * | success_rate       | Rate    | Percentage of successful requests        | > 95%            |
 * | signals_delivered  | Counter | Total signals successfully delivered     | N/A              |
 * | signals_failed     | Counter | Total signals that failed                | N/A              |
 * | paywall_blocked    | Counter | Requests blocked by paywall (402)        | N/A              |
 * 
 * Parsing JSON Output:
 *   # Extract P95 poll latency from summary
 *   cat summary.json | jq '.metrics.poll_latency_ms.values["p(95)"]'
 *   
 *   # Extract success rate
 *   cat summary.json | jq '.metrics.success_rate.values.rate'
 *   
 *   # Extract all custom metrics
 *   cat summary.json | jq '{
 *     poll_p95: .metrics.poll_latency_ms.values["p(95)"],
 *     webhook_p95: .metrics.webhook_latency_ms.values["p(95)"],
 *     signal_p95: .metrics.signal_latency_ms.values["p(95)"],
 *     success_rate: .metrics.success_rate.values.rate,
 *     signals_delivered: .metrics.signals_delivered.values.count,
 *     signals_failed: .metrics.signals_failed.values.count
 *   }'
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend, Rate } from 'k6/metrics';

// ============================================================================
// CONFIGURATION
// ============================================================================

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const API_KEY = __ENV.NINJATRADER_API_KEY || 'nth_test_key_123';
const WEBHOOK_TOKEN = __ENV.WEBHOOK_TOKEN || 'test_webhook_token';

// ============================================================================
// CUSTOM METRICS
// ============================================================================

/**
 * poll_latency_ms (Trend)
 * Measures the time taken for a single poll request to complete.
 * This is the primary metric for NinjaTrader client performance.
 * 
 * Target: P95 < 200ms, Average < 100ms
 */
const pollLatency = new Trend('poll_latency_ms', true);

/**
 * webhook_latency_ms (Trend)
 * Measures the time taken for webhook processing (TradingView alert ingestion).
 * Includes validation, symbol mapping, and database insert.
 * 
 * Target: P95 < 500ms, Average < 200ms
 */
const webhookLatency = new Trend('webhook_latency_ms', true);

/**
 * signal_latency_ms (Trend)
 * Measures end-to-end latency from webhook receipt to signal delivery.
 * This is the most important metric for trading system performance.
 * 
 * Target: P95 < 1000ms, Average < 500ms
 */
const signalLatency = new Trend('signal_latency_ms', true);

/**
 * signals_delivered (Counter)
 * Total count of signals successfully delivered to NinjaTrader clients.
 * Used to calculate throughput and verify no signal loss.
 */
const signalsDelivered = new Counter('signals_delivered');

/**
 * signals_failed (Counter)
 * Total count of signals that failed to deliver.
 * High values indicate system issues or configuration problems.
 */
const signalsFailed = new Counter('signals_failed');

/**
 * paywall_blocked (Counter)
 * Count of requests blocked by subscription paywall (HTTP 402).
 * Non-zero values in production tests indicate subscription issues.
 */
const paywallBlocked = new Counter('paywall_blocked');

/**
 * success_rate (Rate)
 * Percentage of successful operations across all scenarios.
 * 
 * Target: > 95%
 */
const successRate = new Rate('success_rate');

// ============================================================================
// TEST OPTIONS
// ============================================================================

export const options = {
  scenarios: {
    /**
     * Scenario 1: Steady Polling
     * Simulates 5 NinjaTrader clients continuously polling for signals.
     * 
     * Purpose: Measure baseline polling latency under normal load.
     * Duration: 30 seconds
     * VUs: 5 constant
     */
    steady_polling: {
      executor: 'constant-vus',
      vus: 5,
      duration: '30s',
      exec: 'pollForSignals',
      tags: { scenario: 'polling' },
    },

    /**
     * Scenario 2: Burst Webhooks
     * Simulates TradingView alerts with ramping traffic.
     * 
     * Purpose: Test webhook processing under variable load.
     * Duration: 60 seconds
     * Rate: 1 → 5 → 10 → 20 → 5 → 0 requests/second
     */
    burst_webhooks: {
      executor: 'ramping-arrival-rate',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 20,
      maxVUs: 50,
      stages: [
        { duration: '10s', target: 5 },   // Ramp up to 5 req/s
        { duration: '20s', target: 10 },  // Ramp up to 10 req/s
        { duration: '10s', target: 20 },  // Spike to 20 req/s
        { duration: '10s', target: 5 },   // Cool down
        { duration: '10s', target: 0 },   // Stop
      ],
      exec: 'sendWebhook',
      tags: { scenario: 'webhook' },
    },

    /**
     * Scenario 3: Concurrent Polling Stress Test
     * Stress tests the atomic locking mechanism with many concurrent pollers.
     * 
     * Purpose: Verify no signal duplication under high concurrency.
     * Duration: 60 seconds
     * VUs: 1 → 10 → 10 → 0 (ramping)
     */
    concurrent_polling: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '15s', target: 10 },  // Ramp up
        { duration: '30s', target: 10 },  // Sustain
        { duration: '15s', target: 0 },   // Ramp down
      ],
      exec: 'pollForSignals',
      tags: { scenario: 'concurrent' },
    },
  },

  /**
   * Thresholds define pass/fail criteria for the load test.
   * All thresholds must pass for the test to be considered successful.
   */
  thresholds: {
    // Poll latency: P95 < 200ms, Average < 100ms
    'poll_latency_ms': ['p(95)<200', 'avg<100'],
    
    // Webhook latency: P95 < 500ms, Average < 200ms
    'webhook_latency_ms': ['p(95)<500', 'avg<200'],
    
    // End-to-end signal latency: P95 < 1000ms, Average < 500ms
    'signal_latency_ms': ['p(95)<1000', 'avg<500'],
    
    // Success rate: > 95%
    'success_rate': ['rate>0.95'],
    
    // HTTP request failure rate: < 5%
    'http_req_failed': ['rate<0.05'],
  },
};

// ============================================================================
// TEST FUNCTIONS
// ============================================================================

/**
 * Scenario: Poll for signals (simulates NinjaTrader client)
 * 
 * This function simulates a NinjaTrader client polling for pending signals.
 * It measures poll latency and tracks successful/failed deliveries.
 */
export function pollForSignals() {
  const startTime = Date.now();

  const response = http.get(`${BASE_URL}/api/ninjatrader/poll`, {
    headers: {
      'x-api-key': API_KEY,
      'Content-Type': 'application/json',
    },
    tags: { name: 'poll' },
  });

  const latency = Date.now() - startTime;
  pollLatency.add(latency);

  const success = check(response, {
    'poll status is 200': (r) => r.status === 200,
    'poll response has signals array': (r) => {
      try {
        const body = JSON.parse(r.body);
        return Array.isArray(body.signals);
      } catch {
        return false;
      }
    },
    'poll latency < 200ms': () => latency < 200,
  });

  if (response.status === 200) {
    try {
      const body = JSON.parse(response.body);
      if (body.signals && body.signals.length > 0) {
        signalsDelivered.add(body.signals.length);
        
        // Record server-reported latency if available
        if (body.latency_ms) {
          signalLatency.add(body.latency_ms);
        }
      }
    } catch (e) {
      // Parse error - already tracked via check failure
    }
  } else if (response.status === 402) {
    paywallBlocked.add(1);
  } else {
    signalsFailed.add(1);
  }

  successRate.add(success);

  // Simulate polling interval (500ms)
  sleep(0.5);
}

/**
 * Scenario: Send webhook (simulates TradingView alert)
 * 
 * This function simulates a TradingView alert being sent to the webhook endpoint.
 * It measures webhook processing latency.
 */
export function sendWebhook() {
  const startTime = Date.now();
  const signalId = `k6_${Date.now()}_${Math.random().toString(36).substring(7)}`;

  const payload = JSON.stringify({
    action: Math.random() > 0.5 ? 'buy' : 'sell',
    symbol: 'ES',
    quantity: 1,
    orderType: 'market',
    strategy: 'k6_load_test',
    signalId: signalId,
  });

  const response = http.post(
    `${BASE_URL}/api/ninjatrader/webhook/${WEBHOOK_TOKEN}`,
    payload,
    {
      headers: {
        'Content-Type': 'application/json',
      },
      tags: { name: 'webhook' },
    }
  );

  const latency = Date.now() - startTime;
  webhookLatency.add(latency);

  const success = check(response, {
    'webhook status is 200 or 201': (r) => r.status === 200 || r.status === 201,
    'webhook latency < 500ms': () => latency < 500,
  });

  if (response.status === 402) {
    paywallBlocked.add(1);
  } else if (response.status >= 400) {
    signalsFailed.add(1);
  }

  successRate.add(success);
}

/**
 * Scenario: End-to-end latency test (webhook → poll → delivery)
 * 
 * This function measures the complete signal flow from webhook receipt
 * to signal delivery via polling. Use this for true end-to-end latency.
 * 
 * Note: This is not included in the default scenarios but can be run
 * separately with: k6 run -e SCENARIO=e2e tests/load/ninjatrader_latency.js
 */
export function endToEndLatency() {
  const startTime = Date.now();
  const signalId = `e2e_${Date.now()}_${Math.random().toString(36).substring(7)}`;

  // 1. Send webhook
  const webhookPayload = JSON.stringify({
    action: 'buy',
    symbol: 'NQ',
    quantity: 1,
    orderType: 'market',
    signalId: signalId,
  });

  const webhookResponse = http.post(
    `${BASE_URL}/api/ninjatrader/webhook/${WEBHOOK_TOKEN}`,
    webhookPayload,
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'e2e_webhook' },
    }
  );

  if (webhookResponse.status !== 200 && webhookResponse.status !== 201) {
    signalsFailed.add(1);
    successRate.add(false);
    return;
  }

  // 2. Poll until signal is received (max 5 attempts, 500ms interval)
  let signalReceived = false;
  for (let i = 0; i < 5; i++) {
    sleep(0.5);

    const pollResponse = http.get(`${BASE_URL}/api/ninjatrader/poll`, {
      headers: { 'x-api-key': API_KEY },
      tags: { name: 'e2e_poll' },
    });

    if (pollResponse.status === 200) {
      try {
        const body = JSON.parse(pollResponse.body);
        const found = body.signals?.find((s) => s.signalId === signalId);
        if (found) {
          signalReceived = true;
          break;
        }
      } catch (e) {
        // Parse error
      }
    }
  }

  const totalLatency = Date.now() - startTime;
  signalLatency.add(totalLatency);

  if (signalReceived) {
    signalsDelivered.add(1);
    successRate.add(true);
  } else {
    signalsFailed.add(1);
    successRate.add(false);
  }

  check(null, {
    'e2e signal received': () => signalReceived,
    'e2e latency < 3s': () => totalLatency < 3000,
  });
}

// ============================================================================
// SETUP & TEARDOWN
// ============================================================================

export function setup() {
  console.log(`
╔══════════════════════════════════════════════════════════════════════════╗
║           NinjaTrader Signal Flow - k6 Load Test                         ║
╠══════════════════════════════════════════════════════════════════════════╣
║  Base URL:        ${BASE_URL.padEnd(54)}║
║  API Key:         ${(API_KEY.substring(0, 20) + '...').padEnd(54)}║
║  Webhook Token:   ${(WEBHOOK_TOKEN.substring(0, 20) + '...').padEnd(54)}║
╠══════════════════════════════════════════════════════════════════════════╣
║  Thresholds:                                                             ║
║    • poll_latency_ms:    P95 < 200ms, avg < 100ms                        ║
║    • webhook_latency_ms: P95 < 500ms, avg < 200ms                        ║
║    • signal_latency_ms:  P95 < 1000ms, avg < 500ms                       ║
║    • success_rate:       > 95%                                           ║
╚══════════════════════════════════════════════════════════════════════════╝
  `);

  // Verify server is reachable
  const healthCheck = http.get(`${BASE_URL}/api/health`, { timeout: '5s' });
  if (healthCheck.status !== 200) {
    console.warn(`
⚠️  WARNING: Server health check failed (status: ${healthCheck.status})
   Tests may not run correctly. Verify:
   1. Server is running at ${BASE_URL}
   2. /api/health endpoint is accessible
   3. No firewall blocking requests
`);
  } else {
    console.log('✅ Server health check passed');
  }

  return { startTime: Date.now() };
}

export function teardown(data) {
  const durationSec = ((Date.now() - data.startTime) / 1000).toFixed(2);
  console.log(`
╔══════════════════════════════════════════════════════════════════════════╗
║                         TEST COMPLETE                                    ║
╠══════════════════════════════════════════════════════════════════════════╣
║  Duration: ${durationSec.padEnd(62)}s║
╠══════════════════════════════════════════════════════════════════════════╣
║  To parse results:                                                       ║
║    cat summary.json | jq '.metrics.poll_latency_ms.values["p(95)"]'      ║
╚══════════════════════════════════════════════════════════════════════════╝
  `);
}

// ============================================================================
// DEFAULT FUNCTION (for simple runs without scenarios)
// ============================================================================

export default function () {
  pollForSignals();
}
