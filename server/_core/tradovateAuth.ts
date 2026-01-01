import { Router } from "express";
import type express from "express";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "./env";
import { upsertUser, getUserByOpenId, createTradovateAccount, getTradovateAccountsByUser, createEncryptionKey, getEncryptionKeyById, hasAcceptedTos, acceptTermsOfService } from "../db";
import crypto from "crypto";
import { pqEncrypt, generateKyberKeyPair } from "../crypto/pqc";

const router = Router();

// Tradovate API endpoints
const TRADOVATE_DEMO_URL = "https://demo.tradovateapi.com/v1";
const TRADOVATE_LIVE_URL = "https://live.tradovateapi.com/v1";

// OAuth endpoints
const TRADOVATE_OAUTH_URL = "https://trader.tradovate.com/oauth";
const TRADOVATE_DEMO_TOKEN_URL = "https://demo.tradovateapi.com/v1/auth/oauthtoken";
const TRADOVATE_LIVE_TOKEN_URL = "https://live.tradovateapi.com/v1/auth/oauthtoken";

// Your App's OAuth credentials (from environment variables)
const TRADOVATE_CID = process.env.TRADOVATE_CID || "9176";
const TRADOVATE_SECRET = process.env.TRADOVATE_SECRET || "2e11926c-af88-4894-831d-c30cabfed134";

// Redirect URI for OAuth callback
const getRedirectUri = () => {
  const baseUrl = process.env.APP_URL || "https://tradovate-webhook-production.up.railway.app";
  return `${baseUrl}/api/auth/tradovate/callback`;
};

// JWT secret as Uint8Array for jose
const getJwtSecret = () => new TextEncoder().encode(ENV.jwtSecret);

// Store OAuth state temporarily (in production, use Redis or database)
const oauthStates = new Map<string, { environment: string; createdAt: number }>();

// Clean up old states periodically
setInterval(() => {
  const now = Date.now();
  for (const [state, data] of oauthStates.entries()) {
    if (now - data.createdAt > 10 * 60 * 1000) { // 10 minutes
      oauthStates.delete(state);
    }
  }
}, 60 * 1000);

interface TradovateAuthResponse {
  accessToken?: string;
  access_token?: string; // OAuth uses snake_case
  mdAccessToken?: string;
  md_access_token?: string;
  expirationTime?: string;
  expires_in?: number;
  userId?: number;
  user_id?: number;
  name?: string;
  errorText?: string;
  error?: string;
  error_description?: string;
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
  archived?: boolean;
  timestamp?: string;
}

/**
 * Generate a random state for OAuth security
 */
function generateOAuthState(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Generate a consistent device ID for a user
 */
function generateDeviceId(username: string, userAgent?: string): string {
  const data = `${username}-${userAgent || 'tradovate-webhook-platform'}`;
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 64);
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
 * Get user's Tradovate accounts from API
 */
async function getTradovateAccounts(
  accessToken: string,
  environment: "demo" | "live" = "demo"
): Promise<TradovateAccountInfo[]> {
  const baseUrl = environment === "demo" ? TRADOVATE_DEMO_URL : TRADOVATE_LIVE_URL;
  
  try {
    console.log(`[TradovateAuth] Fetching accounts from ${baseUrl}/account/list`);
    const response = await fetch(`${baseUrl}/account/list`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Accept": "application/json",
      },
    });

    if (response.ok) {
      const accounts = await response.json();
      console.log(`[TradovateAuth] Found ${accounts.length} accounts`);
      return accounts;
    }
    console.error(`[TradovateAuth] Failed to fetch accounts: ${response.status}`);
    const errorText = await response.text();
    console.error(`[TradovateAuth] Error response: ${errorText}`);
    return [];
  } catch (error) {
    console.error("[TradovateAuth] Error fetching accounts:", error);
    return [];
  }
}

// ============================================================================
// OAuth Flow Endpoints
// ============================================================================

