# Tradovate Webhook - Quick Reference

## 🚀 Application Access
**URL:** https://3000-icbxpoi3kb0s9bg50bypp-c1ad53ca.us2.manus.computer

## 📊 Server Management

### Check if server is running
```bash
ps aux | grep "node dist/index.js" | grep -v grep
```

### View live logs
```bash
tail -f /home/ubuntu/server.log
```

### Restart server
```bash
# Find process ID
ps aux | grep "node dist/index.js" | grep -v grep

# Kill the process (replace PID with actual process ID)
kill <PID>

# Start server again
cd /home/ubuntu
export $(cat .env.local | grep -v '^#' | xargs)
export NODE_ENV=production
nohup node dist/index.js > server.log 2>&1 &
```

## 🗄️ Database Access

### Connect to database
```bash
mysql -u tradovate -p tradovate_webhook
# Password: tradovate123
```

### Useful SQL queries
```sql
-- View all tables
SHOW TABLES;

-- Check users
SELECT * FROM users;

-- Check webhooks
SELECT * FROM webhooks;

-- Check trade executions
SELECT * FROM trade_executions ORDER BY created_at DESC LIMIT 10;
```

## 🔧 Development Commands

### Install dependencies
```bash
cd /home/ubuntu
pnpm install
```

### Run in development mode
```bash
cd /home/ubuntu
export $(cat .env.local | grep -v '^#' | xargs)
pnpm dev
```

### Build for production
```bash
cd /home/ubuntu
export $(cat .env.local | grep -v '^#' | xargs)
pnpm build
```

### Run database migrations
```bash
cd /home/ubuntu
export $(cat .env.local | grep -v '^#' | xargs)
pnpm db:push
```

## 🔐 Environment Configuration

Edit environment variables:
```bash
nano /home/ubuntu/.env.local
```

Key variables:
- `DATABASE_URL` - MySQL connection string
- `JWT_SECRET` - Session encryption key
- `VITE_APP_ID` - Manus OAuth app ID
- `VITE_OAUTH_PORTAL_URL` - OAuth portal URL

## 📝 TradingView Alert JSON

```json
{
  "ticker": "{{ticker}}",
  "action": "{{strategy.order.action}}",
  "sentiment": "{{strategy.market_position}}",
  "quantity": "{{strategy.order.contracts}}",
  "price": "{{close}}",
  "time": "{{timenow}}"
}
```

## 🔍 Health Check

```bash
curl http://localhost:3000/api/webhook/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-12-31T20:12:37.984Z",
  "service": "tradovate-webhook"
}
```

## 📂 Important Files

- `/home/ubuntu/.env.local` - Environment configuration
- `/home/ubuntu/server.log` - Application logs
- `/home/ubuntu/README.md` - Full documentation
- `/home/ubuntu/DEPLOYMENT_INFO.md` - Deployment details
- `/home/ubuntu/dist/` - Production build
