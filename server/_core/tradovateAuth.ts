import { Router } from "express";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "./env";
import { upsertUser, getUserByOpenId } from "../db";
import crypto from "crypto";

const router = Router();

// Tradovate API endpoints
const TRADOVATE_DEMO_URL = "https://demo.tradovateapi.com/v1";
const TRADOVATE_LIVE_URL = "https://live.tradovateapi.com/v1";

// Your App's API credentials (from environment variables)
const TRADOVATE_CID = process.env.TRADOVATE_CID || "9176";
const TRADOVATE_SECRET = process.env.TRADOVATE_SECRET || "2e11926c-af88-4894-831d-c30cabfed134";

// JWT secret as Uint8Array for jose
const getJwtSecret = () => new TextEncoder().encode(ENV.jwtSecret);

interface TradovateAuthResponse {
  accessToken?: string;
  mdAccessToken?: string;
  expirationTime?: string;
  userId?: number;
  name?: string;
  errorText?: string;
  "p-ticket"?: string;
  "p-time"?: number;
  "p-captcha"?: boolean;
}

interface TradovateAccountInfo {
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
  archived: boolean;
  timestamp: string;
}

/**
 * Generate a consistent device ID for a user
 * This should be unique per user/device combination
 */
function generateDeviceId(username: string, userAgent?: string): string {
  const data = `${username}-${userAgent || 'tradovate-webhook-platform'}`;
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 64);
}

/**
 * Authenticate with Tradovate API using user's credentials and app's CID/Secret
 */
async function authenticateWithTradovate(
  username: string,
  password: string,
  environment: "demo" | "live" = "demo",
  deviceId?: string,
  pTicket?: string
): Promise<{ success: boolean; data?: TradovateAuthResponse; error?: string }> {
  const baseUrl = environment === "demo" ? TRADOVATE_DEMO_URL : TRADOVATE_LIVE_URL;
  
  // Generate a device ID if not provided
  const finalDeviceId = deviceId || generateDeviceId(username);
  
  const requestBody: Record<string, any> = {
    name: username,
    password: password,
    appId: "Tradovate Webhook Platform",
    appVersion: "1.0.0",
    cid: parseInt(TRADOVATE_CID),
    sec: TRADOVATE_SECRET,
    deviceId: finalDeviceId,
  };

  // Include p-ticket if provided (for device verification retry)
  if (pTicket) {
    requestBody["p-ticket"] = pTicket;
  }

  console.log(`[TradovateAuth] Authenticating with ${baseUrl}/auth/accesstokenrequest`);
  console.log(`[TradovateAuth] CID: ${TRADOVATE_CID}, DeviceId: ${finalDeviceId.substring(0, 8)}...`);

  try {
    const response = await fetch(`${baseUrl}/auth/accesstokenrequest`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    // Log response status
    console.log(`[TradovateAuth] Response status: ${response.status}`);
    
    // Get raw response text first to handle non-JSON responses
    const responseText = await response.text();
    console.log(`[TradovateAuth] Response body (first 500 chars): ${responseText.substring(0, 500)}`);

    // Try to parse as JSON
    let data: TradovateAuthResponse;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error(`[TradovateAuth] Failed to parse response as JSON`);
      return { 
        success: false, 
        error: `Server returned non-JSON response (status ${response.status}). This may indicate the API endpoint is incorrect or unavailable.` 
      };
    }

    if (data.accessToken) {
      console.log(`[TradovateAuth] Authentication successful for ${username}`);
      return { success: true, data };
    } else if (data.errorText) {
      console.log(`[TradovateAuth] Authentication error: ${data.errorText}`);
      return { success: false, error: data.errorText };
    } else if (data["p-ticket"]) {
      // Device verification required - user needs to check email
      console.log(`[TradovateAuth] Device verification required for ${username}`);
      return { 
        success: false, 
        error: `Device verification required. Please check your email for a verification code. Wait ${data["p-time"] || 0} seconds before retrying.`,
        data 
      };
    } else {
      console.log(`[TradovateAuth] Unknown response format:`, data);
      return { success: false, error: "Authentication failed - unexpected response format" };
    }
  } catch (error: any) {
    console.error("[TradovateAuth] Network error:", error);
    return { success: false, error: `Network error: ${error.message || "Unable to connect to Tradovate"}` };
  }
}

/**
 * Get user's Tradovate accounts
 */
async function getTradovateAccounts(
  accessToken: string,
  environment: "demo" | "live" = "demo"
): Promise<TradovateAccountInfo[]> {
  const baseUrl = environment === "demo" ? TRADOVATE_DEMO_URL : TRADOVATE_LIVE_URL;
  
  try {
    const response = await fetch(`${baseUrl}/account/list`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Accept": "application/json",
      },
    });

    if (response.ok) {
      return await response.json();
    }
    console.error(`[TradovateAuth] Failed to fetch accounts: ${response.status}`);
    return [];
  } catch (error) {
    console.error("[TradovateAuth] Error fetching accounts:", error);
    return [];
  }
}

/**
 * Create a signed JWT token using jose
 */
async function createSessionToken(payload: Record<string, any>): Promise<string> {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
  return token;
}

/**
 * Verify a JWT token using jose
 */
async function verifySessionToken(token: string): Promise<Record<string, any> | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as Record<string, any>;
  } catch {
    return null;
  }
}

/**
 * Login endpoint - authenticates user with Tradovate
 */
