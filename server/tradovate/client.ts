/**
 * Tradovate API Client
 * 
 * Handles authentication and trading operations for both Demo and Live environments.
 * Requires API credentials (CID and SEC) generated from Tradovate Trader settings.
 */

import axios, { AxiosInstance } from 'axios';
import { tradovateCircuitBreaker, authCircuitBreaker, CircuitBreakerError } from '../_core/circuitBreaker';

// API Endpoints
const ENDPOINTS = {
  demo: {
    api: 'https://demo.tradovateapi.com/v1',
    ws: 'wss://demo.tradovateapi.com/v1/websocket',
  },
  live: {
    api: 'https://live.tradovateapi.com/v1',
    ws: 'wss://live.tradovateapi.com/v1/websocket',
  },
  marketData: {
    api: 'https://md.tradovateapi.com/v1',
    ws: 'wss://md.tradovateapi.com/v1/websocket',
  },
};

export type Environment = 'demo' | 'live';

export interface TradovateCredentials {
  name: string;           // Tradovate username
  password: string;       // Tradovate API password (NOT login password)
  cid: number;            // Client ID from Tradovate API settings
  sec: string;            // API Secret from Tradovate API settings
  deviceId?: string;      // Optional device ID for session tracking
}

// Internal credentials with app info (used by the client)
interface InternalCredentials {
  name: string;
  password: string;
  appId: string;
  appVersion: string;
  cid: number;
  sec: string;
  deviceId: string;
}

// Default app info (identifies this application)
const APP_INFO = {
  appId: 'TradovateWebhook',
  appVersion: '1.0.0',
};

export interface AccessTokenResponse {
  accessToken: string;
  mdAccessToken: string;
  expirationTime: string;
  userStatus: string;
  userId: number;
  name: string;
  hasLive: boolean;
  outdatedTaC: boolean;
  hasFunded: boolean;
  hasMarketData: boolean;
  outdatedLiquidationPolicy: boolean;
  errorText?: string;
  'p-ticket'?: string; // 2FA ticket
  'p-time'?: number;   // 2FA time
  'p-captcha'?: boolean; // 2FA captcha required
}

export interface TradovateAccount {
  id: number;
  name: string;
  userId: number;
  accountType: string;
  active: boolean;
  clearingHouseId: number;
  riskCategoryId: number;
  autoLiqProfileId: number;
  marginAccountType: string;
  legalStatus: string;
}

export interface PlaceOrderRequest {
  accountSpec?: string;
  accountId: number;
  clOrdId?: string;
  action: 'Buy' | 'Sell';
  symbol: string;
  orderQty: number;
  orderType: 'Market' | 'Limit' | 'Stop' | 'StopLimit' | 'TrailingStop' | 'TrailingStopLimit';
  price?: number;
  stopPrice?: number;
  timeInForce?: 'Day' | 'GTC' | 'IOC' | 'FOK' | 'GTD' | 'OpgLimit' | 'OpgStop';
  isAutomated: boolean;
  text?: string;
}

export interface OrderResponse {
  orderId: number;
  errorText?: string;
}

export interface Position {
  id: number;
  accountId: number;
  contractId: number;
  timestamp: string;
  tradeDate: { year: number; month: number; day: number };
  netPos: number;
  netPrice: number;
  bought: number;
  boughtValue: number;
  sold: number;
  soldValue: number;
  prevPos: number;
  prevPrice: number;
}

export interface CashBalance {
  id: number;
  accountId: number;
  timestamp: string;
  tradeDate: { year: number; month: number; day: number };
  currencyId: number;
  amount: number;
  realizedPnL: number;
  weekRealizedPnL: number;
}

export class TradovateClient {
  private environment: Environment;
  private accessToken: string | null = null;
  private mdAccessToken: string | null = null;
  private tokenExpiry: Date | null = null;
  private client: AxiosInstance;
  private userId: number | null = null;

