import { Router } from "express";
import type express from "express";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "./env";
import { upsertUser, getUserByOpenId, getUserById, createTradovateAccount, getTradovateAccountsByUser, createEncryptionKey, getEncryptionKeyById, hasAcceptedTos, acceptTermsOfService } from "../db";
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
// Now includes optional existingUserId for linking accounts
const oauthStates = new Map<string, { environment: string; createdAt: number; existingUserId?: number }>();

// Clean up old states periodically
const oauthStateCleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [state, data] of oauthStates.entries()) {
    if (now - data.createdAt > 10 * 60 * 1000) { // 10 minutes
      oauthStates.delete(state);
    }
  }
}, 60 * 1000);

// Cleanup on process exit
process.on('SIGTERM', () => clearInterval(oauthStateCleanupInterval));
process.on('SIGINT', () => clearInterval(oauthStateCleanupInterval));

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
 * Get user ID from session cookie if logged in
 */
async function getUserIdFromSession(req: express.Request): Promise<number | null> {
  const sessionToken = req.cookies?.app_session_id;
  if (!sessionToken) return null;
  
  const payload = await verifySessionToken(sessionToken);
  if (!payload?.openId) return null;
  
  const user = await getUserByOpenId(payload.openId);
  return user?.id || null;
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
 * 
 * If user is already logged in, this will LINK the new Tradovate account
 * to their existing TradeHook user instead of creating a new user.
 */
router.get("/tradovate/start", async (req, res) => {
  try {
    const environment = (req.query.environment as string) || "demo";
    
    // Check if user is already logged in - if so, we'll link accounts
    const existingUserId = await getUserIdFromSession(req);
    
    if (existingUserId) {
      console.log(`[TradovateOAuth] User ${existingUserId} is linking a new Tradovate account`);
    } else {
      console.log(`[TradovateOAuth] New user starting OAuth flow`);
    }
    
    // Generate a random state for CSRF protection
    const state = generateOAuthState();
    
    // Store the state with environment info AND existing user ID if logged in
    oauthStates.set(state, { 
      environment, 
      createdAt: Date.now(),
      existingUserId: existingUserId || undefined,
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
 * 
 * If existingUserId was stored in state, accounts will be added to that user.
 * Otherwise, a new user will be created or matched by Tradovate userId.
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
    const existingUserId = stateData.existingUserId; // May be undefined for new users

    if (!code) {
      console.error("[TradovateOAuth] No authorization code received");
      return res.redirect("/login?error=no_code");
    }

    console.log(`[TradovateOAuth] Received callback with code, exchanging for token...`);
    if (existingUserId) {
      console.log(`[TradovateOAuth] Will link accounts to existing user ID: ${existingUserId}`);
    }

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
            tradovateUserId = accountsData[0]?.userId;
            userName = userName || accountsData[0]?.name;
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
    console.log(`[TradovateOAuth] Tradovate User: ${userName} (ID: ${tradovateUserId})`);

    // =========================================================================
    // USER RESOLUTION: Link to existing user OR create/find by Tradovate ID
    // =========================================================================
    let user;
    let openId: string;
    
    if (existingUserId) {
      // User is already logged in - link accounts to their existing TradeHook user
      user = await getUserById(existingUserId);
      if (!user) {
        console.error(`[TradovateOAuth] Existing user ${existingUserId} not found`);
        return res.redirect("/login?error=user_not_found");
      }
      openId = user.openId;
      console.log(`[TradovateOAuth] Linking Tradovate accounts to existing user: ${user.name} (ID: ${user.id})`);
    } else {
      // No existing session - create or find user by Tradovate userId
      openId = `tradovate_${tradovateUserId}_${environment}`;
      user = await getUserByOpenId(openId);

      if (!user) {
        // Create new user
        await upsertUser({
          openId,
          name: userName,
          email: `${userName}@tradovate.local`,
          loginMethod: "tradovate_oauth",
        });
        user = await getUserByOpenId(openId);
        console.log(`[TradovateOAuth] Created new user: ${userName}`);
      } else {
        // Update last sign in
        await upsertUser({
          openId,
          lastSignedIn: new Date(),
        });
        console.log(`[TradovateOAuth] Existing user found: ${user.name}`);
      }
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
          console.log(`[TradovateOAuth] Storing account: ${account.name} (ID: ${account.id}) for user ${user.id}`);
          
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

        console.log(`[TradovateOAuth] Successfully stored ${tradovateAccounts.length} accounts for user ${user.id}`);
      } catch (dbError: any) {
        console.error("[TradovateOAuth] Error storing accounts:", dbError);
        // Continue anyway - user can re-connect later
      }
    } else {
      console.log("[TradovateOAuth] No accounts found for this user");
    }

    // Create JWT session token (use the user's openId, not a new one)
    const sessionToken = await createSessionToken({
      openId: user.openId,
      appId: ENV.appId,
      name: user.name,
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

    console.log(`[TradovateOAuth] OAuth login successful for ${user.name}`);

    // Check if user has accepted Terms of Service
    const hasTos = await hasAcceptedTos(user.id);
    
    if (!hasTos) {
      console.log(`[TradovateOAuth] User ${user.name} needs to accept TOS`);
      res.redirect("/terms-of-service");
    } else {
      // Redirect to accounts page to show connected accounts
      res.redirect("/accounts");
    }

  } catch (error: any) {
    console.error("[TradovateOAuth] Callback error:", error);
    // Sanitize error message - don't expose internal details to client
    const safeError = error.message?.includes('2FA') ? 'two_factor_required' 
      : error.message?.includes('credentials') ? 'invalid_credentials'
      : 'connection_error';
    res.redirect(`/login?error=${safeError}`);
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

  try {
    console.log(`[TradovateAuth] Authenticating ${username} with ${environment} environment`);
    
    const response = await fetch(`${baseUrl}/auth/accesstokenrequest`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const data: TradovateAuthResponse = await response.json();
    
    // Check for errors
    if (data.errorText || data.error) {
      return { success: false, error: data.errorText || data.error };
    }

    // Check for device verification required
    if (data["p-ticket"]) {
      return { 
        success: false, 
        error: "Device verification required",
        data: data 
      };
    }

    // Check for captcha required
    if (data["p-captcha"]) {
      return { success: false, error: "Captcha verification required" };
    }

    // Success
    if (data.accessToken) {
      return { success: true, data };
    }

    return { success: false, error: "Unknown authentication error" };
  } catch (error: any) {
    console.error("[TradovateAuth] Authentication error:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Direct login endpoint (for users who prefer username/password)
 * POST /api/auth/tradovate/login
 */
router.post("/tradovate/login", async (req, res) => {
  try {
    const { username, password, environment = "demo", pTicket } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }

    // Check if user is already logged in - if so, we'll link accounts
    const existingUserId = await getUserIdFromSession(req);

    const authResult = await authenticateWithTradovate(
      username,
      password,
      environment,
      undefined,
      pTicket
    );

    if (!authResult.success) {
      // Check if device verification is needed
      if (authResult.data?.["p-ticket"]) {
        return res.status(200).json({
          requiresVerification: true,
          pTicket: authResult.data["p-ticket"],
          pTime: authResult.data["p-time"],
          message: "Please check your email for a verification code",
        });
      }

      return res.status(401).json({ error: authResult.error });
    }

    const tradovateData = authResult.data!;
    const openId = `tradovate_${tradovateData.userId}_${environment}`;
    const userName = tradovateData.name || username;

    // Determine which user to use
    let user;
    if (existingUserId) {
      // Link to existing user
      user = await getUserById(existingUserId);
      console.log(`[TradovateAuth] Linking accounts to existing user: ${user?.name}`);
    } else {
      // Get or create user by Tradovate ID
      user = await getUserByOpenId(openId);
      if (!user) {
        await upsertUser({
          openId,
          name: userName,
          email: `${userName}@tradovate.local`,
          loginMethod: "tradovate_direct",
        });
        user = await getUserByOpenId(openId);
      }
    }

    if (!user) {
      return res.status(500).json({ error: "Failed to create user" });
    }

    // Create session token
    const sessionToken = await createSessionToken({
      openId: user.openId,
      appId: ENV.appId,
      name: user.name,
      tradovateUserId: tradovateData.userId,
      environment,
    });

    // Set session cookie
    res.cookie("app_session_id", sessionToken, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      user: {
        name: user.name,
        userId: tradovateData.userId,
        environment,
      },
    });
  } catch (error: any) {
    console.error("[TradovateAuth] Login error:", error);
    // Sanitize error - don't expose internal details
    const safeMessage = error.message?.includes('2FA') ? 'Two-factor authentication required'
      : error.message?.includes('credentials') ? 'Invalid credentials'
      : error.message?.includes('network') ? 'Connection error - please try again'
      : 'Authentication failed';
    res.status(401).json({ error: safeMessage });
  }
});

/**
 * Logout endpoint
 * POST /api/auth/logout
 */
router.post("/logout", (req, res) => {
  res.clearCookie("app_session_id", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
  });
  res.json({ success: true });
});

/**
 * Get current session info
 * GET /api/auth/session
 */
router.get("/session", async (req, res) => {
  try {
    const sessionToken = req.cookies?.app_session_id;
    
    if (!sessionToken) {
      return res.json({ authenticated: false });
    }

    const payload = await verifySessionToken(sessionToken);
    
    if (!payload) {
      return res.json({ authenticated: false });
    }

    // Get user from database
    const user = await getUserByOpenId(payload.openId);
    
    if (!user) {
      return res.json({ authenticated: false });
    }

    // Get user's Tradovate accounts
    const accounts = await getTradovateAccountsByUser(user.id);

    res.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
        tosAccepted: !!user.tosAcceptedAt,
      },
      tradovate: {
        userId: payload.tradovateUserId,
        environment: payload.environment,
        accountCount: accounts.length,
      },
    });
  } catch (error: any) {
    console.error("[TradovateAuth] Session check error:", error);
    res.json({ authenticated: false });
  }
});

/**
 * Accept Terms of Service
 * POST /api/auth/accept-tos
 */
router.post("/accept-tos", async (req, res) => {
  try {
    const sessionToken = req.cookies?.app_session_id;
    
    if (!sessionToken) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const payload = await verifySessionToken(sessionToken);
    
    if (!payload) {
      return res.status(401).json({ error: "Invalid session" });
    }

    const user = await getUserByOpenId(payload.openId);
    
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    await acceptTermsOfService(user.id, "1.0");

    res.json({ success: true });
  } catch (error: any) {
    console.error("[TradovateAuth] Accept TOS error:", error);
    res.status(500).json({ error: error.message });
  }
});

export function registerTradovateAuthRoutes(app: express.Express) {
  app.use("/api/auth", router);
}