router.post("/login", async (req, res) => {
  try {
    const { username, password, environment = "demo", deviceId, pTicket } = req.body;

    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        error: "Username and password are required" 
      });
    }

    console.log(`[TradovateAuth] Attempting login for user: ${username} (${environment})`);

    // Generate device ID from username and user agent
    const userAgent = req.headers['user-agent'];
    const finalDeviceId = deviceId || generateDeviceId(username, userAgent);

    // Authenticate with Tradovate
    const authResult = await authenticateWithTradovate(username, password, environment, finalDeviceId, pTicket);

    if (!authResult.success || !authResult.data?.accessToken) {
      console.log(`[TradovateAuth] Login failed for ${username}: ${authResult.error}`);
      return res.status(401).json({ 
        success: false, 
        error: authResult.error || "Invalid credentials",
        needsVerification: authResult.data?.["p-ticket"] ? true : false,
        pTicket: authResult.data?.["p-ticket"],
        pTime: authResult.data?.["p-time"],
        deviceId: finalDeviceId, // Return device ID for retry
      });
    }

    const tradovateData = authResult.data;
    
    // Get user's accounts from Tradovate
    const accounts = await getTradovateAccounts(tradovateData.accessToken!, environment);
    
    // Create a unique openId based on Tradovate userId
    const openId = `tradovate_${tradovateData.userId}_${environment}`;
    
    // Get or create user in our database
    let user = await getUserByOpenId(openId);
    
    if (!user) {
      // Create new user
      await upsertUser({
        openId,
        name: tradovateData.name || username,
        email: `${username}@tradovate.local`,
        loginMethod: "tradovate",
      });
      user = await getUserByOpenId(openId);
    } else {
      // Update last sign in
      await upsertUser({
        openId,
        lastSignedIn: new Date(),
      });
    }

    // Create JWT session token
    const sessionToken = await createSessionToken({
      openId,
      appId: ENV.appId,
      name: tradovateData.name || username,
      tradovateUserId: tradovateData.userId,
      environment,
      deviceId: finalDeviceId,
    });

    // Set session cookie
    res.cookie("app_session_id", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "none",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    console.log(`[TradovateAuth] Login successful for ${username}`);

    return res.json({
      success: true,
      message: "Login successful",
      user: {
        id: user?.id,
        name: tradovateData.name || username,
        tradovateUserId: tradovateData.userId,
        environment,
        accounts: accounts.map(acc => ({
          id: acc.id,
          name: acc.name,
          accountType: acc.accountType,
          active: acc.active,
        })),
      },
      // Include tokens for client-side use if needed
      accessToken: tradovateData.accessToken,
      mdAccessToken: tradovateData.mdAccessToken,
      expirationTime: tradovateData.expirationTime,
    });

  } catch (error: any) {
    console.error("[TradovateAuth] Login error:", error);
    return res.status(500).json({ 
      success: false, 
      error: "Internal server error" 
    });
  }
});

/**
 * Device verification endpoint - for when Tradovate requires email verification
 */
router.post("/verify-device", async (req, res) => {
  try {
    const { username, password, verificationCode, pTicket, deviceId, environment = "demo" } = req.body;

    if (!username || !password || !pTicket) {
      return res.status(400).json({ 
        success: false, 
        error: "Username, password, and verification ticket are required" 
      });
    }

    console.log(`[TradovateAuth] Device verification for ${username}`);

    // Use the same device ID that was used in the original request
    const authResult = await authenticateWithTradovate(username, password, environment, deviceId, pTicket);

    if (authResult.success && authResult.data?.accessToken) {
      const data = authResult.data;
      
      // Success - create session same as login
      const openId = `tradovate_${data.userId}_${environment}`;
      
      await upsertUser({
        openId,
        name: data.name || username,
        email: `${username}@tradovate.local`,
        loginMethod: "tradovate",
      });

      const sessionToken = await createSessionToken({
        openId,
        appId: ENV.appId,
        name: data.name || username,
        tradovateUserId: data.userId,
        environment,
        deviceId,
      });

      res.cookie("app_session_id", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "none",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return res.json({
        success: true,
        message: "Verification successful",
        accessToken: data.accessToken,
      });
    } else {
      return res.status(401).json({ 
        success: false, 
        error: authResult.error || "Verification failed" 
      });
    }

  } catch (error: any) {
    console.error("[TradovateAuth] Verification error:", error);
    return res.status(500).json({ 
      success: false, 
      error: "Internal server error" 
    });
  }
});

/**
 * Logout endpoint
 */
router.post("/logout", (req, res) => {
  res.clearCookie("app_session_id");
  return res.json({ success: true, message: "Logged out successfully" });
});

/**
 * Check session endpoint
 */
router.get("/session", async (req, res) => {
  try {
    const token = req.cookies?.app_session_id;
    
    if (!token) {
      return res.json({ authenticated: false });
    }

    const decoded = await verifySessionToken(token);
    
    if (!decoded) {
      return res.json({ authenticated: false });
    }
    
    const user = await getUserByOpenId(decoded.openId as string);
    
    if (!user) {
      return res.json({ authenticated: false });
    }

    return res.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        openId: user.openId,
        tradovateUserId: decoded.tradovateUserId,
        environment: decoded.environment,
      },
    });

  } catch (error) {
    return res.json({ authenticated: false });
  }
});

export function registerTradovateAuthRoutes(app: Router) {
  app.use("/api/auth", router);
}

export { authenticateWithTradovate, getTradovateAccounts };
