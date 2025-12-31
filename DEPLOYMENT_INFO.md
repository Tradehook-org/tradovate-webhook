# Tradovate Webhook Platform - Deployment Information

## Deployment Status: ✅ Successfully Deployed

Your Tradovate Webhook Platform has been successfully deployed and is now running!

---

## Access Information

**Application URL:** https://3000-icbxpoi3kb0s9bg50bypp-c1ad53ca.us2.manus.computer

**Health Check Endpoint:** https://3000-icbxpoi3kb0s9bg50bypp-c1ad53ca.us2.manus.computer/api/webhook/health

---

## What Has Been Set Up

### 1. **Database Configuration**
- MySQL 8.0 installed and running
- Database: `tradovate_webhook`
- User: `tradovate` (password: `tradovate123`)
- All database migrations applied successfully
- 10 tables created:
  - `users` - User accounts and profiles
  - `tradovate_accounts` - Connected Tradovate accounts
  - `webhooks` - Webhook configurations
  - `trade_executions` - Trade history and execution logs
  - `security_settings` - 2FA and security preferences
  - `encryption_keys` - Post-quantum cryptographic keys
  - `trusted_devices` - Device fingerprinting data
  - `ip_whitelist` - IP address restrictions
  - `audit_logs` - Security event logging
  - `verification_codes` - 2FA verification codes

### 2. **Application Build**
- Dependencies installed via pnpm
- Frontend built with Vite + React + TypeScript
- Backend built with Express + tRPC
- Production build completed successfully

### 3. **Environment Configuration**
Environment variables configured in `/home/ubuntu/.env.local`:
- Database connection string
- JWT secret for session management
- OAuth configuration for Manus authentication
- Node environment set to production

### 4. **Server Status**
- Server running on port 3000
- Process ID: 3256
- Logs available at: `/home/ubuntu/server.log`
- Public URL exposed via Manus proxy

---

## Application Features

### Security Features
✅ **Post-Quantum Cryptography** - CRYSTALS-Kyber encryption and Dilithium signatures  
✅ **Two-Factor Authentication** - TOTP-based 2FA with device fingerprinting  
✅ **Encrypted API Keys** - Tradovate credentials encrypted at rest  
✅ **IP Whitelisting** - Restrict webhook access to specific IPs  
✅ **Audit Logging** - Comprehensive security event tracking  

### Trading Features
✅ **TradingView Integration** - Parse and route TradingView strategy alerts  
✅ **Tradovate Support** - Both Demo and Live environment support  
✅ **Unique Webhooks** - Generate unique webhook URLs per strategy  
✅ **Order Types** - Market, Limit, Stop, and Stop-Limit orders  
✅ **Symbol Mapping** - Automatic TradingView to Tradovate symbol conversion  

### Dashboard Features
✅ **Account Management** - Connect and manage multiple Tradovate accounts  
✅ **Webhook Management** - Create, configure, and monitor webhooks  
✅ **Trade History** - View all executed trades and their status  
✅ **Security Settings** - Configure 2FA, IP whitelist, and notifications  

---

## TradingView Alert Setup

### JSON Template for TradingView Alerts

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

### Steps to Configure
1. Sign in to the application
2. Connect your Tradovate account (Demo or Live)
3. Create a webhook and copy the webhook URL
4. In TradingView, create an alert on your strategy
5. Set the webhook URL in the alert settings
6. Paste the JSON template in the message field

---

## Webhook API Endpoint

**POST** `/api/webhook/:token`

Receives TradingView alerts and routes them to Tradovate.

**Example Request:**
```json
{
  "ticker": "ES1!",
  "action": "buy",
  "sentiment": "long",
  "quantity": "1",
  "price": "4500.25",
  "time": "2024-01-15T10:30:00Z"
}
```

**Example Response:**
```json
{
  "success": true,
  "orderId": 12345,
  "details": {
    "ticker": "ES1!",
    "action": "buy",
    "quantity": 1,
    "orderType": "market",
    "tradovateSymbol": "ESH5",
    "timestamp": "2024-01-15T10:30:01Z"
  }
}
```

---

## Server Management Commands

### Check Server Status
```bash
ps aux | grep "node dist/index.js"
```

### View Server Logs
```bash
tail -f /home/ubuntu/server.log
```

### Restart Server
```bash
# Stop the server
kill <process_id>

# Start the server
cd /home/ubuntu
export $(cat .env.local | grep -v '^#' | xargs)
export NODE_ENV=production
nohup node dist/index.js > server.log 2>&1 &
```

### Rebuild Application
```bash
cd /home/ubuntu
export $(cat .env.local | grep -v '^#' | xargs)
pnpm build
```

---

## Database Management

### Connect to MySQL
```bash
mysql -u tradovate -p tradovate_webhook
# Password: tradovate123
```

### View Tables
```sql
SHOW TABLES;
```

### Check Database Status
```bash
sudo service mysql status
```

---

## Important Notes

### ⚠️ Security Considerations

1. **Change Default Credentials**: The current database password (`tradovate123`) and JWT secret are for development only. Change them in production.

2. **OAuth Configuration**: The application requires proper Manus OAuth configuration. You'll need to:
   - Register your app at https://manus.im
   - Update `VITE_APP_ID` and `OWNER_OPEN_ID` in `.env.local`

3. **HTTPS Required**: For production use, ensure the application is served over HTTPS.

4. **IP Whitelisting**: Configure IP whitelist in the security settings to restrict webhook access.

### 📝 Next Steps

1. **Sign In**: Click "Sign In" on the homepage to authenticate with Manus OAuth
2. **Connect Tradovate**: Link your Tradovate Demo or Live account
3. **Create Webhook**: Generate a unique webhook URL for your strategy
4. **Test with Demo**: Use Tradovate Demo environment to test your setup
5. **Go Live**: Once tested, switch to Live environment for real trading

---

## Support & Documentation

- **Application URL**: https://3000-icbxpoi3kb0s9bg50bypp-c1ad53ca.us2.manus.computer
- **README**: `/home/ubuntu/README.md`
- **Project Structure**: `/home/ubuntu/`

For issues and questions, refer to the comprehensive README.md file in the project root.

---

## Project Structure

```
/home/ubuntu/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── pages/         # Page components
│   │   └── lib/           # Utilities and tRPC client
├── server/                 # Express backend
│   ├── _core/             # Core framework
│   ├── crypto/            # Post-quantum cryptography
│   ├── tradovate/         # Tradovate API client
│   └── webhook/           # Webhook handler
├── drizzle/               # Database schema and migrations
├── shared/                # Shared types and constants
├── dist/                  # Production build
├── .env.local             # Environment configuration
└── server.log             # Application logs
```

---

**Deployment Date:** December 31, 2025  
**Status:** ✅ Running and Ready for Use
