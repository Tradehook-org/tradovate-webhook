import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import { runMigrations } from "./migrate";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerTradovateAuthRoutes } from "./tradovateAuth";
import { handleWebhook, webhookHealthCheck } from "../webhook/handler";
import { handleStripeWebhook } from "../stripeWebhookHandler";
import ninjatraderApiRoutes from "../routes/ninjatrader";
import ninjatraderWebhookRoutes from "../routes/ninjatraderWebhook";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import rateLimit from "express-rate-limit";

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

async function startServer() {
  // Run database migrations before starting
  await runMigrations();
  
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  
  // Cookie parser middleware - MUST be before auth routes
  app.use(cookieParser());
  
  // Tradovate authentication routes (login via Tradovate API)
  registerTradovateAuthRoutes(app);

  // Rate limiting for webhook endpoints
  const webhookLimiter = rateLimit({
    windowMs: 1000, // 1 second window
    max: 5, // Max 5 requests per second per IP
    message: { error: "Too many requests, please slow down" },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // Use X-Forwarded-For header if behind proxy, otherwise use IP
      return (req.headers['x-forwarded-for'] as string)?.split(',')[0] || req.ip || 'unknown';
    },
  });

  // General API rate limiting
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute window
    max: 100, // Max 100 requests per minute per IP
    message: { error: "Too many requests, please try again later" },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Apply rate limiting to API routes
  app.use('/api/', apiLimiter);

  // Stripe webhook (needs raw body for signature verification)
  app.post("/api/stripe/webhook", express.raw({ type: 'application/json' }), handleStripeWebhook);
  
  // Webhook endpoints with stricter rate limiting
  app.post("/api/webhook/:token", webhookLimiter, handleWebhook);
  app.get("/api/webhook/health", webhookHealthCheck);
  
  // NinjaTrader API routes
  app.use("/api/ninjatrader", ninjatraderApiRoutes);
  app.use("/api/ninjatrader", ninjatraderWebhookRoutes);
  
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  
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
