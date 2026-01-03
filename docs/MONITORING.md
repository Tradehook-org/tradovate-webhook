# Monitoring & Metrics Guide

This document describes the monitoring infrastructure and metrics collection for the Tradovate Webhook Service.

## Overview

The service provides comprehensive monitoring through:

1. **Health Check Endpoints** - Real-time system status
2. **Structured Logging** - JSON-formatted logs for aggregation
3. **Circuit Breaker Status** - External service health
4. **Request Metrics** - Performance and error tracking

---

## Health Check Endpoints

### Full Health Check

```bash
GET /api/health
```

Returns comprehensive system status:

```json
{
  "status": "healthy",
  "timestamp": "2026-01-03T12:00:00.000Z",
  "version": "1.0.0",
  "uptime": 86400,
  "checks": {
    "database": {
      "status": "healthy",
      "latency_ms": 5,
      "details": { "connected": true }
    },
    "memory": {
      "status": "healthy",
      "details": {
        "heapUsedMB": 128,
        "heapTotalMB": 256,
        "heapPercentage": 50,
        "rssMB": 320
      }
    },
    "eventLoop": {
      "status": "healthy",
      "latency_ms": 1,
      "details": { "threshold_ms": 100 }
    }
  },
  "circuitBreakers": [
    {
      "name": "tradovate-api",
      "state": "CLOSED",
      "failures": 0,
      "successes": 0,
      "totalRequests": 1523,
      "totalFailures": 2,
      "totalSuccesses": 1521
    },
    {
      "name": "tradovate-auth",
      "state": "CLOSED",
      "failures": 0,
      "successes": 0,
      "totalRequests": 45,
      "totalFailures": 0,
      "totalSuccesses": 45
    }
  ]
}
```

### Kubernetes Probes

```bash
# Liveness probe - is the server running?
GET /api/health/live
# Returns: { "status": "alive", "timestamp": "..." }

# Readiness probe - is the server ready for traffic?
GET /api/health/ready
# Returns: { "status": "ready", "timestamp": "..." }
# Or 503: { "status": "not ready", "reason": "database not connected" }
```

---

## Structured Logging

All logs are output in JSON format for easy parsing by log aggregators.

### Log Format

```json
{
  "timestamp": "2026-01-03T12:00:00.000Z",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "method": "POST",
  "path": "/api/webhook/abc123",
  "statusCode": 200,
  "duration_ms": 45,
  "ip": "52.89.214.238",
  "userAgent": "TradingView/1.0",
  "userId": 123,
  "hasBody": true,
  "bodySize": 256,
  "responseSize": 128
}
```

### Log Types

| Prefix | Description | Level |
|--------|-------------|-------|
| `[REQUEST]` | HTTP request/response | INFO |
| `[REQUEST] [SLOW]` | Requests > 1000ms | WARN |
| `[ERROR]` | Application errors | ERROR |
| `[WEBHOOK]` | Webhook processing | INFO |
| `[TRADE]` | Trade executions | INFO/ERROR |
| `[SECURITY]` | Security events | WARN |
| `[Notification]` | User notifications | INFO |
| `[CircuitBreaker]` | Circuit state changes | INFO/WARN |

### Log Aggregation Setup

#### Datadog

```yaml
# datadog.yaml
logs:
  - type: file
    path: /var/log/tradovate-webhook/*.log
    service: tradovate-webhook
    source: nodejs
    sourcecategory: sourcecode
```

#### ELK Stack (Filebeat)

```yaml
# filebeat.yml
filebeat.inputs:
  - type: log
    enabled: true
    paths:
      - /var/log/tradovate-webhook/*.log
    json.keys_under_root: true
    json.add_error_key: true

output.elasticsearch:
  hosts: ["elasticsearch:9200"]
  index: "tradovate-webhook-%{+yyyy.MM.dd}"
```

#### CloudWatch (AWS)

```javascript
// Use winston-cloudwatch
const winston = require('winston');
const WinstonCloudWatch = require('winston-cloudwatch');

winston.add(new WinstonCloudWatch({
  logGroupName: 'tradovate-webhook',
  logStreamName: 'production',
  awsRegion: 'us-east-1'
}));
```

---

## Circuit Breaker Monitoring

### States

| State | Description | Action |
|-------|-------------|--------|
| `CLOSED` | Normal operation | Requests pass through |
| `OPEN` | Service failing | Requests rejected immediately |
| `HALF_OPEN` | Testing recovery | Limited requests allowed |

### Configuration

| Breaker | Failure Threshold | Recovery Timeout | Success Threshold |
|---------|-------------------|------------------|-------------------|
| `tradovate-api` | 5 failures | 30 seconds | 3 successes |
| `tradovate-auth` | 3 failures | 60 seconds | 2 successes |

### Alerting on Circuit State