  constructor(environment: Environment = 'demo') {
    this.environment = environment;
    this.client = axios.create({
      baseURL: ENDPOINTS[environment].api,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
  }

  /**
   * Set the environment (demo or live)
   */
  setEnvironment(environment: Environment): void {
    this.environment = environment;
    this.client = axios.create({
      baseURL: ENDPOINTS[environment].api,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
  }

  /**
   * Authenticate with Tradovate using credentials and API keys
   * 
   * IMPORTANT: Users must generate API credentials in Tradovate Trader:
   * Settings → API Access → Generate API Key
   * 
   * The password should be the dedicated API password, NOT the regular login password.
   * CID and SEC are provided when generating the API key.
   */
  async authenticate(credentials: TradovateCredentials): Promise<AccessTokenResponse> {
    // Wrap authentication with circuit breaker to prevent cascading failures
    return authCircuitBreaker.execute(async () => {
      try {
        // Build internal credentials with app info
        const internalCredentials: InternalCredentials = {
          name: credentials.name,
          password: credentials.password,
          appId: APP_INFO.appId,
          appVersion: APP_INFO.appVersion,
          cid: credentials.cid,
          sec: credentials.sec,
          deviceId: credentials.deviceId || this.generateDeviceId(),
        };

        const response = await this.client.post<AccessTokenResponse>('/auth/accesstokenrequest', internalCredentials);
        
        if (response.data.errorText) {
          throw new Error(response.data.errorText);
        }

        // Check for 2FA requirement
        if (response.data['p-ticket']) {
          return response.data; // Return with p-ticket for 2FA flow
        }

        this.accessToken = response.data.accessToken;
        this.mdAccessToken = response.data.mdAccessToken;
        this.tokenExpiry = new Date(response.data.expirationTime);
        this.userId = response.data.userId;

        // Update client with auth header
        this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;

        return response.data;
      } catch (error: any) {
        if (error.response?.data?.errorText) {
          throw new Error(error.response.data.errorText);
        }
        if (error.response?.data?.['p-ticket']) {
          // 2FA required - return the response for handling
          return error.response.data;
        }
        throw error;
      }
    });
  }

  /**
   * Complete 2FA authentication
   */
  async complete2FA(
    credentials: TradovateCredentials,
    pTicket: string,
    pTime: number,
    captchaCode: string
  ): Promise<AccessTokenResponse> {
    try {
      const response = await this.client.post<AccessTokenResponse>('/auth/accesstokenrequest', {
        name: credentials.name,
        password: credentials.password,
        appId: APP_INFO.appId,
        appVersion: APP_INFO.appVersion,
        cid: credentials.cid,
        sec: credentials.sec,
        deviceId: credentials.deviceId || this.generateDeviceId(),
        'p-ticket': pTicket,
        'p-time': pTime,
        'p-captcha': captchaCode,
      });

      if (response.data.errorText) {
        throw new Error(response.data.errorText);
      }

      this.accessToken = response.data.accessToken;
      this.mdAccessToken = response.data.mdAccessToken;
      this.tokenExpiry = new Date(response.data.expirationTime);
      this.userId = response.data.userId;

      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;

      return response.data;
    } catch (error: any) {
      if (error.response?.data?.errorText) {
        throw new Error(error.response.data.errorText);
      }
      throw error;
    }
  }

  /**
   * Set access token directly (for stored tokens)
   */
  setAccessToken(accessToken: string, mdAccessToken?: string, expiry?: Date): void {
    this.accessToken = accessToken;
    this.mdAccessToken = mdAccessToken || null;
    this.tokenExpiry = expiry || null;
    this.client.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`;
  }

  /**
   * Check if token is expired or about to expire
   */
  isTokenExpired(): boolean {
    if (!this.tokenExpiry) return true;
    // Consider expired if less than 5 minutes remaining
    return new Date() >= new Date(this.tokenExpiry.getTime() - 5 * 60 * 1000);
  }

  /**
   * Get list of accounts
   */
  async getAccounts(): Promise<TradovateAccount[]> {
    this.ensureAuthenticated();
    const response = await this.client.get<TradovateAccount[]>('/account/list');
    return response.data;
  }

  /**
   * Get account by ID
   */
  async getAccount(accountId: number): Promise<TradovateAccount> {
    this.ensureAuthenticated();
    const response = await this.client.get<TradovateAccount>(`/account/item?id=${accountId}`);
    return response.data;
  }

  /**
   * Get positions for an account
   */
  async getPositions(accountId: number): Promise<Position[]> {
    this.ensureAuthenticated();
    const response = await this.client.get<Position[]>(`/position/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Get cash balance for an account
   */
  async getCashBalance(accountId: number): Promise<CashBalance[]> {
    this.ensureAuthenticated();
    const response = await this.client.get<CashBalance[]>(`/cashBalance/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Place an order with retry logic for transient failures
   * @param order - The order to place
   * @param maxRetries - Maximum number of retry attempts (default: 3)
   */
  async placeOrder(order: PlaceOrderRequest, maxRetries: number = 3): Promise<OrderResponse> {
    this.ensureAuthenticated();
    
    // Wrap order placement with circuit breaker
    return tradovateCircuitBreaker.execute(async () => {
      // Ensure isAutomated is set for API orders
      const orderWithAutomated = {
        ...order,
        isAutomated: true,
      };

      let lastError: Error | null = null;
      
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          console.log(`[TradovateClient] Placing order (attempt ${attempt}/${maxRetries})...`);
          
          const response = await this.client.post<OrderResponse>('/order/placeorder', orderWithAutomated);
        
        if (response.data.errorText) {
          // Check if this is a retryable error
          const errorText = response.data.errorText.toLowerCase();
          const isBusinessError = 
            errorText.includes('insufficient') ||
            errorText.includes('invalid') ||
            errorText.includes('rejected') ||
            errorText.includes('not found') ||
            errorText.includes('margin') ||
            errorText.includes('position limit');
          
          if (isBusinessError) {
            // Don't retry business logic errors
            throw new Error(response.data.errorText);
          }
          
          // Transient error - may be retryable
          lastError = new Error(response.data.errorText);
          console.warn(`[TradovateClient] Transient error on attempt ${attempt}: ${response.data.errorText}`);
        } else {
          // Success!
          console.log(`[TradovateClient] Order placed successfully on attempt ${attempt}`);
          return response.data;
        }
      } catch (error: any) {
        // Check if this is a retryable network/server error
        const isRetryable = 
          error.code === 'ECONNRESET' ||
          error.code === 'ETIMEDOUT' ||
          error.code === 'ECONNREFUSED' ||
          error.code === 'ENOTFOUND' ||
          error.response?.status >= 500 ||
          error.response?.status === 429; // Rate limited
        
        // Check for business logic errors in response
        if (error.response?.data?.errorText) {
          const errorText = error.response.data.errorText.toLowerCase();
          const isBusinessError = 
            errorText.includes('insufficient') ||
            errorText.includes('invalid') ||
            errorText.includes('rejected') ||
            errorText.includes('not found') ||
            errorText.includes('margin') ||
            errorText.includes('position limit');
          
          if (isBusinessError) {
            throw new Error(error.response.data.errorText);
          }
        }
        
        if (!isRetryable || attempt === maxRetries) {
          // Not retryable or max retries reached
          if (error.response?.data?.errorText) {
            throw new Error(error.response.data.errorText);
          }
          throw error;
        }
        
        lastError = error;
        console.warn(`[TradovateClient] Retryable error on attempt ${attempt}: ${error.message}`);
      }
      
      // Exponential backoff before retry
      if (attempt < maxRetries) {
        const backoffMs = Math.min(Math.pow(2, attempt) * 100, 2000); // Max 2 seconds
        console.log(`[TradovateClient] Waiting ${backoffMs}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, backoffMs));
      }
    }
    
      // All retries exhausted
      throw lastError || new Error('Max retries exceeded for order placement');
    });
  }

