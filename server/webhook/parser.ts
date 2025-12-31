/**
 * TradingView Webhook Parser and Trade Routing Engine
 * 
 * Parses incoming TradingView alert JSON and routes trades to Tradovate.
 */

import { TradovateClient, PlaceOrderRequest, Environment } from '../tradovate/client';
import { pqDecrypt, EncryptedData } from '../crypto/pqc';

/**
 * TradingView Alert JSON Format
 */
export interface TradingViewAlert {
  ticker: string;
  action: string; // "buy" or "sell"
  sentiment: string; // "long", "short", "flat"
  quantity: string | number;
  price: string | number;
  time: string;
}

/**
 * Webhook configuration from database
 */
export interface WebhookConfig {
  id: number;
  userId: number;
  tradovateAccountId: number;
  webhookToken: string;
  strategyName: string;
  symbolOverride?: string;
  defaultQuantity: number;
  useAlertQuantity: boolean;
  maxQuantity?: number;
  orderType: 'market' | 'limit' | 'stop' | 'stop_limit';
  requireIpWhitelist: boolean;
  requireSignature: boolean;
  isActive: boolean;
}

/**
 * Tradovate account credentials (decrypted)
 */
export interface TradovateAccountConfig {
  id: number;
  userId: number;
  tradovateAccountId: number;
  accountSpec: string;
  environment: Environment;
  accessToken: string;
  tokenExpiresAt: Date;
}

/**
 * Trade execution result
 */
export interface TradeExecutionResult {
  success: boolean;
  orderId?: number;
  error?: string;
  details: {
    ticker: string;
    action: string;
    quantity: number;
    orderType: string;
    price?: number;
    tradovateSymbol: string;
    timestamp: Date;
  };
}

/**
 * Parse and validate TradingView alert JSON
 */
export function parseTradingViewAlert(payload: string | object): TradingViewAlert {
  let data: any;
  
  if (typeof payload === 'string') {
    try {
      data = JSON.parse(payload);
    } catch (e) {
      throw new Error('Invalid JSON payload');
    }
  } else {
    data = payload;
  }

  // Validate required fields
  const requiredFields = ['ticker', 'action', 'sentiment', 'quantity', 'price', 'time'];
  const missingFields = requiredFields.filter(field => !(field in data));
  
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
  }

  // Normalize action to lowercase
  const action = String(data.action).toLowerCase();
  if (!['buy', 'sell'].includes(action)) {
    throw new Error(`Invalid action: ${data.action}. Must be 'buy' or 'sell'`);
  }

  // Normalize sentiment to lowercase
  const sentiment = String(data.sentiment).toLowerCase();
  if (!['long', 'short', 'flat'].includes(sentiment)) {
    throw new Error(`Invalid sentiment: ${data.sentiment}. Must be 'long', 'short', or 'flat'`);
  }

  // Parse quantity
  const quantity = typeof data.quantity === 'string' 
    ? parseFloat(data.quantity) 
    : Number(data.quantity);
  
  if (isNaN(quantity) || quantity <= 0) {
    throw new Error(`Invalid quantity: ${data.quantity}`);
  }

  // Parse price
  const price = typeof data.price === 'string'
    ? parseFloat(data.price)
    : Number(data.price);

  return {
    ticker: String(data.ticker).toUpperCase(),
    action,
    sentiment,
    quantity,
    price,
    time: String(data.time),
  };
}

/**
 * Map TradingView ticker to Tradovate symbol
 * TradingView uses different symbol formats than Tradovate
 */
export function mapTickerToTradovateSymbol(ticker: string, symbolOverride?: string): string {
  if (symbolOverride) {
    return symbolOverride;
  }

  // Common mappings from TradingView to Tradovate
  const symbolMappings: Record<string, string> = {
    // E-mini S&P 500
    'ES1!': 'ESH5', // Front month - update as needed
    'ES': 'ESH5',
    // E-mini Nasdaq
    'NQ1!': 'NQH5',
    'NQ': 'NQH5',
    // E-mini Dow
    'YM1!': 'YMH5',
    'YM': 'YMH5',
    // E-mini Russell
    'RTY1!': 'RTYH5',
    'RTY': 'RTYH5',
    // Micro E-mini S&P 500
    'MES1!': 'MESH5',
    'MES': 'MESH5',
    // Micro E-mini Nasdaq
    'MNQ1!': 'MNQH5',
    'MNQ': 'MNQH5',
    // Micro E-mini Dow
    'MYM1!': 'MYMH5',
    'MYM': 'MYMH5',
    // Crude Oil
    'CL1!': 'CLH5',
    'CL': 'CLH5',
    // Gold
    'GC1!': 'GCH5',
    'GC': 'GCH5',
    // Silver
    'SI1!': 'SIH5',
    'SI': 'SIH5',
    // Euro FX
    '6E1!': '6EH5',
    '6E': '6EH5',
    // British Pound
    '6B1!': '6BH5',
    '6B': '6BH5',
    // Japanese Yen
    '6J1!': '6JH5',
    '6J': '6JH5',
    // Natural Gas
    'NG1!': 'NGH5',
    'NG': 'NGH5',
    // Corn
    'ZC1!': 'ZCH5',
    'ZC': 'ZCH5',
    // Soybeans
    'ZS1!': 'ZSH5',
    'ZS': 'ZSH5',
    // Wheat
    'ZW1!': 'ZWH5',
    'ZW': 'ZWH5',
    // 10-Year Note
    'ZN1!': 'ZNH5',
    'ZN': 'ZNH5',
    // 30-Year Bond
    'ZB1!': 'ZBH5',
    'ZB': 'ZBH5',
  };

  // Check if we have a direct mapping
  const upperTicker = ticker.toUpperCase();
  if (symbolMappings[upperTicker]) {
    return symbolMappings[upperTicker];
  }

  // If no mapping found, return the ticker as-is
  // User should configure symbolOverride for custom mappings
  return upperTicker;
}

