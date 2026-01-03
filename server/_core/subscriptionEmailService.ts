/**
 * Subscription Email Service
 * 
 * Handles all subscription-related email communications:
 * - Welcome emails
 * - Renewal reminders (7 days, 3 days, 1 day before)
 * - Payment success/failure notifications
 * - Subscription cancellation confirmations
 * - Admin broadcasts
 * 
 * Uses Nodemailer for email delivery.
 * Configure SMTP settings via environment variables.
 */

import nodemailer from 'nodemailer';
import { getDb } from '../db';
import { users, subscriptions } from '../../drizzle/schema';
import { eq, and, lte, gte, sql } from 'drizzle-orm';
import { logger } from './logger';

// Email configuration from environment
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587');
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@tradehook.org';
const FROM_NAME = process.env.FROM_NAME || 'TradeHook';
const BASE_URL = process.env.APP_URL || 'https://tradehook.org';

// Create transporter (lazy initialization)
let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!SMTP_USER || !SMTP_PASS) {
    logger.warn('SMTP credentials not configured - emails will not be sent');
    return null;
  }
  
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
  }
  
  return transporter;
}

/**
 * Get the user's preferred email address
 */
export async function getUserEmail(userId: number): Promise<string | null> {
  const database = await getDb();
  if (!database) return null;
  
  const result = await database.select({
    email: users.email,
    personalEmail: users.personalEmail,
    personalEmailVerified: users.personalEmailVerified,
  }).from(users).where(eq(users.id, userId)).limit(1);
  
  if (!result.length) return null;
  const user = result[0];
  
  // Use personal email if verified, otherwise fall back to OAuth email
  if (user.personalEmail && user.personalEmailVerified) {
    return user.personalEmail;
  }
  return user.email || null;
}

/**
 * Send an email
 */
async function sendEmail(
  to: string,
  subject: string,
  htmlContent: string,
  textContent: string
): Promise<boolean> {
  const transport = getTransporter();
  if (!transport) {
    logger.info('Email not sent - SMTP not configured', { to, subject });
    return false;
  }
  
  try {
    await transport.sendMail({
      from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
      to,
      subject,
      text: textContent,
      html: htmlContent,
    });
    
    logger.info('Email sent successfully', { to, subject });
    return true;
  } catch (error) {
    logger.error('Failed to send email', { to, subject, error: String(error) });
    return false;
  }
}

/**
 * Send welcome email to new subscriber
 */