```bash
# Check if any circuit is open
curl -s http://localhost:3000/api/health | \
  jq '.circuitBreakers[] | select(.state == "OPEN")'
```

---

## Key Metrics to Monitor

### Application Metrics

| Metric | Description | Alert Threshold |
|--------|-------------|-----------------|
| Request latency P95 | 95th percentile response time | > 500ms |
| Error rate | 5xx responses / total | > 1% |
| Request rate | Requests per second | Baseline ± 50% |
| Active connections | Concurrent connections | > 80% of limit |

### Database Metrics

| Metric | Description | Alert Threshold |
|--------|-------------|-----------------|
| Connection pool usage | Active / Total connections | > 80% |
| Query latency | Average query time | > 100ms |
| Slow queries | Queries > 1 second | > 10/minute |
| Replication lag | Seconds behind master | > 30 seconds |

### Business Metrics

| Metric | Description | Alert Threshold |
|--------|-------------|-----------------|
| Trade success rate | Successful / Total trades | < 95% |
| Webhook processing time | Time from receive to execute | > 1 second |
| Signal delivery latency | Time from create to deliver | > 500ms |
| Active subscriptions | Users with active subscription | Baseline ± 20% |

---

## Grafana Dashboard

### Sample Dashboard JSON

```json
{
  "dashboard": {
    "title": "Tradovate Webhook Service",
    "panels": [
      {
        "title": "Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total[5m])",
            "legendFormat": "{{method}} {{path}}"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total{status=~\"5..\"}[5m])",
            "legendFormat": "5xx errors"
          }
        ]
      },
      {
        "title": "Response Time P95",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))",
            "legendFormat": "P95 latency"
          }
        ]
      },
      {
        "title": "Circuit Breaker Status",
        "type": "stat",
        "targets": [
          {
            "expr": "circuit_breaker_state",
            "legendFormat": "{{name}}"
          }
        ]
      }
    ]
  }
}
```

---

## Alerting Rules

### PagerDuty Integration

```yaml
# alertmanager.yml
receivers:
  - name: 'pagerduty-critical'
    pagerduty_configs:
      - service_key: 'your-pagerduty-key'
        severity: critical

  - name: 'slack-warnings'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/...'
        channel: '#alerts'

route:
  receiver: 'slack-warnings'
  routes:
    - match:
        severity: critical
      receiver: 'pagerduty-critical'
```

### Alert Examples

```yaml
groups:
  - name: tradovate-webhook-alerts
    rules:
      # Service availability
      - alert: ServiceDown
        expr: up{job="tradovate-webhook"} == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Service is down"
          description: "Tradovate Webhook service has been down for more than 1 minute"

      # High error rate
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{status=~"5.."}[5m])) /
          sum(rate(http_requests_total[5m])) > 0.01
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High error rate (> 1%)"

      # Slow responses
      - alert: SlowResponses
        expr: |
          histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 0.5
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "P95 latency > 500ms"

      # Circuit breaker open
      - alert: CircuitBreakerOpen
        expr: circuit_breaker_state{state="OPEN"} == 1
        for: 1m
        labels:
          severity: warning
        annotations:
          summary: "Circuit breaker {{ $labels.name }} is open"

      # Database connection issues
      - alert: DatabaseConnectionFailed
        expr: database_health_status == 0
        for: 30s
        labels:
          severity: critical
        annotations:
          summary: "Database connection failed"

      # Memory pressure
      - alert: HighMemoryUsage
        expr: process_resident_memory_bytes / 1024 / 1024 > 1024
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Memory usage > 1GB"

      # Trade failures
      - alert: HighTradeFailureRate
        expr: |
          sum(rate(trades_total{status="failed"}[5m])) /
          sum(rate(trades_total[5m])) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "Trade failure rate > 5%"
```

---

## Log Queries

### Common Queries (Elasticsearch/Kibana)

```
# Find all errors
level:ERROR

# Find slow requests
duration_ms:>1000

# Find failed trades
type:trade AND result:failed

# Find rate limited requests
statusCode:429

# Find requests by user
userId:123

# Find security events
type:security
```

### Common Queries (CloudWatch Logs Insights)

```sql
-- Error count by path
fields @timestamp, path, statusCode
| filter statusCode >= 500
| stats count() by path
| sort count desc

-- Slow requests
fields @timestamp, path, duration_ms
| filter duration_ms > 1000
| sort duration_ms desc
| limit 20

-- Trade execution summary
fields @timestamp, action, symbol, result
| filter type = "trade"
| stats count() by result
```

---

## SLA Targets

| Metric | Target | Measurement Period |
|--------|--------|-------------------|
| Availability | 99.9% | Monthly |
| Response time P95 | < 500ms | Daily |
| Trade execution success | > 99% | Daily |
| Signal delivery latency P95 | < 200ms | Daily |
| Error rate | < 0.1% | Daily |

---

*Last updated: January 3, 2026*
