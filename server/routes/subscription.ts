import { Hono } from 'hono';
import { db } from '../_core/db';
import { subscriptions, payments, users } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';
import {
  createCheckoutSession,
  createPortalSession,
  getSubscription,
  cancelSubscription,
  reactivateSubscription,
  getCustomerInvoices,
  constructWebhookEvent,
  PLAN_DETAILS,
} from '../_core/stripe';

const app = new Hono();

/**
 * Get current user's subscription status
 */
app.get('/status', async (c) => {
  const userId = c.get('userId');
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  if (!subscription) {
    return c.json({
      hasSubscription: false,
      status: null,
      plan: PLAN_DETAILS,
    });
  }

  return c.json({
    hasSubscription: true,
    status: subscription.status,
    currentPeriodEnd: subscription.currentPeriodEnd,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    planName: subscription.planName,
    planAmount: subscription.planAmount,
    planInterval: subscription.planInterval,
    plan: PLAN_DETAILS,
  });
});

/**
 * Create checkout session for new subscription
 */
app.post('/checkout', async (c) => {
  const userId = c.get('userId');
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  // Get user email
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || !user.email) {
    return c.json({ error: 'User email not found' }, 400);
  }

  // Check if user already has an active subscription
  const [existingSubscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  if (existingSubscription?.status === 'active') {
    return c.json({ error: 'Already subscribed' }, 400);
  }

  const baseUrl = process.env.APP_URL || 'https://tradehook.org';
  
  try {
    const session = await createCheckoutSession(
      userId,
      user.email,
      `${baseUrl}/subscription?success=true`,
      `${baseUrl}/subscription?canceled=true`,
      existingSubscription?.stripeCustomerId || undefined
    );

    return c.json({ checkoutUrl: session.url });
  } catch (error: any) {
    console.error('Checkout session error:', error);
    return c.json({ error: error.message }, 500);
  }
});

/**
 * Create customer portal session for managing subscription
 */
app.post('/portal', async (c) => {
  const userId = c.get('userId');
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  if (!subscription?.stripeCustomerId) {
    return c.json({ error: 'No subscription found' }, 404);
  }

  const baseUrl = process.env.APP_URL || 'https://tradehook.org';

  try {
    const session = await createPortalSession(
      subscription.stripeCustomerId,
      `${baseUrl}/subscription`
    );

    return c.json({ portalUrl: session.url });
  } catch (error: any) {
    console.error('Portal session error:', error);
    return c.json({ error: error.message }, 500);
  }
});

/**
 * Cancel subscription (at period end)
 */
app.post('/cancel', async (c) => {
  const userId = c.get('userId');
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  if (!subscription?.stripeSubscriptionId) {
    return c.json({ error: 'No subscription found' }, 404);
  }

  try {
    await cancelSubscription(subscription.stripeSubscriptionId);
    
    await db
      .update(subscriptions)
      .set({ cancelAtPeriodEnd: true })
      .where(eq(subscriptions.userId, userId));

    return c.json({ success: true, message: 'Subscription will cancel at period end' });
  } catch (error: any) {
    console.error('Cancel subscription error:', error);
    return c.json({ error: error.message }, 500);
  }
});

/**
 * Reactivate canceled subscription
 */
app.post('/reactivate', async (c) => {
  const userId = c.get('userId');
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  if (!subscription?.stripeSubscriptionId) {
    return c.json({ error: 'No subscription found' }, 404);
  }

  try {
    await reactivateSubscription(subscription.stripeSubscriptionId);
    
    await db
      .update(subscriptions)
      .set({ cancelAtPeriodEnd: false })
      .where(eq(subscriptions.userId, userId));

    return c.json({ success: true, message: 'Subscription reactivated' });
  } catch (error: any) {
    console.error('Reactivate subscription error:', error);
    return c.json({ error: error.message }, 500);
  }
});

/**
 * Get payment history
 */
app.get('/payments', async (c) => {
  const userId = c.get('userId');
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const paymentHistory = await db
    .select()
    .from(payments)
    .where(eq(payments.userId, userId))
    .orderBy(payments.createdAt);

  return c.json({ payments: paymentHistory });
});

/**
 * Get invoices from Stripe
 */
app.get('/invoices', async (c) => {
  const userId = c.get('userId');
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  if (!subscription?.stripeCustomerId) {
    return c.json({ invoices: [] });
  }

  try {
    const invoices = await getCustomerInvoices(subscription.stripeCustomerId);
    return c.json({
      invoices: invoices.map((inv) => ({
        id: inv.id,
        amount: inv.amount_paid,
        currency: inv.currency,
        status: inv.status,
        created: inv.created,
        invoiceUrl: inv.hosted_invoice_url,
        invoicePdf: inv.invoice_pdf,
      })),
    });
  } catch (error: any) {
    console.error('Get invoices error:', error);
    return c.json({ error: error.message }, 500);
  }
});

export default app;
