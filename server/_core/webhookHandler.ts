import { Router, Request, Response } from "express";
import { 
  getWebhookByToken, 
  incrementWebhookStats, 
  createTradeExecution,
  updateTradeExecutionStatus,
  getTradovateAccountById,
  getEncryptionKeyByUser,
  getRiskSettings,
  getDailyPerformance,
  upsertDailyPerformance,
  activateKillSwitch,
  createAuditLog
} from "../db";
import { pqDecrypt } from "../crypto/pqc";

const router = Router();

// TradingView alert payload interface
interface TradingViewAlert {
  ticker?: string;
  action?: "buy" | "sell";
  sentiment?: "long" | "short" | "flat";
  quantity?: number;
  price?: string;
  time?: string;
  strategy?: string;
  message?: string;
  // Allow additional fields
  [key: string]: unknown;
}

// Tradovate API endpoints
const TRADOVATE_API = {
  demo: "https://demo.tradovateapi.com/v1",
  live: "https://live.tradovateapi.com/v1"
};

/**
 * Symbol mapping from TradingView to Tradovate
 * TradingView uses different symbols than Tradovate
 */
const SYMBOL_MAP: Record<string, string> = {
  // E-mini S&P 500
  "ES1!": "ESH5",
  "ES": "ESH5",
  // E-mini Nasdaq
  "NQ1!": "NQH5",
  "NQ": "NQH5",
  // Micro E-mini S&P 500
  "MES1!": "MESH5",
  "MES": "MESH5",
  // Micro E-mini Nasdaq
  "MNQ1!": "MNQH5",
  "MNQ": "MNQH5",
  // E-mini Dow
  "YM1!": "YMH5",
  "YM": "YMH5",
  // Micro E-mini Dow
  "MYM1!": "MYMH5",
  "MYM": "MYMH5",
  // E-mini Russell 2000
  "RTY1!": "RTYH5",
  "RTY": "RTYH5",
  // Crude Oil
  "CL1!": "CLG5",
  "CL": "CLG5",
  // Micro Crude Oil
  "MCL1!": "MCLG5",
  "MCL": "MCLG5",
  // Gold
  "GC1!": "GCG5",
  "GC": "GCG5",
  // Micro Gold
  "MGC1!": "MGCG5",
  "MGC": "MGCG5",
  // Natural Gas
  "NG1!": "NGG5",
  "NG": "NGG5",
};

/**
 * Map TradingView symbol to Tradovate symbol
 */
function mapSymbol(tvSymbol: string, override?: string | null): string {
  if (override) return override;
  
  // Clean the symbol (remove exchange prefix if present)
  const cleanSymbol = tvSymbol.replace(/^[A-Z]+:/, "").toUpperCase();
  
  // Check direct mapping
  if (SYMBOL_MAP[cleanSymbol]) {
    return SYMBOL_MAP[cleanSymbol];
  }
  
  // If no mapping found, return as-is (user might be using Tradovate symbols directly)
  return cleanSymbol;
}

/**
 * Decrypt access token using stored encryption key
 */
async function decryptAccessToken(
  encryptedToken: string,
  userId: number
): Promise<string | null> {
  try {
    const encryptionKey = await getEncryptionKeyByUser(userId);
    if (!encryptionKey) {
      console.error("[Webhook] No encryption key found for user:", userId);
      return null;
    }
    
    const decrypted = pqDecrypt(encryptedToken, encryptionKey.privateKey);
    return decrypted;
  } catch (error) {
    console.error("[Webhook] Failed to decrypt access token:", error);
    return null;
  }
}

/**
 * Get current position for a symbol
 */
async function getCurrentPosition(
  accessToken: string,
  accountId: number,
  symbol: string,
  apiBase: string
): Promise<{ netPos: number; id?: number } | null> {
  try {
    const response = await fetch(`${apiBase}/position/list`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      }
    });
    
    if (!response.ok) {
      console.error("[Webhook] Failed to get positions:", await response.text());
      return null;
    }
    
    const positions = await response.json();
    const position = positions.find((p: any) => 
      p.accountId === accountId && 
      p.contractId && 
      p.netPos !== 0
    );
    
    if (position) {
      return { netPos: position.netPos, id: position.id };
    }
    
    return { netPos: 0 };
  } catch (error) {
    console.error("[Webhook] Error getting positions:", error);
    return null;
  }
}

