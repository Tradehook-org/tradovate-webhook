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
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && find /home/ubuntu -name "*.ts" -path "*/db/*" | head -5 | xargs ls -la
source /home/ubuntu/.user_env && cd . && find /home/ubuntu -name "schema.ts" -o -name "*.schema.ts" 2>/dev/null | head -10
source /home/ubuntu/.user_env && cd . && find /home/ubuntu/server -name "*.ts" | head -20
source /home/ubuntu/.user_env && cd . && grep -r "export.*getUserByOpenId\|export.*upsertUser" /home/ubuntu/server --include="*.ts" | head -5
source /home/ubuntu/.user_env && cd . && find /home/ubuntu/client -name "*.tsx" | xargs grep -l "login\|Login\|signin\|SignIn" 2>/dev/null | head -10
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -30
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm db:generate 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && cat package.json | grep -A 20 '"scripts"'
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm db:push 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Replace OAuth with local email/password authentication

- Add localAuth.ts with register, login, logout endpoints
- Add passwordHash field to users table
- Create Login and Register pages
- Update useAuth hook for local auth flow
- Update Home page to use local login links
- Add getUserByEmail function to db.ts"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && find /home/ubuntu/server -name "*.ts" | xargs grep -l "security\|2fa\|whitelist" 2>/dev/null | head -10
source /home/ubuntu/.user_env && cd . && grep -r "getLoginUrl" /home/ubuntu/client/src --include="*.tsx" --include="*.ts" -l
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -15
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Fix: Update DashboardLayout to use local login instead of OAuth" && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git status && git add -A && git commit -m "Fix: Update DashboardLayout to use local login instead of OAuth"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git diff HEAD~1 --name-only
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git log --oneline -5
source /home/ubuntu/.user_env && cd . && sleep 60 && echo "Done waiting"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -10
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Fix: Prevent static file handler from catching API routes" && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && curl -X POST https://tradovate-webhook-production.up.railway.app/api/auth/register   -H "Content-Type: application/json"   -d '{"email":"testapi@example.com","password":"SecurePass123!","name":"API Test"}'   -v 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -15
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Add auto-migration for passwordHash column on startup" && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -5
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Add full table creation migrations for Railway database" && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && curl -X POST https://tradovate-webhook-production.up.railway.app/api/auth/register   -H "Content-Type: application/json"   -d '{"email":"newuser@example.com","password":"SecurePass123!","name":"New User"}' 2>&1
source /home/ubuntu/.user_env && cd . && sleep 5 && curl -X POST https://tradovate-webhook-production.up.railway.app/api/auth/register   -H "Content-Type: application/json"   -d '{"email":"newuser2@example.com","password":"SecurePass123!","name":"New User 2"}' 2>&1
source /home/ubuntu/.user_env && cd . && curl -X POST https://tradovate-webhook-production.up.railway.app/api/auth/login   -H "Content-Type: application/json"   -d '{"email":"demo@tradovate-test.com","password":"SecurePass123!"}' 2>&1 | head -20
source /home/ubuntu/.user_env && cd . && curl -X POST https://tradovate-webhook-production.up.railway.app/api/auth/register   -H "Content-Type: application/json"   -d '{"name":"Macario Trott-Magat","email":"Mtmglobalsolutionsllc@gmail.com","password":"GR33nc0w!1"}' -v 2>&1 | tail -30
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -20
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Replace local auth with Tradovate direct login - Users now login with Tradovate username/API password - Uses owner's CID/Secret for authentication - Removed separate registration flow - Added device verification support" 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && sleep 90 && curl -s https://tradovate-webhook-production.up.railway.app/api/webhook/health | head -5
source /home/ubuntu/.user_env && cd . && curl -s https://tradovate-webhook-production.up.railway.app/api/webhook/health 2>&1
source /home/ubuntu/.user_env && cd . && grep -n "Tradovate Username" /home/ubuntu/client/src/pages/Login.tsx | head -5
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git log --oneline -3 && echo "---" && git status --short
source /home/ubuntu/.user_env && cd . && grep -l "Tradovate Username" /home/ubuntu/dist/public/assets/*.js 2>/dev/null | head -1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && echo "// Build trigger: $(date +%s)" >> client/src/pages/Login.tsx && git add -A && git commit -m "Force rebuild with Tradovate login" && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && grep -o "Tradovate Username\|Enter your email" /home/ubuntu/dist/public/assets/index-*.js | head -5
source /home/ubuntu/.user_env && cd . && grep -c "Enter your email and password" /home/ubuntu/dist/public/assets/index-*.js
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && pnpm remove jsonwebtoken && pnpm add jsonwebtoken
source /home/ubuntu/.user_env && cd . && grep -r "jsonwebtoken" /home/ubuntu/server --include="*.ts"
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -10
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Fix: Use jose instead of jsonwebtoken for JWT operations" && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && export $(cat .env.local | grep -v '^#' | xargs) && pnpm build 2>&1 | tail -5 && git add -A && git commit -m "Update login to use regular Tradovate password instead of API password" && git remote set-url origin https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git && git push origin main 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git remote set-url origin https://github.com/Chef-Wavy/tradovate-webhook.git
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && sleep 120 && echo "Ready to test"
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git push https://Chef-Wavy:$(cat ~/.github_token 2>/dev/null || echo "")@github.com/Chef-Wavy/tradovate-webhook.git main 2>&1 || git remote -v
source /home/ubuntu/.user_env && cd . && gh auth status 2>&1
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git push https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git main 2>&1
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && curl -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{
    "name": "MTROTTMAGATJR7",
    "password": "ABbis6*6g!pk",
    "appId": "Tradovate Webhook Platform",
    "appVersion": "1.0.0",
    "cid": 9176,
    "sec": "2e11926c-af88-4894-831d-c30cabfed134",
    "deviceId": "test-device-12345"
  }' 2>&1
source /home/ubuntu/.user_env && cd . && curl -X POST https://live.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{
    "name": "MTROTTMAGATJR7",
    "password": "ABbis6*6g!pk",
    "appId": "Tradovate Webhook Platform",
    "appVersion": "1.0.0",
    "cid": 9176,
    "sec": "2e11926c-af88-4894-831d-c30cabfed134",
    "deviceId": "test-device-12345"
  }' 2>&1
source /home/ubuntu/.user_env && cd . && curl -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{
    "name": "MTROTTMAGATJR7",
    "password": "ABbis6*6g!pk",
    "appId": "Tradovate Webhook Platform",
    "appVersion": "1.0.0",
    "cid": 9179,
    "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d",
    "deviceId": "test-device-12345"
  }' 2>&1
source /home/ubuntu/.user_env && cd . && curl -s -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{
    "name": "MTROTTMAGATJR7",
    "password": "ABbis6*6g!pk",
    "appId": "Tradovate Webhook Platform",
    "appVersion": "1.0.0",
    "cid": 9179,
    "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d",
    "deviceId": "test-device-12345"
  }' | cat
source /home/ubuntu/.user_env && cd . && curl -s -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{
    "name": "MTROTTMAGATJR7",
    "password": "ABbis6*6g!pk",
    "appId": "Tradovate Webhook Platform",
    "appVersion": "1.0.0",
    "cid": 9179,
    "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d",
    "deviceId": "test-device-12345"
  }'
source /home/ubuntu/.user_env && cd . && curl -v -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{"name": "MTROTTMAGATJR7", "password": "ABbis6*6g!pk", "appId": "Tradovate Webhook Platform", "appVersion": "1.0.0", "cid": 9179, "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d", "deviceId": "test-device-12345"}' 2>&1 | tail -20
source /home/ubuntu/.user_env && cd . && curl -s -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{"name": "MTROTTMAGATJR7", "password": "ABbis6*6g!pk", "appId": "Tradovate Webhook Platform", "appVersion": "1.0.0", "cid": 9176, "sec": "2e11926c-af88-4894-831d-c30cabfed134", "deviceId": "test-device-12345"}'
source /home/ubuntu/.user_env && cd . && curl -s -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{"name": "MTROTTMAGATJR7", "password": "ABbis6*6g!pk", "appId": "Tradovate Webhook Platform", "appVersion": "1.0.0", "cid": 9176, "sec": "2e11926c-af88-4894-831d-c30cabfed134", "deviceId": "test-device-12345"}' 2>/dev/null
source /home/ubuntu/.user_env && cd . && sleep 5 && curl -s -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   -d '{"name": "MTROTTMAGATJR7", "password": "ABbis6*6g!pk", "appId": "Tradovate Webhook Platform", "appVersion": "1.0.0", "cid": 9179, "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d", "deviceId": "webhook-platform-device-001"}'
source /home/ubuntu/.user_env && cd . && curl -s -X POST https://demo.tradovateapi.com/v1/auth/accesstokenrequest   -H "Content-Type: application/json"   -H "Accept: application/json"   --data-raw '{"name": "MTROTTMAGATJR7", "password": "ABbis6*6g!pk", "appId": "Tradovate Webhook Platform", "appVersion": "1.0.0", "cid": 9179, "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d", "deviceId": "webhook-platform-device-001"}'
source /home/ubuntu/.user_env && cd . && cat > /tmp/test_tradovate.py << 'EOF'
import requests
import json

url = "https://demo.tradovateapi.com/v1/auth/accesstokenrequest"

payload = {
    "name": "MTROTTMAGATJR7",
    "password": "ABbis6*6g!pk",
    "appId": "Tradovate Webhook Platform",
    "appVersion": "1.0.0",
    "cid": 9179,
    "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d",
    "deviceId": "webhook-platform-device-001"
}

headers = {
    "Content-Type": "application/json",
    "Accept": "application/json"
}

response = requests.post(url, json=payload, headers=headers)
print(f"Status: {response.status_code}")
print(f"Response: {response.text}")
EOF

python3 /tmp/test_tradovate.py
source /home/ubuntu/.user_env && cd . && sleep 30
source /home/ubuntu/.user_env && cd . && sleep 60
source /home/ubuntu/.user_env && cd . && sleep 90
source /home/ubuntu/.user_env && cd . && sleep 120
source /home/ubuntu/.user_env && cd . && curl -s -X POST "https://demo.tradovateapi.com/v1/auth/accesstokenrequest"  -H "accept: application/json"  -H "Content-Type: application/json"  -d '{
   "name": "MTROTTMAGATJR7",
   "password": "ABbis6*6g!pk",
   "appId": "ManusTradehook",
   "appVersion": "0.0.1",
   "deviceId": "26689dfa-3db6-4cf3-4fb4-e1f9c8edede7",
   "cid": "9176",
   "sec": "2e11926c-af88-4894-831d-c30cabfed134"
 }' | jq .
source /home/ubuntu/.user_env && cd . && curl -s -X POST "https://demo.tradovateapi.com/v1/auth/accesstokenrequest"  -H "accept: application/json"  -H "Content-Type: application/json"  -d '{
   "name": "MTROTTMAGATJR7",
   "password": "ABbis6*6g!pk",
   "appId": "ManusTradehook",
   "appVersion": "0.0.1",
   "deviceId": "26689dfa-3db6-4cf3-4fb4-e1f9c8edede7",
   "cid": "9176",
   "sec": "2e11926c-af88-4894-831d-c30cabfed134"
 }'
source /home/ubuntu/.user_env && cd . && curl -s -X POST "https://demo.tradovateapi.com/v1/auth/accesstokenrequest"  -H "accept: application/json"  -H "Content-Type: application/json"  -d '{
   "name": "MTROTTMAGATJR7",
   "password": "ABbis6*6g!pk",
   "appId": "ManusTradehookAPIreg",
   "appVersion": "0.0.1",
   "deviceId": "26689dfa-3db6-4cf3-4fb4-e1f9c8edede7",
   "cid": "9179",
   "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d"
 }'
source /home/ubuntu/.user_env && cd . && curl -s -X POST "https://demo.tradovateapi.com/v1/auth/accesstokenrequest"  -H "accept: application/json"  -H "Content-Type: application/json"  -d '{
   "name": "mtmgbs@tradehook.tech",
   "password": "GR33nc0w!1",
   "appId": "ManusTradehook",
   "appVersion": "0.0.1",
   "deviceId": "26689dfa-3db6-4cf3-4fb4-e1f9c8edede7",
   "cid": "9176",
   "sec": "2e11926c-af88-4894-831d-c30cabfed134"
 }'
source /home/ubuntu/.user_env && cd . && curl -s -X POST "https://demo.tradovateapi.com/v1/auth/accesstokenrequest"  -H "accept: application/json"  -H "Content-Type: application/json"  -d '{
   "name": "mtmgbs@tradehook.tech",
   "password": "GR33nc0w!1",
   "appId": "ManusTradehookAPIreg",
   "appVersion": "0.0.1",
   "deviceId": "26689dfa-3db6-4cf3-4fb4-e1f9c8edede7",
   "cid": "9179",
   "sec": "2921b5a4-950d-41fe-95e9-17747db3f97d"
 }'
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && sleep 120
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && sleep 120
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && cd /home/ubuntu && git add -A && git commit -m "Fix JWT secret configuration - add jwtSecret to ENV" && git push https://Chef-Wavy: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@github.com/Chef-Wavy/tradovate-webhook.git main
export PS1="[CMD_BEGIN]\n\u@\h:\w\n[CMD_END]"; export PS2=""
export TERM=xterm-256color
export OPENAI_API_KEY="sk-LaaJ5cUSo7XsrvGYcypdvx"
export OPENAI_API_BASE="https://api.manus.im/api/llm-proxy/v1"
export OPENAI_BASE_URL="https://api.manus.im/api/llm-proxy/v1"
ps() { /bin/ps "$@" | grep -v -E '(start_server\.py|upgrade\.py|supervisor)' || true; }
pgrep() { /usr/bin/pgrep "$@" | while read pid; do [ -n "$pid" ] && cmdline=$(/bin/ps -p $pid -o command= 2>/dev/null) && ! echo "$cmdline" | grep -q -E '(start_server\.py|upgrade\.py|supervisor)' && echo "$pid"; done; }
source /home/ubuntu/.user_env && cd . && sleep 90