/**
 * OAuth Start - Redirects user to Tradovate login page
 * GET /api/auth/tradovate/start?environment=demo|live
 */
router.get("/tradovate/start", (req, res) => {
  try {
    const environment = (req.query.environment as string) || "demo";
    
    // Generate a random state for CSRF protection
    const state = generateOAuthState();
    
    // Store the state with environment info
    oauthStates.set(state, { 
      environment, 
      createdAt: Date.now() 
    });

    // Construct the OAuth URL
    const redirectUri = getRedirectUri();
    const authUrl = new URL(TRADOVATE_OAUTH_URL);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("client_id", TRADOVATE_CID);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("state", state);

    console.log(`[TradovateOAuth] Starting OAuth flow for ${environment}`);
    console.log(`[TradovateOAuth] Redirect URI: ${redirectUri}`);
    console.log(`[TradovateOAuth] Auth URL: ${authUrl.toString()}`);

    // Redirect user to Tradovate login
    res.redirect(authUrl.toString());

  } catch (error: any) {
    console.error("[TradovateOAuth] Start error:", error);
    res.redirect("/login?error=oauth_start_failed");
  }
});

/**
 * OAuth Callback - Handles redirect from Tradovate after user login
 * GET /api/auth/tradovate/callback?code=xxx&state=xxx
 */
