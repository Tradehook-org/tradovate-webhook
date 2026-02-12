import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { runMigrations } from "./migrate";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerTradovateAuthRoutes } from "./tradovateAuth";
import { handleWebhook, webhookHealthCheck } from "../webhook/handler";
import { healthCheckHandler, livenessHandler, readinessHandler } from "./healthCheck";
import { requestLogger, errorLogger } from "./requestLogger";
import { initErrorTracking } from "./errorTracking";
import { handleStripeWebhook } from "../stripeWebhookHandler";
import ninjatraderApiRoutes from "../routes/ninjatrader";
import ninjatraderWebhookRoutes from "../routes/ninjatraderWebhook";
import setupRouter from "../setupRouter";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import rateLimit from "express-rate-limit";

// Initialize error tracking at startup
initErrorTracking();

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

/**
 * Validate critical environment variables for production
 * Fails fast if required secrets are missing or using defaults
 */
function validateProductionEnvironment(): void {
  const isProduction = process.env.NODE_ENV === 'production';
  const errors: string[] = [];

  // Critical: JWT_SECRET must be set in production
  if (isProduction) {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'default-jwt-secret-for-development') {
      errors.push('JWT_SECRET must be set to a strong secret in production (min 32 characters)');
    } else if (process.env.JWT_SECRET.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters long');
    }

    // Critical: DATABASE_URL must be set
    if (!process.env.DATABASE_URL) {
      errors.push('DATABASE_URL must be set in production');
    }

    // Critical: Stripe keys for subscription enforcement
    if (!process.env.STRIPE_SECRET_KEY) {
      errors.push('STRIPE_SECRET_KEY must be set in production');
    }
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      errors.push('STRIPE_WEBHOOK_SECRET must be set in production');
    }

    // Warning: APP_URL should be set for proper redirects
    if (!process.env.APP_URL) {
      console.warn('[WARN] APP_URL not set - using default. Set this for proper OAuth redirects.');
    }
  }

  if (errors.length > 0) {
    console.error('\n=== PRODUCTION ENVIRONMENT VALIDATION FAILED ===');
    errors.forEach(err => console.error(`  ❌ ${err}`));
    console.error('=================================================\n');
    process.exit(1);
  }

  if (isProduction) {
    console.log('[STARTUP] Production environment validation passed ✅');
  }
}

async function startServer() {
  // Validate environment before anything else
  validateProductionEnvironment();

  // Run database migrations before starting
  await runMigrations();
  
  const app = express();
  const server = createServer(app);
  // Stripe webhook MUST be before express.json() to get raw body for signature verification
  app.post("/api/stripe/webhook", express.raw({ type: 'application/json' }), handleStripeWebhook);

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  
  // Cookie parser middleware - MUST be before auth routes
  app.use(cookieParser());

  // CORS configuration - whitelist allowed origins
  const allowedOrigins = [
    'https://tradehook.org',
    'https://www.tradehook.org',
    process.env.APP_URL,
    // Allow localhost in development
    ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:3000', 'http://localhost:5173'] : []),
  ].filter(Boolean) as string[];

  app.use(cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`[CORS] Blocked request from origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-API-Key'],
  }));

  // Structured request logging (after body parser, before routes)
  app.use(requestLogger);
  
  // Tradovate authentication routes (login via Tradovate API)
  registerTradovateAuthRoutes(app);

  // ============================================================================
  // RATE LIMITING CONFIGURATION
  // ============================================================================

  // Rate limiting for TradingView webhook endpoints
  // TradingView sends alerts in bursts, so we allow 10 per second per IP
  const webhookLimiter = rateLimit({
    windowMs: 1000, // 1 second window
    max: 10, // Max 10 requests per second per IP
    message: { error: "Too many webhook requests, please slow down", code: "RATE_LIMITED" },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // Use X-Forwarded-For header if behind proxy, otherwise use IP
      return (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.ip || 'unknown';
    },
    skip: (req) => {
      // Skip rate limiting for TradingView IPs
      const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.ip || '';
      const tradingViewIps = ['52.89.214.238', '34.212.75.30', '54.218.53.128', '52.32.178.7'];
      return tradingViewIps.includes(ip);
    },
  });

  // Rate limiting for NinjaTrader polling endpoints
  // NinjaTrader polls every 500ms, so we need higher limits per API key
  const ninjatraderPollLimiter = rateLimit({
    windowMs: 1000, // 1 second window
    max: 5, // Max 5 polls per second per API key (allows 500ms polling with buffer)
    message: { error: "Polling too fast, reduce interval to 500ms minimum", code: "RATE_LIMITED" },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // Rate limit by API key, not IP (NinjaTrader instances may share IP)
      return req.headers['x-api-key'] as string || req.ip || 'unknown';
    },
  });

  // Rate limiting for NinjaTrader webhook (signal submission)
  const ninjatraderWebhookLimiter = rateLimit({
    windowMs: 1000, // 1 second window
    max: 20, // Max 20 signals per second per token
    message: { error: "Too many signals, please slow down", code: "RATE_LIMITED" },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // Rate limit by webhook token
      return req.params.token || req.ip || 'unknown';
    },
  });

  // General API rate limiting
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute window
    max: 200, // Max 200 requests per minute per IP
    message: { error: "Too many requests, please try again later", code: "RATE_LIMITED" },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      return (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.ip || 'unknown';
    },
  });

  // Authentication rate limiting (stricter to prevent brute force)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minute window
    max: 10, // Max 10 auth attempts per 15 minutes per IP
    message: { error: "Too many authentication attempts, please try again later", code: "AUTH_RATE_LIMITED" },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Apply rate limiting to API routes
  app.use('/api/', apiLimiter);
  app.use('/api/auth/', authLimiter);

  
  // Health check endpoints (no rate limiting)
  app.get("/api/health", healthCheckHandler);      // Full health check
  app.get("/api/health/live", livenessHandler);    // Kubernetes liveness probe
  app.get("/api/health/ready", readinessHandler);  // Kubernetes readiness probe

  // Webhook endpoints with stricter rate limiting
  app.post("/api/webhook/:token", webhookLimiter, handleWebhook);
  app.get("/api/webhook/health", webhookHealthCheck);
  
  // NinjaTrader API routes with specific rate limiting
  app.use("/api/ninjatrader/poll", ninjatraderPollLimiter);
  app.use("/api/ninjatrader/webhook", ninjatraderWebhookLimiter);
  app.use("/api/ninjatrader", ninjatraderApiRoutes);
  app.use("/api/ninjatrader", ninjatraderWebhookRoutes);
  
  // Setup routes (for initial admin/whitelist configuration)
  app.use(setupRouter);
  
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  
  // Error logging middleware (after all routes, before static files)
  app.use(errorLogger);

  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
