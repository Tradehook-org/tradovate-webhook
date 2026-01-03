/**
 * Notification Service
 * 
 * Handles user notifications for critical events:
 * - Token refresh failures (2FA required)
 * - Subscription expiration warnings
 * - Trade execution failures
 * - System alerts
 * 
 * Supports multiple channels:
 * - In-app notifications (stored in database)
 * - Email (via external service)
 * - Webhook callbacks (for integrations)
 */

import * as db from '../db';

export type NotificationType = 
  | 'token_refresh_failed'
  | 'subscription_expiring'
  | 'subscription_expired'
  | 'trade_failed'
  | 'account_disconnected'
  | 'system_alert';

export type NotificationPriority = 'low' | 'medium' | 'high' | 'critical';

export interface NotificationPayload {
  userId: number;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  metadata?: Record<string, unknown>;
  actionUrl?: string;
  actionLabel?: string;
}

// In-memory notification queue for batch processing
const notificationQueue: NotificationPayload[] = [];
let processingInterval: NodeJS.Timeout | null = null;

/**
 * Send a notification to a user
 */
export async function sendNotification(payload: NotificationPayload): Promise<void> {
  console.log(`[Notification] ${payload.priority.toUpperCase()}: ${payload.type} for user ${payload.userId}`);
  console.log(`[Notification] Title: ${payload.title}`);
  console.log(`[Notification] Message: ${payload.message}`);
  
  // Store in database for in-app display
  try {
    await storeNotification(payload);
  } catch (error: any) {
    console.error(`[Notification] Failed to store notification:`, error.message);
  }
  
  // For critical notifications, also log to audit
  if (payload.priority === 'critical' || payload.priority === 'high') {
    await logNotificationToAudit(payload);
  }
}

/**
 * Store notification in database
 */
async function storeNotification(payload: NotificationPayload): Promise<void> {
  // Create audit log entry for the notification
  await db.createAuditLog({
    userId: payload.userId,
    eventType: `notification_${payload.type}`,
    description: payload.message,
    metadata: {
      title: payload.title,
      priority: payload.priority,
      actionUrl: payload.actionUrl,
      ...payload.metadata,
    },
    ipAddress: 'system',
  });
}

/**
 * Log critical notifications to audit trail
 */
async function logNotificationToAudit(payload: NotificationPayload): Promise<void> {
  await db.createAuditLog({
    userId: payload.userId,
    eventType: 'critical_notification',
    description: `[${payload.priority.toUpperCase()}] ${payload.title}: ${payload.message}`,
    metadata: payload.metadata,
    ipAddress: 'system',
  });
}

// ============================================================================
// SPECIFIC NOTIFICATION HELPERS
// ============================================================================

/**
 * Notify user that token refresh failed due to 2FA requirement
 */
export async function notifyTokenRefreshFailed(
  userId: number,
  accountName: string,
  reason: string
): Promise<void> {
  await sendNotification({
    userId,
    type: 'token_refresh_failed',
    title: 'Tradovate Connection Requires Attention',
    message: `Your Tradovate account "${accountName}" requires re-authentication. ${reason}. Please reconnect your account to continue automated trading.`,
    priority: 'critical',
    metadata: {
      accountName,
      reason,
      timestamp: new Date().toISOString(),
    },
    actionUrl: '/accounts',
    actionLabel: 'Reconnect Account',
  });
}

/**
 * Notify user that their subscription is expiring soon
 */
export async function notifySubscriptionExpiring(
  userId: number,
  daysRemaining: number,
  expirationDate: Date
): Promise<void> {
  await sendNotification({
    userId,
    type: 'subscription_expiring',
    title: 'Subscription Expiring Soon',
    message: `Your subscription will expire in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} on ${expirationDate.toLocaleDateString()}. Renew now to avoid service interruption.`,
    priority: daysRemaining <= 3 ? 'high' : 'medium',
    metadata: {
      daysRemaining,
      expirationDate: expirationDate.toISOString(),
    },
    actionUrl: '/subscription',
    actionLabel: 'Renew Subscription',
  });
}

/**
 * Notify user that their subscription has expired
 */
export async function notifySubscriptionExpired(userId: number): Promise<void> {
  await sendNotification({
    userId,
    type: 'subscription_expired',
    title: 'Subscription Expired',
    message: 'Your subscription has expired. Automated trading and premium features are now disabled. Subscribe to restore access.',
    priority: 'critical',
    metadata: {
      expiredAt: new Date().toISOString(),
    },
    actionUrl: '/subscription',
    actionLabel: 'Subscribe Now',
  });
}

/**
 * Notify user of a trade execution failure
 */
export async function notifyTradeFailed(
  userId: number,
  symbol: string,
  action: string,
  error: string
): Promise<void> {
  await sendNotification({
    userId,
    type: 'trade_failed',
    title: 'Trade Execution Failed',
    message: `Failed to execute ${action} order for ${symbol}: ${error}`,
    priority: 'high',
    metadata: {
      symbol,
      action,
      error,
      timestamp: new Date().toISOString(),
    },
    actionUrl: '/history',
    actionLabel: 'View Trade History',
  });
}

/**
 * Notify user that their Tradovate account was disconnected
 */
export async function notifyAccountDisconnected(
  userId: number,
  accountName: string,
  reason: string
): Promise<void> {
  await sendNotification({
    userId,
    type: 'account_disconnected',
    title: 'Account Disconnected',
    message: `Your Tradovate account "${accountName}" has been disconnected: ${reason}. Please reconnect to resume trading.`,
    priority: 'high',
    metadata: {
      accountName,
      reason,
      timestamp: new Date().toISOString(),
    },
    actionUrl: '/accounts',
    actionLabel: 'Reconnect Account',
  });
}

/**
 * Send a system alert to a user
 */
export async function notifySystemAlert(
  userId: number,
  title: string,
  message: string,
  priority: NotificationPriority = 'medium'
): Promise<void> {
  await sendNotification({
    userId,
    type: 'system_alert',
    title,
    message,
    priority,
    metadata: {
      timestamp: new Date().toISOString(),
    },
  });
}

// ============================================================================
// BATCH NOTIFICATION PROCESSING
// ============================================================================

/**
 * Queue a notification for batch processing
 */
export function queueNotification(payload: NotificationPayload): void {
  notificationQueue.push(payload);
}

/**
 * Process queued notifications
 */
async function processNotificationQueue(): Promise<void> {
  if (notificationQueue.length === 0) return;
  
  const batch = notificationQueue.splice(0, 10); // Process 10 at a time
  
  for (const notification of batch) {
    try {
      await sendNotification(notification);
    } catch (error: any) {
      console.error(`[Notification] Failed to process queued notification:`, error.message);
    }
  }
}

/**
 * Start the notification queue processor
 */
export function startNotificationProcessor(): void {
  if (processingInterval) return;
  
  processingInterval = setInterval(processNotificationQueue, 5000); // Every 5 seconds
  console.log('[Notification] Queue processor started');
}

/**
 * Stop the notification queue processor
 */
export function stopNotificationProcessor(): void {
  if (processingInterval) {
    clearInterval(processingInterval);
    processingInterval = null;
    console.log('[Notification] Queue processor stopped');
  }
}

// Cleanup on process exit
process.on('SIGTERM', stopNotificationProcessor);
process.on('SIGINT', stopNotificationProcessor);