router.get("/tradovate/callback", async (req, res) => {
  try {
    const { code, state, error, error_description } = req.query;

    // Check for OAuth errors
    if (error) {
      console.error(`[TradovateOAuth] OAuth error: ${error} - ${error_description}`);
      return res.redirect(`/login?error=${encodeURIComponent(error as string)}`);
    }

    // Validate state
    if (!state || !oauthStates.has(state as string)) {
      console.error("[TradovateOAuth] Invalid or expired state");
      return res.redirect("/login?error=invalid_state");
    }

    const stateData = oauthStates.get(state as string)!;
    oauthStates.delete(state as string); // Use state only once

    const environment = stateData.environment as "demo" | "live";

    if (!code) {
      console.error("[TradovateOAuth] No authorization code received");
      return res.redirect("/login?error=no_code");
    }

    console.log(`[TradovateOAuth] Received callback with code, exchanging for token...`);

    // Exchange code for access token
    const tokenUrl = environment === "demo" ? TRADOVATE_DEMO_TOKEN_URL : TRADOVATE_LIVE_TOKEN_URL;
    const redirectUri = getRedirectUri();

    const tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: TRADOVATE_CID,
        client_secret: TRADOVATE_SECRET,
        redirect_uri: redirectUri,
        code: code as string,
      }).toString(),
    });

    const responseText = await tokenResponse.text();
    console.log(`[TradovateOAuth] Token response status: ${tokenResponse.status}`);
    console.log(`[TradovateOAuth] Token response: ${responseText.substring(0, 500)}`);

    let tokenData: TradovateAuthResponse;
    try {
      tokenData = JSON.parse(responseText);
    } catch (parseError) {
      console.error("[TradovateOAuth] Failed to parse token response");
      return res.redirect("/login?error=invalid_response");
    }

    // Check for errors in token response
    if (tokenData.error || tokenData.errorText) {
      const errorMsg = tokenData.error_description || tokenData.errorText || tokenData.error;
      console.error(`[TradovateOAuth] Token error: ${errorMsg}`);
      return res.redirect(`/login?error=${encodeURIComponent(errorMsg || "token_error")}`);
    }

    // Get the access token (handle both camelCase and snake_case)
    const accessToken = tokenData.accessToken || tokenData.access_token;
    const mdAccessToken = tokenData.mdAccessToken || tokenData.md_access_token;
    let tradovateUserId = tokenData.userId || tokenData.user_id;
    let userName = tokenData.name;

    if (!accessToken) {
      console.error("[TradovateOAuth] No access token in response");
      return res.redirect("/login?error=no_token");
    }

    // If userId is not in token response, fetch user info from API
    if (!tradovateUserId) {
      console.log("[TradovateOAuth] No userId in token response, fetching from /me endpoint...");
      const apiUrl = environment === "demo" ? TRADOVATE_DEMO_URL : TRADOVATE_LIVE_URL;
      try {
        const meResponse = await fetch(`${apiUrl}/auth/me`, {
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Accept": "application/json",
          },
        });
        
        if (meResponse.ok) {
          const meData = await meResponse.json();
          console.log("[TradovateOAuth] /me response:", JSON.stringify(meData).substring(0, 500));
          tradovateUserId = meData.userId || meData.id || meData.user_id;
          userName = meData.name || meData.fullName || meData.username;
        } else {
          console.error(`[TradovateOAuth] /me endpoint failed: ${meResponse.status}`);
        }
      } catch (meError) {
        console.error("[TradovateOAuth] Error fetching /me:", meError);
      }
    }

    // If still no userId, try fetching accounts list
    if (!tradovateUserId) {
      console.log("[TradovateOAuth] Still no userId, trying /account/list endpoint...");
      const apiUrl = environment === "demo" ? TRADOVATE_DEMO_URL : TRADOVATE_LIVE_URL;
      try {
        const accountsResponse = await fetch(`${apiUrl}/account/list`, {
          headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Accept": "application/json",
          },
        });
        
        if (accountsResponse.ok) {
          const accountsData = await accountsResponse.json();
          console.log("[TradovateOAuth] /account/list response:", JSON.stringify(accountsData).substring(0, 500));
          if (Array.isArray(accountsData) && accountsData.length > 0) {
            tradovateUserId = accountsData[0].userId;
            userName = userName || accountsData[0].name;
          }
        } else {
          console.error(`[TradovateOAuth] /account/list endpoint failed: ${accountsResponse.status}`);
        }
      } catch (accountsError) {
        console.error("[TradovateOAuth] Error fetching /account/list:", accountsError);
      }
    }

    // Final check for userId
    if (!tradovateUserId) {
      console.error("[TradovateOAuth] Could not determine user ID from any source");
      console.error("[TradovateOAuth] Token data keys:", Object.keys(tokenData));
      return res.redirect("/login?error=no_user_id");
    }

    // Set default username if still not found
    userName = userName || `User_${tradovateUserId}`;

    console.log(`[TradovateOAuth] Successfully obtained access token`);
    console.log(`[TradovateOAuth] User: ${userName} (ID: ${tradovateUserId})`);

    // Create a unique openId based on Tradovate userId
    const openId = `tradovate_${tradovateUserId}_${environment}`;

    // Get or create user in our database
    let user = await getUserByOpenId(openId);

    if (!user) {
      // Create new user
      await upsertUser({
        openId,
        name: userName,
        email: `${userName}@tradovate.local`,
        loginMethod: "tradovate_oauth",
      });
      user = await getUserByOpenId(openId);
    } else {
      // Update last sign in
      await upsertUser({
        openId,
        lastSignedIn: new Date(),
      });
    }

    if (!user) {
      console.error("[TradovateOAuth] Failed to create/get user");
      return res.redirect("/login?error=user_creation_failed");
    }

    console.log(`[TradovateOAuth] User ID in our system: ${user.id}`);

    // Fetch Tradovate accounts
    const tradovateAccounts = await getTradovateAccounts(accessToken, environment);
    console.log(`[TradovateOAuth] Fetched ${tradovateAccounts.length} Tradovate accounts`);

    // Calculate token expiration
    const expiresIn = tokenData.expires_in || 3600; // Default 1 hour
    const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);

    // Store each account in the database
    if (tradovateAccounts.length > 0) {
      try {
        // Generate encryption key for this user's tokens
        const keyPair = generateKyberKeyPair();
        const publicKey = keyPair.publicKey;
        const privateKey = keyPair.secretKey;
        const keyId = crypto.randomBytes(16).toString('hex');
        
        // Store the encryption key
        await createEncryptionKey({
          keyId,
          userId: user.id,
          publicKey: JSON.stringify(publicKey),
          privateKey: JSON.stringify(privateKey),
          algorithm: 'kyber768',
          isActive: true,
        });

        // Encrypt the access tokens
        const encryptedAccessToken = JSON.stringify(pqEncrypt(accessToken, publicKey));
        const encryptedMdAccessToken = mdAccessToken ? JSON.stringify(pqEncrypt(mdAccessToken, publicKey)) : null;

        for (const account of tradovateAccounts) {
          console.log(`[TradovateOAuth] Storing account: ${account.name} (ID: ${account.id})`);
          
          await createTradovateAccount({
            userId: user.id,
            tradovateUserId: tradovateUserId,
            tradovateAccountId: account.id,
            accountName: account.name,
            accountSpec: account.name,
            environment: environment,
            encryptedAccessToken,
            encryptedMdAccessToken,
            tokenExpiresAt,
            encryptionKeyId: keyId,
            isActive: true,
            connectionStatus: 'connected',
            lastConnected: new Date(),
          });
        }

        console.log(`[TradovateOAuth] Successfully stored ${tradovateAccounts.length} accounts`);
      } catch (dbError: any) {
        console.error("[TradovateOAuth] Error storing accounts:", dbError);
        // Continue anyway - user can re-connect later
      }
    } else {
      console.log("[TradovateOAuth] No accounts found for this user");
    }

    // Create JWT session token
    const sessionToken = await createSessionToken({
      openId,
      appId: ENV.appId,
      name: userName,
      tradovateUserId,
      environment,
    });

    // Set session cookie with proper options
    res.cookie("app_session_id", sessionToken, {
      httpOnly: true,
      secure: true, // Always secure for production
      sameSite: "lax", // Use lax for same-site navigation
      path: "/", // Ensure cookie is available on all paths
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    console.log(`[TradovateOAuth] OAuth login successful for ${userName}`);

    // Check if user has accepted Terms of Service
    const hasTos = await hasAcceptedTos(user.id);
    
    if (!hasTos) {
      console.log(`[TradovateOAuth] User ${userName} needs to accept TOS`);
      res.redirect("/terms-of-service");
    } else {
      // Redirect to accounts page to show connected accounts
      res.redirect("/accounts");
    }

  } catch (error: any) {
    console.error("[TradovateOAuth] Callback error:", error);
    res.redirect(`/login?error=${encodeURIComponent(error.message || "callback_error")}`);
  }
});

