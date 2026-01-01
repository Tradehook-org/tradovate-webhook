# Edgeful Research - Tradovate Integration

## Key Findings from Edgeful Website

### Trading Algos Section
- "fully automated execution. connect your broker so you never miss another A+ setup again — you can finally trade a consistent strategy. no noise. no guesswork. no hesitation."
- Has a "learn more" button for trading algos
- Shows "gap fill strategy" as an example algo

### Broker Integration
- Users connect their broker to Edgeful
- Edgeful then executes trades on behalf of users
- Supports: Tradovate, NinjaTrader, and prop firms (Apex Trader, etc.)

### How It Works (from search results)
- "the algo automation will work with NinjaTrader, Tradovate, and prop firms"
- "we're building the ability to connect your broker directly to edgeful"
- Main supported broker integration is with Tradovate

### User Flow
1. User signs up for Edgeful
2. User connects their Tradovate/broker account
3. Edgeful stores the connection
4. Algos execute trades through the connected broker

## Next Steps
- Need to find the actual broker connection page/flow
- Look at their features page for more details on integration
- Check their blog for technical details


## Edgeful Algos Page - Detailed Findings

### Key Features
1. **Gap fill, ORB, IB & engulfing candle algos** - No coding required
2. **Fully automated execution** - "connect your broker so you never miss another A+ setup again"
3. **Prop firms & brokers** - "connect edgeful algos directly to your broker or prop firm for hands-free execution"

### How It Works (3 Simple Steps)
- Activate your strategy in just three steps—no coding required
- Users connect their broker
- Algos execute trades automatically

### Key Messaging
- "no extra clicks. no missed trades. just pure automation from chart to account"
- "connect your broker so you never miss another A+ setup again"
- Users can customize: entries, targets, and risk

### Integration Model
- Edgeful connects directly to broker/prop firm accounts
- Hands-free execution
- Works with Tradovate and prop firms



## Key Technical Details from Edgeful Blog

### Broker Integration
- Main supported broker: **Tradovate**
- NinjaTrader users can log in using same credentials as Tradovate
- Prop firms supported if they integrate with Tradovate/NinjaTrader

### User Connection Flow (Step 3 from their guide)
1. Click "connect broker" in the automation section
2. Read and accept terms of service
3. Log in to broker account (Tradovate credentials)
4. Start with paper trading (required)

### Webhook Integration (Step 5)
1. Copy webhook URL from Edgeful
2. Create alert in TradingView with exact message format
3. Use open-ended alert so it doesn't expire

### Technical Execution
- Execution speed: 1-2 seconds from signal to order
- Order types: Market orders (limit orders coming)
- Slippage: 1-3 ticks during normal conditions

### Key Insight
Edgeful uses the **same approach we have** - users log in with their Tradovate credentials through Edgeful's platform, and Edgeful uses their own API key (CID/Secret) to authenticate users against Tradovate's API.



## Tradovate OAuth Registration Process

### How to Register an OAuth App (from Tradovate Forum)

1. Complete user self-attestation and sign digital agreement for API terms
2. Go to Application Settings → API Access tab
3. Choose "OAuth Registration"
4. Fill in the form:
   - App Title
   - Redirect URI (important for OAuth flow)
   - Optional: Privacy policy link, Terms link, Logo
   - Edit permissions for users accessing through this app
5. Click Generate to get your OAuth credentials (CID and Secret)
6. Store the key securely - shown only once

### Two Types of API Access
1. **API Key** - Direct authentication (what we're currently using with CID 9179)
2. **OAuth Registration** - OAuth flow with redirect URI for third-party apps

### OAuth Flow Benefits
- Users authorize your app without giving you their password
- More secure for multi-user platforms
- Standard OAuth 2.0 flow with redirect