export async function sendWelcomeEmail(userId: number, planName: string): Promise<boolean> {
  const email = await getUserEmail(userId);
  if (!email) return false;
  
  const database = await getDb();
  if (!database) return false;
  
  const result = await database.select({ name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
  const userName = result[0]?.name || 'Trader';
  
  const subject = `Welcome to TradeHook ${planName}!`;
  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">Welcome to TradeHook!</h1>
      </div>
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <p>Hi ${userName},</p>
        <p>Thank you for subscribing to <strong>TradeHook ${planName}</strong>! Your account is now fully activated.</p>
        <h3>Quick Start Guide:</h3>
        <ol>
          <li>Connect your Tradovate or NinjaTrader account</li>
          <li>Create a webhook for your TradingView alerts</li>
          <li>Start automated trading!</li>
        </ol>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${BASE_URL}/dashboard" style="background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">Go to Dashboard</a>
        </div>
        <p>Happy trading!<br>The TradeHook Team</p>
      </div>
    </body>
    </html>
  `;
  const text = `Welcome to TradeHook ${planName}!\n\nHi ${userName},\n\nThank you for subscribing! Your account is now fully activated.\n\nGo to Dashboard: ${BASE_URL}/dashboard\n\nHappy trading!\nThe TradeHook Team`;
  
  return sendEmail(email, subject, html, text);
}

/**
 * Send renewal reminder email
 */
export async function sendRenewalReminderEmail(userId: number, daysUntilRenewal: number, renewalDate: Date, amount: number): Promise<boolean> {
  const email = await getUserEmail(userId);
  if (!email) return false;
  
  const database = await getDb();
  if (!database) return false;
  
  const result = await database.select({ name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
  const userName = result[0]?.name || 'Trader';
  const formattedDate = renewalDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const formattedAmount = (amount / 100).toFixed(2);
  
  const subject = `Your TradeHook subscription renews in ${daysUntilRenewal} day${daysUntilRenewal > 1 ? 's' : ''}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #10b981; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">Subscription Renewal Reminder</h1>
      </div>
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <p>Hi ${userName},</p>
        <p>Your <strong>TradeHook Pro</strong> subscription will automatically renew in <strong>${daysUntilRenewal} day${daysUntilRenewal > 1 ? 's' : ''}</strong>.</p>
        <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #10b981;">
          <p style="margin: 0;"><strong>Renewal Date:</strong> ${formattedDate}</p>
          <p style="margin: 10px 0 0 0;"><strong>Amount:</strong> $${formattedAmount}</p>
        </div>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${BASE_URL}/subscription" style="background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">Manage Subscription</a>
        </div>
        <p>Best,<br>The TradeHook Team</p>
      </div>
    </body>
    </html>
  `;
  const text = `Subscription Renewal Reminder\n\nHi ${userName},\n\nYour TradeHook Pro subscription will renew in ${daysUntilRenewal} day(s).\n\nRenewal Date: ${formattedDate}\nAmount: $${formattedAmount}\n\nManage subscription: ${BASE_URL}/subscription\n\nBest,\nThe TradeHook Team`;
  
  return sendEmail(email, subject, html, text);
}

/**
 * Send cancellation confirmation email
 */
export async function sendCancellationEmail(userId: number, endDate: Date): Promise<boolean> {
  const email = await getUserEmail(userId);
  if (!email) return false;
  
  const database = await getDb();
  if (!database) return false;
  
  const result = await database.select({ name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
  const userName = result[0]?.name || 'Trader';
  const formattedDate = endDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  
  const subject = 'Your TradeHook subscription has been canceled';
  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #6b7280; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">Subscription Canceled</h1>
      </div>
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <p>Hi ${userName},</p>
        <p>Your TradeHook Pro subscription has been canceled.</p>
        <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #6b7280;">
          <p style="margin: 0;"><strong>Access Until:</strong> ${formattedDate}</p>
        </div>
        <p>You can resubscribe anytime from your dashboard.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${BASE_URL}/subscription" style="background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">Resubscribe</a>
        </div>
        <p>Best,<br>The TradeHook Team</p>
      </div>
    </body>
    </html>
  `;
  const text = `Subscription Canceled\n\nHi ${userName},\n\nYour TradeHook Pro subscription has been canceled.\n\nAccess Until: ${formattedDate}\n\nResubscribe: ${BASE_URL}/subscription\n\nBest,\nThe TradeHook Team`;
  
  return sendEmail(email, subject, html, text);
}

/**
 * Subscription Email Service Class for admin broadcasts
 */
class SubscriptionEmailService {
  /**
   * Send admin broadcast to all active subscribers
   */
  async sendAdminBroadcast(
    subject: string,
    htmlContent: string,
    textContent: string,
    targetUserIds?: number[]
  ): Promise<{ sent: number; failed: number }> {
    const db = await getDb();
    if (!db) return { sent: 0, failed: 0 };
    
    let userList;
    
    if (targetUserIds && targetUserIds.length > 0) {
      userList = await db
        .select({ id: users.id, email: users.email, personalEmail: users.personalEmail })
        .from(users)
        .where(sql`${users.id} IN (${sql.raw(targetUserIds.join(','))})`)
        .limit(1000);
    } else {
      userList = await db
        .select({ id: users.id, email: users.email, personalEmail: users.personalEmail })
        .from(users)
        .leftJoin(subscriptions, eq(users.id, subscriptions.userId))
        .where(sql`${users.isLifetimeWhitelisted} = TRUE OR ${subscriptions.status} = 'active'`)
        .limit(1000);
    }
    
    let sent = 0;
    let failed = 0;
    
    for (const user of userList) {
      const email = user.personalEmail || user.email;
      if (!email) {
        failed++;
        continue;
      }
      
      const success = await sendEmail(email, subject, htmlContent, textContent);
      if (success) sent++;
      else failed++;
      
      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    logger.info('Admin broadcast completed', { sent, failed, subject });
    return { sent, failed };
  }
}

export const subscriptionEmailService = new SubscriptionEmailService();