/**
 * Map order type from webhook config to Tradovate format
 */
function mapOrderType(orderType: string): PlaceOrderRequest['orderType'] {
  const mapping: Record<string, PlaceOrderRequest['orderType']> = {
    'market': 'Market',
    'limit': 'Limit',
    'stop': 'Stop',
    'stop_limit': 'StopLimit',
  };
  return mapping[orderType] || 'Market';
}

/**
 * Calculate the quantity to trade based on webhook config and alert
 */
function calculateQuantity(
  alert: TradingViewAlert,
  config: WebhookConfig
): number {
  let quantity: number;

  if (config.useAlertQuantity && alert.quantity) {
    quantity = typeof alert.quantity === 'string' 
      ? parseInt(alert.quantity, 10) 
      : alert.quantity;
  } else {
    quantity = config.defaultQuantity || 1;
  }

  // Apply max quantity limit if set
  if (config.maxQuantity && quantity > config.maxQuantity) {
    quantity = config.maxQuantity;
  }

  return Math.max(1, Math.floor(quantity));
}

/**
 * Execute a trade based on TradingView alert
 */
export async function executeTrade(
  alert: TradingViewAlert,
  webhookConfig: WebhookConfig,
  accountConfig: TradovateAccountConfig
): Promise<TradeExecutionResult> {
  const client = new TradovateClient(accountConfig.environment);
  
  // Set the access token
  client.setAccessToken(
    accountConfig.accessToken,
    undefined,
    accountConfig.tokenExpiresAt
  );

  // Check if token is expired
  if (client.isTokenExpired()) {
    return {
      success: false,
      error: 'Access token expired. Please reconnect your Tradovate account.',
      details: {
        ticker: alert.ticker,
        action: alert.action,
        quantity: 0,
        orderType: webhookConfig.orderType,
        tradovateSymbol: '',
        timestamp: new Date(),
      },
    };
  }

  // Map ticker to Tradovate symbol
  const tradovateSymbol = mapTickerToTradovateSymbol(
    alert.ticker,
    webhookConfig.symbolOverride || undefined
  );

  // Calculate quantity
  const quantity = calculateQuantity(alert, webhookConfig);

  // Build order request
  const orderRequest: PlaceOrderRequest = {
    accountId: accountConfig.tradovateAccountId,
    accountSpec: accountConfig.accountSpec,
    action: alert.action.toLowerCase() === 'buy' ? 'Buy' : 'Sell',
    symbol: tradovateSymbol,
    orderQty: quantity,
    orderType: mapOrderType(webhookConfig.orderType),
    isAutomated: true,
    text: `TV Alert: ${webhookConfig.strategyName}`,
  };

  // Add price for limit orders
  if (webhookConfig.orderType === 'limit' && alert.price) {
    orderRequest.price = typeof alert.price === 'string' 
      ? parseFloat(alert.price) 
      : alert.price;
  }

  // Add stop price for stop orders
  if (['stop', 'stop_limit'].includes(webhookConfig.orderType) && alert.price) {
    orderRequest.stopPrice = typeof alert.price === 'string'
      ? parseFloat(alert.price)
      : alert.price;
  }

  try {
    const result = await client.placeOrder(orderRequest);

    return {
      success: true,
      orderId: result.orderId,
      details: {
        ticker: alert.ticker,
        action: alert.action,
        quantity,
        orderType: webhookConfig.orderType,
        price: orderRequest.price || orderRequest.stopPrice,
        tradovateSymbol,
        timestamp: new Date(),
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to place order',
      details: {
        ticker: alert.ticker,
        action: alert.action,
        quantity,
        orderType: webhookConfig.orderType,
        price: orderRequest.price || orderRequest.stopPrice,
        tradovateSymbol,
        timestamp: new Date(),
      },
    };
  }
}

/**
 * Validate IP address against whitelist
 */
export function validateIpAddress(
  sourceIp: string,
  whitelist: Array<{ ipAddress: string; cidrRange?: string; isActive: boolean }>
): boolean {
  // Known TradingView IP ranges (as of 2024)
  const tradingViewIps = [
    '52.89.214.238',
    '34.212.75.30',
    '54.218.53.128',
    '52.32.178.7',
  ];

  // Check if source IP is from TradingView
  if (tradingViewIps.includes(sourceIp)) {
    return true;
  }

  // Check against user whitelist
  for (const entry of whitelist) {
    if (!entry.isActive) continue;

    if (entry.cidrRange) {
      // Check CIDR range
      if (isIpInCidr(sourceIp, entry.cidrRange)) {
        return true;
      }
    } else if (entry.ipAddress === sourceIp) {
      return true;
    }
  }

  return false;
}

/**
 * Check if an IP is within a CIDR range
 */
function isIpInCidr(ip: string, cidr: string): boolean {
  const [range, bits] = cidr.split('/');
  const mask = ~(2 ** (32 - parseInt(bits, 10)) - 1);
  
  const ipNum = ipToNumber(ip);
  const rangeNum = ipToNumber(range);
  
  return (ipNum & mask) === (rangeNum & mask);
}

/**
 * Convert IP address to number
 */
function ipToNumber(ip: string): number {
  return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
}

/**
 * Generate a unique client order ID
 */
export function generateClientOrderId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `TV-${timestamp}-${random}`.toUpperCase();
}
