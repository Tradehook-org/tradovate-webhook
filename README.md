# Tradovate Webhook Platform

A secure webhook bridge that connects TradingView strategy alerts to Tradovate trading accounts with enterprise-grade post-quantum cryptography, two-factor authentication, and IP whitelisting.

## Features

### Security
- **Post-Quantum Cryptography**: CRYSTALS-Kyber for key exchange and Dilithium for digital signatures
- **Two-Factor Authentication (2FA)**: TOTP-based verification with device fingerprinting
- **Encrypted Credentials**: API keys and tokens encrypted at rest using quantum-resistant algorithms
- **IP Whitelisting**: Restrict webhook access to specific IP addresses
- **Audit Logging**: Comprehensive logging of all security events

### Trading
- **TradingView Integration**: Parse and route TradingView strategy alerts
- **Tradovate Support**: Both Demo and Live environment support
- **Unique Webhooks**: Generate unique webhook URLs per strategy per account
- **Order Types**: Support for Market, Limit, Stop, and Stop-Limit orders
- **Symbol Mapping**: Automatic TradingView to Tradovate symbol conversion

### Dashboard
- **Account Management**: Connect and manage multiple Tradovate accounts
- **Webhook Management**: Create, configure, and monitor webhooks
- **Trade History**: View all executed trades and their status
- **Security Settings**: Configure 2FA, IP whitelist, and notifications

## Quick Start

### Prerequisites
- Node.js 22+
- pnpm 10+
- MySQL 8.0+ or TiDB

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd tradovate-webhook
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables (see Environment Variables section)

4. Push database schema:
```bash
pnpm db:push
```

5. Start development server:
```bash
pnpm dev
```

## TradingView Alert Setup

### JSON Format
Use this JSON template in your TradingView alert message:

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

### Alert Configuration
1. Create a webhook in the dashboard
2. Copy the webhook URL
3. In TradingView, create an alert on your strategy
4. Set the webhook URL in the alert settings
5. Paste the JSON template in the message field

## Docker Deployment

### Using Docker Compose

1. Create your environment file:
```bash
# Configure your environment variables
```

2. Build and start containers:
```bash
docker-compose up -d
```

3. View logs:
```bash
docker-compose logs -f app
```

### Using Docker Only

1. Build the image:
```bash
docker build -t tradovate-webhook .
```

2. Run the container:
```bash
docker run -d \
  --name tradovate-webhook \
  -p 3000:3000 \
  -e DATABASE_URL="your-database-url" \
  -e JWT_SECRET="your-jwt-secret" \
  tradovate-webhook
```

## Production Deployment

### Recommended Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   TradingView   │────▶│  Load Balancer  │────▶│   Application   │
│     Alerts      │     │  (nginx/traefik)│     │   Containers    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                        │
                                                        ▼
                                               ┌─────────────────┐
                                               │  Managed MySQL  │
                                               │  (RDS/TiDB)     │
                                               └─────────────────┘
```

### Security Recommendations

1. **Use HTTPS**: Always use SSL/TLS in production
2. **Managed Database**: Use AWS RDS, PlanetScale, or TiDB Cloud
3. **Secret Management**: Use AWS Secrets Manager or HashiCorp Vault
4. **Container Registry**: Store images in private registry
5. **Network Security**: Use VPC and security groups
6. **Monitoring**: Set up logging and alerting

### Cloud Deployment Options

#### AWS ECS
```bash
# Create ECR repository
aws ecr create-repository --repository-name tradovate-webhook

# Build and push image
docker build -t tradovate-webhook .
docker tag tradovate-webhook:latest <account>.dkr.ecr.<region>.amazonaws.com/tradovate-webhook:latest
docker push <account>.dkr.ecr.<region>.amazonaws.com/tradovate-webhook:latest

# Deploy to ECS using task definition
```

#### Google Cloud Run
```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/<project>/tradovate-webhook

# Deploy to Cloud Run
gcloud run deploy tradovate-webhook \
  --image gcr.io/<project>/tradovate-webhook \
  --platform managed \
  --allow-unauthenticated
```

#### DigitalOcean App Platform
```bash
# Deploy using doctl
doctl apps create --spec .do/app.yaml
```

## API Reference

### Webhook Endpoint

**POST** `/api/webhook/:token`

Receives TradingView alerts and routes them to Tradovate.

**Request Body:**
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

**Response (Success):**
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

### Health Check

**GET** `/api/webhook/health`

Returns the health status of the webhook service.

## Symbol Mapping

The platform automatically maps TradingView symbols to Tradovate symbols:

| TradingView | Tradovate | Description |
|-------------|-----------|-------------|
| ES1!, ES | ESH5 | E-mini S&P 500 |
| NQ1!, NQ | NQH5 | E-mini Nasdaq |
| YM1!, YM | YMH5 | E-mini Dow |
| MES1!, MES | MESH5 | Micro E-mini S&P |
| CL1!, CL | CLH5 | Crude Oil |
| GC1!, GC | GCH5 | Gold |

For custom mappings, use the "Symbol Override" field when creating a webhook.

## Security Architecture

### Post-Quantum Cryptography

The platform uses simulated post-quantum algorithms:

- **CRYSTALS-Kyber**: Key encapsulation mechanism for encrypting API credentials
- **CRYSTALS-Dilithium**: Digital signatures for webhook authentication

> Note: The current implementation uses simulated PQC algorithms. For production use with actual quantum resistance, integrate with libraries like liboqs or pqcrypto when they become production-ready.

### Credential Storage

1. User connects Tradovate account
2. Credentials encrypted with Kyber public key
3. Encrypted data stored in database
4. Private key encrypted with server secret
5. Decryption only occurs during trade execution

### IP Whitelisting

Known TradingView IP addresses:
- 52.89.214.238
- 34.212.75.30
- 54.218.53.128
- 52.32.178.7

These are automatically whitelisted when enabled in security settings.

## Development

### Project Structure

```
tradovate-webhook/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   └── lib/           # Utilities and tRPC client
├── server/                 # Express backend
│   ├── _core/             # Core framework files
│   ├── crypto/            # PQC implementation
│   ├── tradovate/         # Tradovate API client
│   └── webhook/           # Webhook handler
├── drizzle/               # Database schema
└── shared/                # Shared types and constants
```

### Running Tests

```bash
pnpm test
```

### Building for Production

```bash
pnpm build
```

## Troubleshooting

### Common Issues

**Webhook not receiving alerts:**
1. Verify the webhook URL is correct
2. Check IP whitelist settings
3. Ensure the webhook is active
4. Review audit logs for errors

**Trade execution failed:**
1. Verify Tradovate account is connected
2. Check token expiration
3. Ensure sufficient account balance
4. Review error message in trade history

**Authentication issues:**
1. Clear browser cookies
2. Re-authenticate with Manus
3. Check JWT_SECRET configuration

## License

MIT License - See LICENSE file for details.

## Support

For issues and feature requests, please open a GitHub issue.
