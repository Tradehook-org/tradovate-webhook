# Operations Guide

This document provides comprehensive operational procedures for the Tradovate Webhook Service in production.

## Table of Contents

1. [Deployment](#deployment)
2. [Environment Configuration](#environment-configuration)
3. [Database Operations](#database-operations)
4. [Backup & Recovery](#backup--recovery)
5. [Monitoring & Alerting](#monitoring--alerting)
6. [Incident Response](#incident-response)
7. [Maintenance Procedures](#maintenance-procedures)
8. [Troubleshooting](#troubleshooting)

---

## Deployment

### Pre-Deployment Checklist

```bash
# 1. Verify environment variables are set
echo $JWT_SECRET | wc -c  # Should be > 32
echo $DATABASE_URL        # Should be set
echo $STRIPE_SECRET_KEY   # Should be set

# 2. Run database migrations
pnpm db:push

# 3. Run tests
pnpm test

# 4. Build production bundle
pnpm build

# 5. Start server
NODE_ENV=production pnpm start
```

### Docker Deployment

```dockerfile
FROM node:20-alpine

WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["pnpm", "start"]
```

### Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: tradovate-webhook
spec:
  replicas: 2
  selector:
    matchLabels:
      app: tradovate-webhook
  template:
    spec:
      containers:
      - name: app
        image: tradovate-webhook:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: tradovate-secrets
              key: database-url
        livenessProbe:
          httpGet:
            path: /api/health/live
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/health/ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
```

---

## Environment Configuration

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | MySQL connection string | `mysql://user:pass@host:3306/db?clientFoundRows=true` |
| `JWT_SECRET` | Secret for JWT signing (min 32 chars) | `your-super-secret-key-at-least-32-chars` |
| `STRIPE_SECRET_KEY` | Stripe API secret key | `sk_live_...` |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | `whsec_...` |
| `STRIPE_PRICE_ID` | Subscription price ID | `price_...` |
| `APP_URL` | Production URL | `https://tradehook.org` |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `OPENAI_API_KEY` | For AI journal features | - |

### Generating Secrets

```bash
# Generate JWT_SECRET
openssl rand -base64 48

# Generate a strong password
openssl rand -base64 32
```

---

## Database Operations

### Connection String Format

```
mysql://username:password@hostname:3306/database?clientFoundRows=true
```

**Important:** The `clientFoundRows=true` parameter is required for proper UPDATE behavior.

### Running Migrations

```bash
# Apply pending migrations
pnpm db:push

# Generate new migration after schema changes
pnpm db:generate

# View migration status
pnpm db:studio
```

### Manual Database Access

```bash
# Connect to MySQL
mysql -h hostname -u username -p database

# Check table status
SHOW TABLE STATUS;

# Check InnoDB engine
SELECT TABLE_NAME, ENGINE FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = 'your_database';
```

---

## Backup & Recovery

### Automated Backup Script

Create `/opt/scripts/backup-database.sh`:

```bash
#!/bin/bash
set -e

# Configuration
DB_HOST="your-db-host"
DB_USER="backup_user"
DB_NAME="tradovate_webhook"
BACKUP_DIR="/backups/mysql"
RETENTION_DAYS=30
S3_BUCKET="your-backup-bucket"

# Create timestamp
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

# Create backup directory
mkdir -p ${BACKUP_DIR}

# Perform backup with compression
mysqldump -h ${DB_HOST} -u ${DB_USER} \
  --single-transaction \
  --routines \
  --triggers \
  --events \
  ${DB_NAME} | gzip > ${BACKUP_FILE}

# Upload to S3
aws s3 cp ${BACKUP_FILE} s3://${S3_BUCKET}/mysql/

# Clean up old local backups
find ${BACKUP_DIR} -name "*.sql.gz" -mtime +${RETENTION_DAYS} -delete

# Log success
echo "[$(date)] Backup completed: ${BACKUP_FILE}"
```

### Backup Schedule (Cron)

```bash
# Add to crontab
# Daily backup at 2 AM
0 2 * * * /opt/scripts/backup-database.sh >> /var/log/backup.log 2>&1

# Hourly backup during trading hours (6 AM - 6 PM EST)
0 6-18 * * 1-5 /opt/scripts/backup-database.sh >> /var/log/backup.log 2>&1
```

### Recovery Procedure

```bash
# 1. Stop the application
systemctl stop tradovate-webhook

# 2. Download backup from S3
aws s3 cp s3://your-bucket/mysql/tradovate_webhook_20260103_020000.sql.gz /tmp/

# 3. Restore database
gunzip < /tmp/tradovate_webhook_20260103_020000.sql.gz | mysql -h hostname -u username -p database

# 4. Verify data integrity
mysql -h hostname -u username -p database -e "SELECT COUNT(*) FROM users;"

# 5. Restart application
systemctl start tradovate-webhook

# 6. Verify health
curl http://localhost:3000/api/health
```

### Point-in-Time Recovery

For MySQL with binary logging enabled:

```bash
# Restore to specific point in time
mysqlbinlog --stop-datetime="2026-01-03 14:30:00" /var/log/mysql/mysql-bin.* | mysql -u root -p
```

---

## Monitoring & Alerting

### Health Check Endpoints

| Endpoint | Purpose | Expected Response |
|----------|---------|-------------------|
| `GET /api/health` | Full health check | 200 with JSON status |
| `GET /api/health/live` | Liveness probe | 200 if server running |
| `GET /api/health/ready` | Readiness probe | 200 if DB connected |

### Health Check Response Example

```json
{
  "status": "healthy",
  "timestamp": "2026-01-03T12:00:00.000Z",
  "version": "1.0.0",
  "uptime": 86400,
  "checks": {
    "database": { "status": "healthy", "latency_ms": 5 },
    "memory": { "status": "healthy", "details": { "heapUsedMB": 128, "heapPercentage": 45 } },
    "eventLoop": { "status": "healthy", "latency_ms": 1 }
  },
  "circuitBreakers": [
    { "name": "tradovate-api", "state": "CLOSED", "failures": 0 },
    { "name": "tradovate-auth", "state": "CLOSED", "failures": 0 }
  ]
}
```

### Prometheus Metrics (Optional)

Add to your monitoring stack:

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'tradovate-webhook'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/api/health'
```

### Alert Rules

```yaml
# alertmanager rules
groups:
  - name: tradovate-webhook
    rules:
      - alert: ServiceDown
        expr: up{job="tradovate-webhook"} == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Tradovate Webhook service is down"

      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High error rate detected"

      - alert: CircuitBreakerOpen
        expr: circuit_breaker_state{state="OPEN"} == 1
        for: 1m
        labels:
          severity: warning
        annotations:
          summary: "Circuit breaker {{ $labels.name }} is open"
```

---

## Incident Response

### Severity Levels

| Level | Description | Response Time | Examples |
|-------|-------------|---------------|----------|
| P1 | Service down | 15 minutes | Complete outage, data loss |
| P2 | Major degradation | 1 hour | Trades failing, auth broken |
| P3 | Minor issues | 4 hours | Slow performance, UI bugs |
| P4 | Low priority | 24 hours | Documentation, minor fixes |

### P1 Incident Runbook

1. **Acknowledge** - Confirm incident in alerting system
2. **Assess** - Check health endpoints and logs
3. **Communicate** - Notify stakeholders
4. **Mitigate** - Apply immediate fix or rollback
5. **Resolve** - Permanent fix
6. **Post-mortem** - Document and prevent recurrence

### Common Issues & Quick Fixes

#### Database Connection Failed

```bash
# Check MySQL status
systemctl status mysql

# Check connection pool
curl http://localhost:3000/api/health | jq '.checks.database'

# Restart if needed
systemctl restart mysql
```

#### Circuit Breaker Open

```bash
# Check circuit breaker status
curl http://localhost:3000/api/health | jq '.circuitBreakers'

# Wait for automatic recovery (30-60 seconds)
# Or manually reset via admin endpoint (if implemented)
```

#### High Memory Usage

```bash
# Check memory
curl http://localhost:3000/api/health | jq '.checks.memory'

# Restart application if > 90%
systemctl restart tradovate-webhook
```

---

## Maintenance Procedures

### Rolling Restart

```bash
# For Kubernetes
kubectl rollout restart deployment/tradovate-webhook

# For systemd
systemctl restart tradovate-webhook
```

### Database Maintenance

```bash
# Optimize tables (run during low traffic)
mysqlcheck -o -h hostname -u username -p database

# Analyze tables
mysqlcheck -a -h hostname -u username -p database
```

### Log Rotation

```bash
# /etc/logrotate.d/tradovate-webhook
/var/log/tradovate-webhook/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    create 0640 ubuntu ubuntu
}
```

### SSL Certificate Renewal

```bash
# Using certbot
certbot renew --nginx

# Verify
openssl s_client -connect tradehook.org:443 -servername tradehook.org
```

---

## Troubleshooting

### Log Analysis

```bash
# View recent errors
grep -i error /var/log/tradovate-webhook/app.log | tail -50

# View slow requests
grep "SLOW" /var/log/tradovate-webhook/app.log

# View trade executions
grep "TRADE" /var/log/tradovate-webhook/app.log | tail -20
```

### Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| `Circuit breaker is open` | Tradovate API failing | Wait for recovery or check Tradovate status |
| `Token refresh requires 2FA` | User enabled 2FA | User must reconnect account |
| `Database connection unavailable` | MySQL down | Check MySQL status and restart |
| `Rate limited` | Too many requests | Reduce request frequency |
| `Payment Required` | Subscription expired | User must renew subscription |

### Debug Mode

```bash
# Enable debug logging
DEBUG=* NODE_ENV=development pnpm start

# Enable specific debug
DEBUG=tradovate:* pnpm start
```

### Performance Profiling

```bash
# Generate heap snapshot
kill -USR2 $(pgrep -f "node.*tradovate")

# CPU profiling
node --prof server/index.js
node --prof-process isolate-*.log > profile.txt
```

---

## Contact & Escalation

| Role | Contact | Escalation Time |
|------|---------|-----------------|
| On-call Engineer | PagerDuty | Immediate |
| Engineering Lead | Slack #eng-leads | 15 minutes |
| VP Engineering | Phone | 30 minutes |

---

*Last updated: January 3, 2026*
