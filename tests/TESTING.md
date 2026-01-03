# NinjaTrader Signal Flow Testing Guide

This document provides comprehensive instructions for running the integration tests and load tests for the NinjaTrader signal flow system.

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Integration Tests](#integration-tests)
4. [Load Tests (k6)](#load-tests-k6)
5. [Test Scenarios](#test-scenarios)
6. [Interpreting Results](#interpreting-results)
7. [CI/CD Integration](#cicd-integration)
8. [Troubleshooting](#troubleshooting)

---

## Overview

The NinjaTrader signal flow testing suite validates three critical requirements:

| Test | Purpose | Success Criteria |
|------|---------|------------------|
| **Latency Test** | Measure time from signal creation to delivery | P95 < 200ms |
| **Recovery Test** | Verify atomic locking prevents double-execution | 100% single delivery |
| **Paywall Test** | Confirm subscription enforcement | 402 on expired subscription |

---

## Prerequisites

### For Integration Tests

```bash
# Required environment variables
# Note: Use CLIENT_FOUND_ROWS=true for atomic locking to work correctly
export DATABASE_URL="mysql://user:pass@host:3306/database?clientFoundRows=true"

# Optional: Use existing user ID (if not provided, tests create a temporary user)
export NINJATRADER_TEST_USER_ID="123"
```

> **Important:** The `clientFoundRows=true` parameter is required for the atomic locking tests to correctly report `affectedRows`. Without it, MySQL returns the number of rows matched, not changed.

### Database Requirements

The database must use **InnoDB engine** for row-level locking. Verify with:

```sql
SHOW TABLE STATUS WHERE Name = 'ninjatrader_signals';
-- Engine column should show 'InnoDB'
```

Or via `information_schema`:

```sql
SELECT TABLE_NAME, ENGINE 
FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = 'your_database' AND TABLE_NAME = 'ninjatrader_signals';
```

### For Load Tests (k6)

Install k6 using one of the following methods:

**macOS:**
```bash
brew install k6
```

**Linux (Debian/Ubuntu):**
```bash
# Add k6 GPG key and repository
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /etc/apt/keyrings/k6-archive-keyring.gpg
echo "deb [signed-by=/etc/apt/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

**Windows:**
```bash
choco install k6
```

**Docker:**
```bash
docker pull grafana/k6
```

---

## Integration Tests

### Setup

```bash
cd /path/to/tradovate-webhook-main

# Install dependencies (if not already installed)
pnpm install

# Set environment variables
export DATABASE_URL="mysql://user:pass@host:3306/database?clientFoundRows=true"
```

### Running All Integration Tests

```bash
pnpm test:integration:ninjatrader
```

### Running Specific Test Suites

```bash
# Latency tests only
pnpm vitest run server/ninjatrader/signal_flow.integration.test.ts -t "Latency"

# Recovery tests only
pnpm vitest run server/ninjatrader/signal_flow.integration.test.ts -t "Recovery"

# Paywall tests only
pnpm vitest run server/ninjatrader/signal_flow.integration.test.ts -t "Paywall"
```

### Test Data Management

The integration tests follow these data management rules:

1. **Setup:** Creates a temporary test broker and subscription
2. **Execution:** Creates test signals within each test
3. **Teardown:** Automatically deletes all test data (signals, broker) after tests complete

> **Note:** If `NINJATRADER_TEST_USER_ID` is not provided, tests create a temporary user. For production databases, always provide an existing test user ID to avoid orphaned records.

### Expected Output

```
[LATENCY TEST RESULTS]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Iterations:     10
  Average:        12.45ms
  Min:            8.21ms
  Max:            24.67ms
  P95:            21.33ms
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[RECOVERY TEST RESULTS]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Poller A delivered:  1 signal(s)
  Poller B delivered:  0 signal(s)
  Total delivered:     1 (expected: 1)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[RAPID POLLING TEST RESULTS]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Signals created:     20
  Total delivered:     20
  Delivery rate:       100.0%
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## Load Tests (k6)

### Basic Run

```bash
# Start your server first
pnpm dev

# In another terminal, run k6
k6 run tests/load/ninjatrader_latency.js
```

### With Custom Configuration

```bash
# Set environment variables
export BASE_URL="https://your-staging-server.com"
export NINJATRADER_API_KEY="nth_your_api_key"
export WEBHOOK_TOKEN="your_webhook_token"

# Run with custom VUs and duration
k6 run --vus 20 --duration 120s tests/load/ninjatrader_latency.js
```

### Using Docker

```bash
# Run k6 via Docker with script from stdin
docker run -i grafana/k6 run - < tests/load/ninjatrader_latency.js

# Or mount the tests directory
docker run -v $(pwd)/tests:/tests -i grafana/k6 run /tests/load/ninjatrader_latency.js
```

### Output to JSON (for analysis)

```bash
k6 run --out json=results.json tests/load/ninjatrader_latency.js
```

#### Parsing JSON Output

The JSON output contains metrics that can be parsed for CI/CD thresholds:

```bash
# Extract P95 poll latency
cat results.json | jq -r 'select(.metric == "poll_latency_ms" and .type == "Point") | .data.value' | sort -n | tail -1

# Or use k6's built-in summary
k6 run --summary-export=summary.json tests/load/ninjatrader_latency.js
cat summary.json | jq '.metrics.poll_latency_ms.values["p(95)"]'
```

---

## Test Scenarios

The k6 script includes three scenarios that run in parallel:

### 1. Steady Polling (`steady_polling`)

Simulates 5 NinjaTrader clients continuously polling for signals.

- **Duration:** 30 seconds
- **VUs:** 5 constant
- **Poll Interval:** 500ms

### 2. Burst Webhooks (`burst_webhooks`)

Simulates TradingView alerts with ramping traffic.

- **Duration:** 60 seconds
- **Rate:** 1 → 5 → 10 → 20 → 5 → 0 requests/second
- **Max VUs:** 50

### 3. Concurrent Polling (`concurrent_polling`)

Stress tests the atomic locking mechanism.

- **Duration:** 60 seconds
- **VUs:** 1 → 10 → 10 → 0 (ramping)

---

## Interpreting Results

### k6 Custom Metrics

| Metric Name | Type | Description | Threshold |
|-------------|------|-------------|-----------|
| `poll_latency_ms` | Trend | Time for poll request to complete | P95 < 200ms, avg < 100ms |
| `webhook_latency_ms` | Trend | Time for webhook processing | P95 < 500ms, avg < 200ms |
| `signal_latency_ms` | Trend | End-to-end signal delivery time | P95 < 1000ms, avg < 500ms |
| `success_rate` | Rate | Percentage of successful requests | > 95% |
| `signals_delivered` | Counter | Total signals successfully delivered | N/A |
| `signals_failed` | Counter | Total signals that failed | N/A |
| `paywall_blocked` | Counter | Requests blocked by paywall (402) | N/A |

### Sample k6 Output

```
          /\      |‾‾| /‾‾/   /‾‾/   
     /\  /  \     |  |/  /   /  /    
    /  \/    \    |     (   /   ‾‾\  
   /          \   |  |\  \ |  (‾)  | 
  / __________ \  |__| \__\ \_____/ .io

  scenarios: (100.00%) 3 scenarios, 55 max VUs, 2m0s max duration

     ✓ poll status is 200
     ✓ poll response has signals array
     ✓ poll latency < 200ms
     ✓ webhook status is 200 or 201
     ✓ webhook latency < 500ms

     checks.........................: 100.00% ✓ 5541  ✗ 0
   ✓ poll_latency_ms................: avg=42.15ms  min=12ms  med=35ms  max=198ms  p(90)=82ms  p(95)=105ms
   ✓ signal_latency_ms..............: avg=156.32ms min=45ms  med=134ms max=567ms  p(90)=312ms p(95)=423ms
     signals_delivered..............: 847     14.116667/s
     success_rate...................: 100.00% ✓ 1847  ✗ 0
   ✓ webhook_latency_ms.............: avg=78.45ms  min=23ms  med=65ms  max=345ms  p(90)=156ms p(95)=198ms
```

### Pass/Fail Criteria

All thresholds must pass for the test to be considered successful:

```
✓ poll_latency_ms    p(95)=105ms   (threshold: p(95) < 200ms ✓)
✓ webhook_latency_ms p(95)=198ms   (threshold: p(95) < 500ms ✓)
✓ signal_latency_ms  p(95)=423ms   (threshold: p(95) < 1000ms ✓)
✓ success_rate       100.00%       (threshold: rate > 0.95 ✓)
```

---

## CI/CD Integration

### GitHub Actions Workflow

Create `.github/workflows/integration-tests.yml`:

```yaml
name: Integration Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  integration-tests:
    runs-on: ubuntu-latest
    
    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_ROOT_PASSWORD: testpass
          MYSQL_DATABASE: tradovate_test
        # Let Docker assign a random host port to avoid conflicts
        ports:
          - 3306/tcp
        options: >-
          --health-cmd="mysqladmin ping -h localhost"
          --health-interval=10s
          --health-timeout=5s
          --health-retries=5

    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
      
      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 9
      
      - name: Install dependencies
        run: pnpm install
      
      - name: Run database migrations
        env:
          DATABASE_URL: mysql://root:testpass@localhost:${{ job.services.mysql.ports['3306'] }}/tradovate_test?clientFoundRows=true
        run: pnpm db:push
      
      - name: Run integration tests
        env:
          DATABASE_URL: mysql://root:testpass@localhost:${{ job.services.mysql.ports['3306'] }}/tradovate_test?clientFoundRows=true
        run: pnpm test:integration:ninjatrader

  load-tests:
    runs-on: ubuntu-latest
    needs: integration-tests
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v4
      
      - name: Install k6
        run: |
          sudo mkdir -p /etc/apt/keyrings
          curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /etc/apt/keyrings/k6-archive-keyring.gpg
          echo "deb [signed-by=/etc/apt/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
          sudo apt-get update
          sudo apt-get install k6
      
      - name: Run load tests
        env:
          BASE_URL: ${{ secrets.STAGING_URL }}
          NINJATRADER_API_KEY: ${{ secrets.NINJATRADER_TEST_API_KEY }}
          WEBHOOK_TOKEN: ${{ secrets.WEBHOOK_TEST_TOKEN }}
        run: k6 run --out json=results.json tests/load/ninjatrader_latency.js
      
      - name: Upload results
        uses: actions/upload-artifact@v4
        with:
          name: k6-results
          path: results.json
```

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `STAGING_URL` | Base URL of staging server (e.g., `https://staging.example.com`) |
| `NINJATRADER_TEST_API_KEY` | API key for test broker |
| `WEBHOOK_TEST_TOKEN` | Webhook token for test broker |

### k6 Cloud Integration

For advanced monitoring and historical analysis:

```bash
# Login to k6 Cloud
k6 login cloud --token YOUR_K6_CLOUD_TOKEN

# Run with cloud output
k6 run --out cloud tests/load/ninjatrader_latency.js
```

---

## Troubleshooting

### Integration Tests Skip All Tests

**Symptom:** All tests show as "skipped"

**Cause:** `DATABASE_URL` environment variable not set.

**Solution:**
```bash
export DATABASE_URL="mysql://user:pass@host:3306/database?clientFoundRows=true"
```

### Atomic Locking Test Fails (affectedRows always 0)

**Symptom:** Recovery test reports both pollers delivered 0 signals.

**Cause:** `CLIENT_FOUND_ROWS` flag not enabled in database connection.

**Solution:** Add `?clientFoundRows=true` to your DATABASE_URL:
```bash
export DATABASE_URL="mysql://user:pass@host:3306/database?clientFoundRows=true"
```

### Atomic Locking Test Fails (both pollers deliver)

**Symptom:** Recovery test reports total delivered > 1.

**Cause:** Table not using InnoDB engine (no row-level locking).

**Solution:** Convert table to InnoDB:
```sql
ALTER TABLE ninjatrader_signals ENGINE=InnoDB;
```

### k6 Connection Refused

**Symptom:** `dial tcp: connection refused`

**Cause:** Server not running or wrong BASE_URL.

**Solution:**
```bash
# Start the server
pnpm dev

# Verify BASE_URL (default is localhost:3000)
export BASE_URL="http://localhost:3000"
```

### 402 Payment Required Errors in Load Tests

**Symptom:** High `paywall_blocked` count in k6 results.

**Cause:** Test API key belongs to a user without active subscription.

**Solution:** Ensure the test user has an active subscription in the database:
```sql
UPDATE subscriptions SET status = 'active' WHERE user_id = YOUR_TEST_USER_ID;
```

### High Latency in Load Tests

**Possible Causes:**
1. Database connection pool exhausted
2. Server under-provisioned
3. Network latency to database

**Solutions:**
1. Increase database connection pool size in your ORM config
2. Scale server resources (CPU/memory)
3. Use a database in the same region/availability zone

### Test Data Leaks

**Symptom:** Test data remains in database after test run.

**Cause:** Tests crashed before teardown completed.

**Solution:** Manually clean up test data:
```sql
-- Delete test signals
DELETE FROM ninjatrader_signals WHERE signal_id LIKE 'lat_test_%' OR signal_id LIKE 'recovery_test_%' OR signal_id LIKE 'rapid_test_%';

-- Delete test brokers
DELETE FROM ninjatrader_brokers WHERE broker_name = 'Integration Test Broker';
```

---

## Quick Reference Cheatsheet

```bash
# Run all unit tests
pnpm test

# Run NinjaTrader integration tests
export DATABASE_URL="mysql://user:pass@host:3306/db?clientFoundRows=true"
pnpm test:integration:ninjatrader

# Run k6 load tests (local server)
pnpm dev &
k6 run tests/load/ninjatrader_latency.js

# Run k6 load tests (staging)
export BASE_URL="https://staging.example.com"
export NINJATRADER_API_KEY="nth_xxx"
k6 run tests/load/ninjatrader_latency.js

# Export k6 results to JSON
k6 run --out json=results.json tests/load/ninjatrader_latency.js
```

---

## Contact

For questions or issues with these tests, please open an issue in the repository.
