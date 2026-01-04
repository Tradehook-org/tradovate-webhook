/**
 * Risk Management Check Module
 * 
 * Evaluates risk limits and kill switch status BEFORE trade execution.
 * Must be called in webhook handler before any order is placed.
 */

import * as db from '../db';

interface RiskCheckResult {
  allowed: boolean;
  reason?: string;
  riskSettings?: db.RiskSettings;
}

interface AlertData {
  ticker: string;
  action: string;
  quantity: number;
  price: number;
  time?: string;
  sentiment?: string;
}

/**
 * Check if trading is allowed based on risk settings
 * Must be called BEFORE any trade execution
 */
export async function checkRiskLimits(
  tradovateAccountId: number,
  userId: number,
  webhookId: number,
  rawPayload: string,
  alert: AlertData,
  sourceIp: string
): Promise<RiskCheckResult> {
  
  // 1. Get risk settings for this account
  const riskSettings = await db.getRiskSettings(tradovateAccountId);
  
  // If no risk settings exist, allow trade (user hasn't configured limits)
  if (!riskSettings) {
    return { allowed: true };
  }

  // 2. CHECK KILL SWITCH - CRITICAL
  if (riskSettings.killSwitchActive) {
    console.log(`[Risk] Kill switch ACTIVE for account ${tradovateAccountId}: ${riskSettings.killSwitchReason}`);
    
    // Log blocked trade
    await db.createTradeExecution({
      webhookId,
      userId,
      tradovateAccountId,
      rawPayload,
      ticker: alert.ticker,
      action: alert.action as 'buy' | 'sell',
      sentiment: alert.sentiment,
      quantity: alert.quantity,
      alertPrice: String(alert.price),
      alertTime: alert.time,
      executionStatus: 'blocked',
      errorMessage: `Kill switch active: ${riskSettings.killSwitchReason || 'Manual activation'}`,
      sourceIp,
    });
    
    await db.incrementWebhookStats(webhookId, false);
    
    return {
      allowed: false,
      reason: `Kill switch active: ${riskSettings.killSwitchReason || 'Trading halted'}`,
      riskSettings,
    };
  }

  // 3. CHECK DAILY LOSS LIMIT
  if (riskSettings.dailyLossLimit) {
    const dailyLimit = parseFloat(riskSettings.dailyLossLimit);
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    const dailyPerf = await db.getDailyPerformance(tradovateAccountId, today);
    
    if (dailyPerf && dailyPerf.realizedPnl !== null) {
      const dailyLoss = parseFloat(dailyPerf.realizedPnl);
      
      // If already at or past limit, block and activate kill switch
      if (dailyLoss <= -dailyLimit) {
        console.log(`[Risk] Daily loss limit breached for account ${tradovateAccountId}: $${dailyLoss} (limit: -$${dailyLimit})`);
        
        // Auto-activate kill switch
        await db.activateKillSwitch(
          tradovateAccountId, 
          `Daily loss limit breached: $${dailyLoss.toFixed(2)} (limit: -$${dailyLimit.toFixed(2)})`
        );
        
        await db.createTradeExecution({
          webhookId,
          userId,
          tradovateAccountId,
          rawPayload,
          ticker: alert.ticker,
          action: alert.action as 'buy' | 'sell',
          sentiment: alert.sentiment,
          quantity: alert.quantity,
          alertPrice: String(alert.price),
          alertTime: alert.time,
          executionStatus: 'blocked',
          errorMessage: `Daily loss limit breached: $${dailyLoss.toFixed(2)}`,
          sourceIp,
        });
        
        await db.incrementWebhookStats(webhookId, false);
        
        // Create audit log for automatic kill switch activation
        await db.createAuditLog({
          userId,
          eventType: 'kill_switch_auto_activated',
          description: `Kill switch auto-activated: Daily loss limit breached ($${dailyLoss.toFixed(2)} / -$${dailyLimit.toFixed(2)})`,
          metadata: { tradovateAccountId, dailyLoss, dailyLimit },
          ipAddress: sourceIp,
        });
        
        return {
          allowed: false,
          reason: `Daily loss limit breached: $${dailyLoss.toFixed(2)} (limit: -$${dailyLimit.toFixed(2)})`,
          riskSettings,
        };
      }
    }
  }

  // 4. CHECK MAX DRAWDOWN FROM PEAK
  if (riskSettings.maxDrawdown && riskSettings.peakBalance) {
    const maxDrawdownPercent = parseFloat(riskSettings.maxDrawdown);
    const peakBalance = parseFloat(riskSettings.peakBalance);
    
    // Get current balance from daily performance
    const today = new Date().toISOString().split('T')[0];
    const dailyPerf = await db.getDailyPerformance(tradovateAccountId, today);
    
    if (dailyPerf && dailyPerf.endingBalance) {
      const currentBalance = parseFloat(dailyPerf.endingBalance);
      const drawdownPercent = ((peakBalance - currentBalance) / peakBalance) * 100;
      
      if (drawdownPercent >= maxDrawdownPercent) {
        console.log(`[Risk] Max drawdown breached for account ${tradovateAccountId}: ${drawdownPercent.toFixed(2)}% (limit: ${maxDrawdownPercent}%)`);
        
        // Auto-activate kill switch
        await db.activateKillSwitch(
          tradovateAccountId,
          `Max drawdown breached: ${drawdownPercent.toFixed(2)}% from peak (limit: ${maxDrawdownPercent}%)`
        );
        
        await db.createTradeExecution({
          webhookId,
          userId,
          tradovateAccountId,
          rawPayload,
          ticker: alert.ticker,
          action: alert.action as 'buy' | 'sell',
          sentiment: alert.sentiment,
          quantity: alert.quantity,
          alertPrice: String(alert.price),
          alertTime: alert.time,
          executionStatus: 'blocked',
          errorMessage: `Max drawdown breached: ${drawdownPercent.toFixed(2)}%`,
          sourceIp,
        });
        
        await db.incrementWebhookStats(webhookId, false);
        
        await db.createAuditLog({
          userId,
          eventType: 'kill_switch_auto_activated',
          description: `Kill switch auto-activated: Max drawdown breached (${drawdownPercent.toFixed(2)}% / ${maxDrawdownPercent}%)`,
          metadata: { tradovateAccountId, drawdownPercent, maxDrawdownPercent, peakBalance, currentBalance },
          ipAddress: sourceIp,
        });
        
        return {
          allowed: false,
          reason: `Max drawdown breached: ${drawdownPercent.toFixed(2)}% (limit: ${maxDrawdownPercent}%)`,
          riskSettings,
        };
      }
    }
  }

  // 5. CHECK MAX POSITION SIZE
  if (riskSettings.maxPositionSize && alert.quantity > riskSettings.maxPositionSize) {
    console.log(`[Risk] Position size exceeds limit for account ${tradovateAccountId}: ${alert.quantity} (max: ${riskSettings.maxPositionSize})`);
    
    await db.createTradeExecution({
      webhookId,
      userId,
      tradovateAccountId,
      rawPayload,
      ticker: alert.ticker,
      action: alert.action as 'buy' | 'sell',
      sentiment: alert.sentiment,
      quantity: alert.quantity,
      alertPrice: String(alert.price),
      alertTime: alert.time,
      executionStatus: 'blocked',
      errorMessage: `Position size ${alert.quantity} exceeds max ${riskSettings.maxPositionSize}`,
      sourceIp,
    });
    
    await db.incrementWebhookStats(webhookId, false);
    
    return {
      allowed: false,
      reason: `Position size ${alert.quantity} exceeds maximum ${riskSettings.maxPositionSize}`,
      riskSettings,
    };
  }

  // All checks passed
  return { allowed: true, riskSettings };
}