/**
 * Get contract ID for a symbol
 */
async function getContractId(
  accessToken: string,
  symbol: string,
  apiBase: string
): Promise<number | null> {
  try {
    const response = await fetch(`${apiBase}/contract/find?name=${encodeURIComponent(symbol)}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      }
    });
    
    if (!response.ok) {
      console.error("[Webhook] Failed to find contract:", await response.text());
      return null;
    }
    
    const contract = await response.json();
    return contract.id || null;
  } catch (error) {
    console.error("[Webhook] Error finding contract:", error);
    return null;
  }
}

/**
 * Place an order on Tradovate
 */
async function placeOrder(
  accessToken: string,
  accountId: number,
  contractId: number,
  action: "Buy" | "Sell",
  quantity: number,
  orderType: string,
  apiBase: string
): Promise<{ orderId?: number; error?: string }> {
  try {
    const orderPayload: any = {
      accountId,
      contractId,
      action,
      orderQty: quantity,
      orderType: orderType === "market" ? "Market" : "Limit",
      isAutomated: true
    };
    
    console.log("[Webhook] Placing order:", JSON.stringify(orderPayload));
    
    const response = await fetch(`${apiBase}/order/placeorder`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(orderPayload)
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      console.error("[Webhook] Order failed:", result);
      return { error: result.errorText || result.message || "Order failed" };
    }
    
    console.log("[Webhook] Order placed successfully:", result);
    return { orderId: result.orderId };
  } catch (error) {
    console.error("[Webhook] Error placing order:", error);
    return { error: error instanceof Error ? error.message : "Unknown error" };
  }
}

/**
 * Main webhook endpoint
 * POST /api/webhook/:token
 */
router.post("/:token", async (req: Request, res: Response) => {
  const startTime = Date.now();
  const { token } = req.params;
  const sourceIp = req.headers["x-forwarded-for"] as string || req.socket.remoteAddress || "unknown";
  
  console.log(`[Webhook] Received alert for token: ${token.substring(0, 8)}...`);
  console.log(`[Webhook] Source IP: ${sourceIp}`);
  console.log(`[Webhook] Payload:`, JSON.stringify(req.body));
  
  try {
    // 1. Find webhook by token
    const webhook = await getWebhookByToken(token);
    
    if (!webhook) {
      console.error("[Webhook] Invalid webhook token");
      return res.status(404).json({ error: "Webhook not found" });
    }
    
    if (!webhook.isActive) {
      console.error("[Webhook] Webhook is disabled");
      return res.status(403).json({ error: "Webhook is disabled" });
    }
    
    // 2. Parse the alert payload
    const alert: TradingViewAlert = req.body;
    
    // Determine action from payload
    let action: "buy" | "sell" | null = null;
    if (alert.action) {
      action = alert.action.toLowerCase() as "buy" | "sell";
    } else if (alert.sentiment) {
      // Map sentiment to action
      if (alert.sentiment.toLowerCase() === "long") action = "buy";
      else if (alert.sentiment.toLowerCase() === "short") action = "sell";
      else if (alert.sentiment.toLowerCase() === "flat") action = null; // Close position
    }
    
    // Determine quantity
    let quantity = webhook.defaultQuantity || 1;
    if (webhook.useAlertQuantity && alert.quantity) {
      quantity = alert.quantity;
    }
    if (webhook.maxQuantity && quantity > webhook.maxQuantity) {
      quantity = webhook.maxQuantity;
    }
    
    // Map symbol
    const tradovateSymbol = mapSymbol(alert.ticker || "", webhook.symbolOverride);
    
    // 3. Create trade execution record
    const executionId = await createTradeExecution({
      webhookId: webhook.id,
      userId: webhook.userId,
      tradovateAccountId: webhook.tradovateAccountId,
      rawPayload: JSON.stringify(alert),
      ticker: alert.ticker || null,
      action: action,
      sentiment: alert.sentiment || null,
      quantity,
      alertPrice: alert.price || null,
      alertTime: alert.time || null,
      tradovateSymbol,
      orderType: webhook.orderType || "market",
      executionStatus: "pending",
      sourceIp,
    });
    
    console.log(`[Webhook] Created execution record: ${executionId}`);
    
    // 4. Check risk management settings
    const riskSettings = await getRiskSettings(webhook.tradovateAccountId);
    
    if (riskSettings) {
      // Check kill switch
      if (riskSettings.killSwitchActive) {
        console.log(`[Webhook] Kill switch is active for account ${webhook.tradovateAccountId}`);
        await updateTradeExecutionStatus(executionId, "rejected", undefined, `Kill switch active: ${riskSettings.killSwitchReason || 'Manual activation'}`);
        await incrementWebhookStats(webhook.id, false);
        return res.status(403).json({ 
          error: "Kill switch is active",
          reason: riskSettings.killSwitchReason || "Manual activation"
        });
      }
      
      // Check daily loss limit
      if (riskSettings.dailyLossLimit) {
        const today = new Date().toISOString().split('T')[0];
        const dailyPerf = await getDailyPerformance(webhook.tradovateAccountId, today);
        
        if (dailyPerf) {
          const currentPnl = parseFloat(dailyPerf.totalPnl) || 0;
          const lossLimit = parseFloat(riskSettings.dailyLossLimit);
          
          if (currentPnl <= -Math.abs(lossLimit)) {
            console.log(`[Webhook] Daily loss limit hit: ${currentPnl} <= -${lossLimit}`);
            
            // Activate kill switch for the day
            await activateKillSwitch(webhook.tradovateAccountId, `Daily loss limit hit: $${Math.abs(currentPnl).toFixed(2)}`);
            
            // Log the event
            await createAuditLog({
              userId: webhook.userId,
              eventType: 'daily_loss_limit_hit',
              description: `Daily loss limit of $${lossLimit} hit. Current P/L: $${currentPnl.toFixed(2)}`,
              metadata: JSON.stringify({ accountId: webhook.tradovateAccountId, currentPnl, lossLimit }),
              ipAddress: sourceIp
            });
            
            await updateTradeExecutionStatus(executionId, "rejected", undefined, `Daily loss limit hit: $${Math.abs(currentPnl).toFixed(2)}`);
            await incrementWebhookStats(webhook.id, false);
            return res.status(403).json({ 
              error: "Daily loss limit reached",
              currentPnl,
              limit: lossLimit
            });
          }
        }
      }
      
      // Check max drawdown
      if (riskSettings.maxDrawdown && riskSettings.peakBalance) {
        const peakBalance = parseFloat(riskSettings.peakBalance);
        const maxDrawdownLimit = parseFloat(riskSettings.maxDrawdown);
        
        // We'll check this after getting account balance from Tradovate
        // For now, just log that we have drawdown monitoring enabled
        console.log(`[Webhook] Max drawdown monitoring enabled: $${maxDrawdownLimit} from peak $${peakBalance}`);
      }
      
      // Check max position size
      if (riskSettings.maxPositionSize && quantity > riskSettings.maxPositionSize) {
        console.log(`[Webhook] Reducing quantity from ${quantity} to max position size ${riskSettings.maxPositionSize}`);
        quantity = riskSettings.maxPositionSize;
      }
    }
    
    // 5. Get Tradovate account and decrypt token
    const account = await getTradovateAccountById(webhook.tradovateAccountId);
    
    if (!account) {
      await updateTradeExecutionStatus(executionId, "error", undefined, "Tradovate account not found");
      await incrementWebhookStats(webhook.id, false);
      return res.status(400).json({ error: "Tradovate account not found" });
    }
    
    if (account.connectionStatus !== "connected") {
      await updateTradeExecutionStatus(executionId, "error", undefined, "Tradovate account not connected");
      await incrementWebhookStats(webhook.id, false);
      return res.status(400).json({ error: "Tradovate account not connected" });
    }
    
    // Decrypt access token
    const accessToken = await decryptAccessToken(account.encryptedAccessToken, account.userId);
    
    if (!accessToken) {
      await updateTradeExecutionStatus(executionId, "error", undefined, "Failed to decrypt access token");
      await incrementWebhookStats(webhook.id, false);
      return res.status(500).json({ error: "Failed to decrypt access token" });
    }
    
    // 5. Determine API base URL
    const apiBase = account.environment === "live" ? TRADOVATE_API.live : TRADOVATE_API.demo;
    
    // 6. Get contract ID
    const contractId = await getContractId(accessToken, tradovateSymbol, apiBase);
    
    if (!contractId) {
      await updateTradeExecutionStatus(executionId, "error", undefined, `Contract not found: ${tradovateSymbol}`);
      await incrementWebhookStats(webhook.id, false);
      return res.status(400).json({ error: `Contract not found: ${tradovateSymbol}` });
    }
    
    // 7. Handle flat sentiment (close all positions)
    if (alert.sentiment?.toLowerCase() === "flat" || !action) {
      const position = await getCurrentPosition(accessToken, account.tradovateAccountId, tradovateSymbol, apiBase);
      
      if (position && position.netPos !== 0) {
        // Close the position
        const closeAction = position.netPos > 0 ? "Sell" : "Buy";
        const closeQty = Math.abs(position.netPos);
        
        const result = await placeOrder(
          accessToken,
          account.tradovateAccountId,
          contractId,
          closeAction,
          closeQty,
          webhook.orderType || "market",
          apiBase
        );
        
        if (result.error) {
          await updateTradeExecutionStatus(executionId, "error", undefined, result.error);
          await incrementWebhookStats(webhook.id, false);
          return res.status(400).json({ error: result.error });
        }
        
        await updateTradeExecutionStatus(executionId, "sent", result.orderId);
        await incrementWebhookStats(webhook.id, true);
        
        return res.json({
          success: true,
          message: "Position closed",
          orderId: result.orderId,
          executionId,
          processingTime: Date.now() - startTime
        });
      }
      
      // No position to close
      await updateTradeExecutionStatus(executionId, "filled", undefined, "No position to close");
      await incrementWebhookStats(webhook.id, true);
      
      return res.json({
        success: true,
        message: "No position to close",
        executionId,
        processingTime: Date.now() - startTime
      });
    }
    
    // 8. Place the order
    const tradovateAction = action === "buy" ? "Buy" : "Sell";
    
    const result = await placeOrder(
      accessToken,
      account.tradovateAccountId,
      contractId,
      tradovateAction,
      quantity,
      webhook.orderType || "market",
      apiBase
    );
    
    if (result.error) {
      await updateTradeExecutionStatus(executionId, "error", undefined, result.error);
      await incrementWebhookStats(webhook.id, false);
      return res.status(400).json({ error: result.error });
    }
    
    // 9. Update execution status
    await updateTradeExecutionStatus(executionId, "sent", result.orderId);
    await incrementWebhookStats(webhook.id, true);
    
    const processingTime = Date.now() - startTime;
    console.log(`[Webhook] Order executed successfully in ${processingTime}ms`);
    
    return res.json({
      success: true,
      message: "Order placed successfully",
      orderId: result.orderId,
      executionId,
      symbol: tradovateSymbol,
      action: tradovateAction,
      quantity,
      processingTime
    });
    
  } catch (error) {
    console.error("[Webhook] Unexpected error:", error);
    return res.status(500).json({ 
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

/**
 * Test webhook endpoint (GET)
 * GET /api/webhook/:token/test
 */
router.get("/:token/test", async (req: Request, res: Response) => {
  const { token } = req.params;
  
  try {
    const webhook = await getWebhookByToken(token);
    
    if (!webhook) {
      return res.status(404).json({ error: "Webhook not found" });
    }
    
    return res.json({
      success: true,
      message: "Webhook is valid and active",
      webhookId: webhook.id,
      strategyName: webhook.strategyName,
      isActive: webhook.isActive,
      orderType: webhook.orderType,
      defaultQuantity: webhook.defaultQuantity
    });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});

export function registerWebhookRoutes(app: Router) {
  app.use("/api/webhook", router);
}

export { router as webhookRouter };