  /**
   * Cancel an order
   */
  async cancelOrder(orderId: number): Promise<{ orderId: number }> {
    this.ensureAuthenticated();
    const response = await this.client.post<{ orderId: number }>('/order/cancelorder', { orderId });
    return response.data;
  }

  /**
   * Modify an order
   */
  async modifyOrder(orderId: number, modifications: Partial<PlaceOrderRequest>): Promise<OrderResponse> {
    this.ensureAuthenticated();
    const response = await this.client.post<OrderResponse>('/order/modifyorder', {
      orderId,
      ...modifications,
    });
    return response.data;
  }

  /**
   * Liquidate position
   */
  async liquidatePosition(accountId: number, contractId: number): Promise<OrderResponse> {
    this.ensureAuthenticated();
    const response = await this.client.post<OrderResponse>('/order/liquidateposition', {
      accountId,
      contractId,
    });
    return response.data;
  }

  /**
   * Get contract by symbol
   */
  async getContract(symbol: string): Promise<any> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/contract/find?name=${symbol}`);
    return response.data;
  }

  /**
   * Search contracts
   */
  async searchContracts(text: string): Promise<any[]> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/contract/suggest?text=${encodeURIComponent(text)}`);
    return response.data;
  }

  /**
   * Get order history
   */
  async getOrderHistory(accountId: number): Promise<any[]> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/order/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Get fills
   */
  async getFills(accountId: number): Promise<any[]> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/fill/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Get orders for an account
   */
  async getOrders(accountId: number): Promise<any[]> {
    this.ensureAuthenticated();
    const response = await this.client.get(`/order/list?accountId=${accountId}`);
    return response.data;
  }

  /**
   * Ensure the client is authenticated
   */
  private ensureAuthenticated(): void {
    if (!this.accessToken) {
      throw new Error('Not authenticated. Please call authenticate() first.');
    }
    if (this.isTokenExpired()) {
      throw new Error('Access token expired. Please re-authenticate.');
    }
  }

  /**
   * Get current access token
   */
  getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get market data access token
   */
  getMdAccessToken(): string | null {
    return this.mdAccessToken;
  }

  /**
   * Get token expiry
   */
  getTokenExpiry(): Date | null {
    return this.tokenExpiry;
  }

  /**
   * Get user ID
   */
  getUserId(): number | null {
    return this.userId;
  }

  /**
   * Get WebSocket URL for the current environment
   */
  getWebSocketUrl(): string {
    return ENDPOINTS[this.environment].ws;
  }

  /**
   * Get market data WebSocket URL
   */
  getMdWebSocketUrl(): string {
    return ENDPOINTS.marketData.ws;
  }

  /**
   * Generate a unique device ID for this session
   */
  private generateDeviceId(): string {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).substring(2, 10);
    return `webhook-${timestamp}-${randomPart}`;
  }
}

/**
 * Create a Tradovate client instance
 */
export function createTradovateClient(environment: Environment = 'demo'): TradovateClient {
  return new TradovateClient(environment);
}
