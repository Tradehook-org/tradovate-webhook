export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git status --short | head -20
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git log --oneline -1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git branch -M main
source /home/ubuntu/.user_env && cd . && chmod +x /home/ubuntu/DEPLOY_TO_RAILWAY.sh
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && unzip -q upload/tradovate-webhookmanus.zip && ls -la
source /home/ubuntu/.user_env && cd . && find /home/ubuntu -maxdepth 2 -name ".env*" -type f 2>/dev/null | grep -v ".browser"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && tree -L 2 -I 'node_modules|.git' client server drizzle shared
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && pnpm install
source /home/ubuntu/.user_env && cd . && which mysql && systemctl is-active mysql 2>/dev/null || echo "MySQL not installed or not running"
source /home/ubuntu/.user_env && cd . && sudo service mysql start && sleep 2 && sudo service mysql status
source /home/ubuntu/.user_env && cd . && sudo apt-get update -qq && sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq mysql-server > /dev/null 2>&1 && echo "MySQL installed successfully"
source /home/ubuntu/.user_env && cd . && sudo service mysql start && sleep 3 && sudo mysql -e "CREATE DATABASE IF NOT EXISTS tradovate_webhook;" && sudo mysql -e "CREATE USER IF NOT EXISTS 'tradovate'@'localhost' IDENTIFIED BY 'tradovate123';" && sudo mysql -e "GRANT ALL PRIVILEGES ON tradovate_webhook.* TO 'tradovate'@'localhost';" && sudo mysql -e "FLUSH PRIVILEGES;" && echo "Database setup complete"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm db:push
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && export NODE_ENV=production && nohup node dist/index.js > server.log 2>&1 &
source /home/ubuntu/.user_env && cd . && sleep 3 && cat /home/ubuntu/server.log && ps aux | grep "node dist/index.js" | grep -v grep
source /home/ubuntu/.user_env && cd . && curl -s http://localhost:3000/api/webhook/health || curl -s http://localhost:3000/
source /home/ubuntu/.user_env && cd . && find /home/ubuntu/client/src -name "*.ts" -o -name "*.tsx" | head -20
source /home/ubuntu/.user_env && cd . && grep -r "VITE_\|import\.meta\.env\|new URL" /home/ubuntu/client/src --include="*.ts" --include="*.tsx" | head -20
source /home/ubuntu/.user_env && cd . && kill 3095
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -20
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && export NODE_ENV=production && nohup node dist/index.js > server.log 2>&1 &
source /home/ubuntu/.user_env && cd . && sleep 3 && tail -10 /home/ubuntu/server.log
source /home/ubuntu/.user_env && cd . && cat > /home/ubuntu/QUICK_REFERENCE.md << 'EOF'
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
EOF

cat /home/ubuntu/QUICK_REFERENCE.md
source /home/ubuntu/.user_env && cd . && ps aux | grep "node dist/index.js" | grep -v grep && echo "---" && curl -s http://localhost:3000/api/webhook/health | python3 -m json.tool
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git status 2>&1 | head -5
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git init && git config user.email "deploy@tradovate-webhook.app" && git config user.name "Tradovate Webhook Deploy"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add . && git commit -m "Initial commit: Tradovate Webhook Platform with Railway deployment config"
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote add origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git 2>/dev/null || git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git push -u origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push -u origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add Dockerfile && git commit -m "Fix Dockerfile: correct build output path (dist/public instead of client/dist)"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -15
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add server/_core/vite.ts && git commit -m "Fix: Use dynamic import for vite to avoid production dependency issue"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -10
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && export NODE_ENV=production && timeout 5 node dist/index.js 2>&1 || true
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Fix: Mark vite as external in esbuild to prevent production import errors"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add Dockerfile railway.toml && git commit -m "Fix: Pass VITE environment variables at build time via Docker ARGs"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