// ============================================================================
// Direct Login Endpoints (kept for backward compatibility)
// ============================================================================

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

    console.log(`[TradovateAuth] Response status: ${response.status}`);
    
    const responseText = await response.text();
    console.log(`[TradovateAuth] Response body (first 500 chars): ${responseText.substring(0, 500)}`);

    let data: TradovateAuthResponse;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error(`[TradovateAuth] Failed to parse response as JSON`);
      return { 
        success: false, 
        error: `Server returned non-JSON response (status ${response.status}).` 
      };
    }

    if (data.accessToken) {
      console.log(`[TradovateAuth] Authentication successful for ${username}`);
      return { success: true, data };
    } else if (data.errorText) {
      console.log(`[TradovateAuth] Authentication error: ${data.errorText}`);
      return { success: false, error: data.errorText };
    } else if (data["p-ticket"]) {
      console.log(`[TradovateAuth] Device verification required for ${username}`);
      return { 
        success: false, 
        error: `Device verification required. Please check your email.`,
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
 * Direct Login endpoint - authenticates user with Tradovate (backward compatibility)
 */
router.post("/login", async (req, res) => {
  try {
    const { username, password, environment = "demo" } = req.body;

    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        error: "Username and password are required" 
      });
    }

    const authResult = await authenticateWithTradovate(
      username, 
      password, 
      environment as "demo" | "live"
    );

    if (!authResult.success) {
      return res.status(401).json({ 
        success: false, 
        error: authResult.error 
      });
    }

    const tradovateData = authResult.data!;
    const openId = `tradovate_${tradovateData.userId}_${environment}`;
    const userName = tradovateData.name || username;

    // Get or create user
    let user = await getUserByOpenId(openId);
    if (!user) {
      await upsertUser({
        openId,
        name: userName,
        email: `${userName}@tradovate.local`,
        loginMethod: "tradovate_direct",
      });
      user = await getUserByOpenId(openId);
    }

    // Create session token
    const sessionToken = await createSessionToken({
      openId,
      appId: ENV.appId,
      name: userName,
      tradovateUserId: tradovateData.userId,
      environment,
    });

    // Set cookie with proper options
    res.cookie("app_session_id", sessionToken, {
      httpOnly: true,
      secure: true, // Always secure for production
      sameSite: "lax", // Use lax for same-site navigation
      path: "/", // Ensure cookie is available on all paths
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      success: true,
      user: {
        name: userName,
        userId: tradovateData.userId,
        environment,
      },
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
 * Logout endpoint
 */
router.post("/logout", (req, res) => {
  res.clearCookie("app_session_id");
  return res.json({ success: true });
});

/**
 * Get current session
 */
router.get("/session", async (req, res) => {
  try {
    const token = req.cookies?.app_session_id;
    if (!token) {
      return res.json({ authenticated: false });
    }

    const payload = await verifySessionToken(token);
    if (!payload) {
      return res.json({ authenticated: false });
    }

    const user = await getUserByOpenId(payload.openId as string);
    if (!user) {
      return res.json({ authenticated: false });
    }

    return res.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        openId: user.openId,
        environment: payload.environment,
      },
    });
  } catch (error) {
    return res.json({ authenticated: false });
  }
});

/**
 * Accept Terms of Service
 */
router.post("/accept-tos", async (req, res) => {
  try {
    const token = req.cookies?.app_session_id;
    if (!token) {
      return res.status(401).json({ success: false, error: "Not authenticated" });
    }

    const payload = await verifySessionToken(token);
    if (!payload) {
      return res.status(401).json({ success: false, error: "Invalid session" });
    }

    const user = await getUserByOpenId(payload.openId as string);
    if (!user) {
      return res.status(401).json({ success: false, error: "User not found" });
    }

    // Accept TOS
    await acceptTermsOfService(user.id, "1.0");
    console.log(`[TradovateAuth] User ${user.name} accepted TOS`);

    return res.json({ success: true });
  } catch (error: any) {
    console.error("[TradovateAuth] Accept TOS error:", error);
    return res.status(500).json({ success: false, error: "Failed to accept TOS" });
  }
});

/**
 * Check if user has accepted TOS
 */
router.get("/tos-status", async (req, res) => {
  try {
    const token = req.cookies?.app_session_id;
    if (!token) {
      return res.json({ accepted: false, authenticated: false });
    }

    const payload = await verifySessionToken(token);
    if (!payload) {
      return res.json({ accepted: false, authenticated: false });
    }

    const user = await getUserByOpenId(payload.openId as string);
    if (!user) {
      return res.json({ accepted: false, authenticated: false });
    }

    const hasTos = await hasAcceptedTos(user.id);
    return res.json({ accepted: hasTos, authenticated: true });
  } catch (error) {
    return res.json({ accepted: false, authenticated: false });
  }
});

/**
 * Register Tradovate auth routes with Express app
 */
export function registerTradovateAuthRoutes(app: express.Application) {
  app.use("/api/auth", router);
}

export default router;
export { authenticateWithTradovate, getTradovateAccounts };
