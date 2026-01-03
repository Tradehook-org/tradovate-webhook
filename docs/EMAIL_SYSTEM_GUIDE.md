# TradeHook Email System & Admin Hub Guide

This document provides step-by-step instructions for the email notification system and admin hub functionality.

## Table of Contents

1. [Overview](#overview)
2. [Email System Setup](#email-system-setup)
3. [Admin Hub Usage](#admin-hub-usage)
4. [Whitelist Management](#whitelist-management)
5. [Email Notifications](#email-notifications)
6. [Troubleshooting](#troubleshooting)

---

## Overview

The TradeHook email system provides:

- **Personal Email Management**: Users can set a personal email separate from their Tradovate account email
- **Subscription Notifications**: Automated emails for renewals, expirations, and welcome messages
- **Admin Broadcasts**: Send announcements to all active subscribers
- **Lifetime Whitelist**: Grant free lifetime access to specific users

---

## Email System Setup

### Step 1: Configure SMTP Settings

Add these environment variables to your Railway deployment:

```env
# SMTP Configuration (Gmail example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Email Sender Info
FROM_EMAIL=noreply@tradehook.org
FROM_NAME=TradeHook
APP_URL=https://tradehook.org
```

### Step 2: Gmail App Password Setup (Recommended)

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Factor Authentication if not already enabled
3. Go to "App passwords" under "Signing in to Google"
4. Generate a new app password for "Mail"
5. Use this password as `SMTP_PASS`

### Step 3: Alternative Email Providers

**SendGrid:**
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your-sendgrid-api-key
```

**Mailgun:**
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@your-domain.mailgun.org
SMTP_PASS=your-mailgun-password
```

---

## Admin Hub Usage

### Accessing the Admin Hub

1. Navigate to `https://tradehook.org/admin`
2. You must be logged in with an admin account
3. Your account must have `role: 'admin'` in the database

### Setting Up Admin Access

To make yourself an admin, run this SQL query:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```

Or use the Railway MySQL console.

### Admin Hub Features

#### Dashboard Statistics
- **Total Users**: All registered users
- **Active Subscriptions**: Users with active paid subscriptions
- **Whitelisted Users**: Users with lifetime free access
- **Recent Signups**: New users in the last 7 days

#### User Management Tab
- Search users by email or name
- View subscription status
- Grant/revoke subscriptions
- Add/remove from whitelist

#### Whitelist Tab
- Add new emails to whitelist
- View currently whitelisted users
- Remove users from whitelist

#### Broadcast Tab
- Send email announcements to all subscribers
- Preview before sending
- Track sent/failed counts

---

## Whitelist Management

### How Whitelist Works

1. **Existing Users**: If the user already has an account, they're immediately granted lifetime access
2. **Future Users**: If the email isn't registered yet, a placeholder is created. When they sign up, they automatically get lifetime access
3. **Subscription Check**: The `hasActiveSubscription()` function checks whitelist status first, so whitelisted users bypass payment

### Adding Users to Whitelist

**Via Admin Hub:**
1. Go to `/admin` → Whitelist tab
2. Enter the email address
3. Enter a reason (e.g., "Founding partner")
4. Click "Add to Whitelist"

**Via Database:**
```sql
-- For existing user
UPDATE users 
SET isLifetimeWhitelisted = TRUE, 
    whitelistedAt = NOW(), 
    whitelistedReason = 'Founding partner'
WHERE email = 'user@example.com';

-- For future user (placeholder)
INSERT INTO users (openId, email, isLifetimeWhitelisted, whitelistedAt, whitelistedReason)
VALUES ('whitelist_user@example.com', 'user@example.com', TRUE, NOW(), 'Founding partner');
```

**Via Seed Script:**
```bash
npx ts-node scripts/seed-whitelist.ts
```

### Pre-Configured Whitelist

The following emails are configured for lifetime access:

| Email | Reason |
|-------|--------|
| mtmglobalsolutionsllc@gmail.com | Founding partner |
| popstradesfutures@gmail.com | Founding partner |
| toshtradesfutures@gmail.com | Founding partner |
| kriztradesfutures@Gmail.com | Founding partner |
| pilottradesfutures@gmail.com | Founding partner |
| bradmlawrence@gmail.com | Founding partner |

---

## Email Notifications

### Automatic Emails

| Event | When Sent | Can Disable? |
|-------|-----------|--------------|
| Welcome | After subscription starts | No |
| Renewal Reminder (7 days) | 7 days before renewal | Yes |
| Renewal Reminder (3 days) | 3 days before renewal | Yes |
| Renewal Reminder (1 day) | 1 day before renewal | Yes |
| Cancellation Confirmation | When subscription canceled | No |

### Email Templates

All emails use responsive HTML templates with:
- TradeHook branding
- Clear call-to-action buttons
- Plain text fallback
- Mobile-friendly design

### Setting Up Automated Reminders

To enable automated renewal reminders, set up a cron job:

```bash
# Add to crontab (runs daily at 9 AM)
0 9 * * * curl -X POST https://tradehook.org/api/cron/process-reminders
```

Or use Railway's cron feature.

---

## Troubleshooting

### Emails Not Sending

1. **Check SMTP credentials**: Verify `SMTP_USER` and `SMTP_PASS` are correct
2. **Check logs**: Look for "SMTP credentials not configured" in Railway logs
3. **Test connection**: Try sending a test email via the admin broadcast feature

### Admin Hub Access Denied

1. Verify you're logged in
2. Check your user role in the database:
   ```sql
   SELECT id, email, role FROM users WHERE email = 'your-email@example.com';
   ```
3. Update role if needed:
   ```sql
   UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
   ```

### Whitelist Not Working

1. Check if user exists:
   ```sql
   SELECT * FROM users WHERE email = 'user@example.com';
   ```
2. Verify whitelist status:
   ```sql
   SELECT isLifetimeWhitelisted, whitelistedAt, whitelistedReason 
   FROM users WHERE email = 'user@example.com';
   ```
3. Clear any cached subscription status

### Database Migration Issues

If the new columns don't exist, run the migration:

```bash
# Via Railway console or local connection
mysql -h maglev.proxy.rlwy.net -P 44897 -u root -p tradovate < drizzle/migrations/0007_add_email_whitelist_fields.sql
```

---

## API Reference

### Admin Endpoints (tRPC)

| Endpoint | Description |
|----------|-------------|
| `admin.getStats` | Get dashboard statistics |
| `admin.listUsers` | List users with pagination |
| `admin.getUser` | Get single user details |
| `admin.whitelistUser` | Add user to whitelist |
| `admin.removeWhitelist` | Remove from whitelist |
| `admin.grantSubscription` | Grant subscription to user |
| `admin.cancelSubscription` | Cancel user subscription |
| `admin.sendBroadcast` | Send email to subscribers |
| `admin.getAuditLogs` | View admin action logs |

### Email Service Functions

| Function | Description |
|----------|-------------|
| `sendWelcomeEmail(userId, planName)` | Send welcome email |
| `sendRenewalReminderEmail(userId, days, date, amount)` | Send renewal reminder |
| `sendCancellationEmail(userId, endDate)` | Send cancellation confirmation |
| `subscriptionEmailService.sendAdminBroadcast(...)` | Send broadcast to all subscribers |

---

## Security Considerations

1. **Admin Access**: Only grant admin role to trusted users
2. **Email Credentials**: Store SMTP credentials as environment variables, never in code
3. **Audit Logs**: All admin actions are logged for accountability
4. **Rate Limiting**: Broadcasts have 100ms delay between emails to prevent spam flags

---

## Support

For issues with the email system or admin hub:
1. Check Railway logs for errors
2. Verify environment variables are set correctly
3. Contact support at support@tradehook.org
