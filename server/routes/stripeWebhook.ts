import { Hono } from 'hono';
import { db } from '../_core/db';
import { subscriptions, payments, users } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';
import { constructWebhookEvent, stripe } from '../_core/stripe';
import type Stripe from 'stripe';

const app = new Hono();

/**
 * Stripe webhook endpoint
 * Handles subscription lifecycle events
 */
app.post('/', async (c) => {
  const signature = c.req.header('stripe-signature');
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature) {
    console.error('Missing stripe-signature header');
    return c.json({ error: 'Missing signature' }, 400);
  }

  let event: Stripe.Event;

  try {
    const body = await c.req.text();
    
    if (webhookSecret) {
      event = constructWebhookEvent(body, signature, webhookSecret);
    } else {
      // For development without webhook secret
      event = JSON.parse(body) as Stripe.Event;
      console.warn('⚠️ Webhook signature verification skipped (no secret configured)');
    }
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return c.json({ error: 'Invalid signature' }, 400);
  }

  console.log(`📩 Stripe webhook received: ${event.type}`);

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutCompleted(session);
        break;
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdated(subscription);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(subscription);
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentSucceeded(invoice);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentFailed(invoice);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return c.json({ received: true });
  } catch (error: any) {
    console.error('Webhook handler error:', error);
    return c.json({ error: error.message }, 500);
  }
});

/**
 * Handle checkout.session.completed
 * Creates or updates subscription record
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId = parseInt(session.metadata?.userId || '0');
  if (!userId) {
    console.error('No userId in checkout session metadata');
    return;
  }

  const subscriptionId = session.subscription as string;
  const customerId = session.customer as string;

  // Get subscription details from Stripe
  const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);

  // Check if subscription record exists
  const [existing] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .limit(1);

  const subscriptionData = {
    userId,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscriptionId,
    stripePriceId: stripeSubscription.items.data[0]?.price.id,
    status: stripeSubscription.status as any,
    currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
    currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
    cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
    planName: 'TradeHook Pro',
    planAmount: 10000,
    planCurrency: 'usd',
    planInterval: 'month' as const,
  };

  if (existing) {
    await db
      .update(subscriptions)
      .set(subscriptionData)
      .where(eq(subscriptions.userId, userId));
  } else {
    await db.insert(subscriptions).values(subscriptionData);
  }

  console.log(`✅ Subscription created/updated for user ${userId}`);
}

/**
 * Handle subscription updates
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const userId = parseInt(subscription.metadata?.userId || '0');
  
  // Try to find by subscription ID if no userId in metadata
  let existingSubscription;
  if (userId) {
    [existingSubscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);
  } else {
    [existingSubscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.stripeSubscriptionId, subscription.id))
      .limit(1);
  }

  if (!existingSubscription) {
    console.error('Subscription not found for update:', subscription.id);
    return;
  }

  await db
    .update(subscriptions)
    .set({
      status: subscription.status as any,
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null,
    })
    .where(eq(subscriptions.id, existingSubscription.id));

  console.log(`✅ Subscription updated: ${subscription.id} -> ${subscription.status}`);
}

/**
 * Handle subscription deletion
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const [existingSubscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.stripeSubscriptionId, subscription.id))
    .limit(1);

  if (!existingSubscription) {
    console.error('Subscription not found for deletion:', subscription.id);
    return;
  }

  await db
    .update(subscriptions)
    .set({
      status: 'canceled',
      canceledAt: new Date(),
    })
    .where(eq(subscriptions.id, existingSubscription.id));

  console.log(`✅ Subscription canceled: ${subscription.id}`);
}

/**
 * Handle successful payment
 */
async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.stripeCustomerId, customerId))
    .limit(1);

  if (!subscription) {
    console.error('Subscription not found for payment:', customerId);
    return;
  }

  await db.insert(payments).values({
    userId: subscription.userId,
    subscriptionId: subscription.id,
    stripePaymentIntentId: invoice.payment_intent as string,
    stripeInvoiceId: invoice.id,
    amount: invoice.amount_paid,
    currency: invoice.currency,
    status: 'succeeded',
    invoiceUrl: invoice.hosted_invoice_url,
    invoicePdf: invoice.invoice_pdf,
    description: `Payment for ${invoice.lines.data[0]?.description || 'TradeHook Pro'}`,
  });

  console.log(`✅ Payment recorded: ${invoice.id} - $${(invoice.amount_paid / 100).toFixed(2)}`);
}

/**
 * Handle failed payment
 */
async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;

  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.stripeCustomerId, customerId))
    .limit(1);

  if (!subscription) {
    console.error('Subscription not found for failed payment:', customerId);
    return;
  }

  await db.insert(payments).values({
    userId: subscription.userId,
    subscriptionId: subscription.id,
    stripePaymentIntentId: invoice.payment_intent as string,
    stripeInvoiceId: invoice.id,
    amount: invoice.amount_due,
    currency: invoice.currency,
    status: 'failed',
    failureMessage: 'Payment failed',
    description: `Failed payment for ${invoice.lines.data[0]?.description || 'TradeHook Pro'}`,
  });

  // Update subscription status
  await db
    .update(subscriptions)
    .set({ status: 'past_due' })
    .where(eq(subscriptions.id, subscription.id));

  console.log(`⚠️ Payment failed: ${invoice.id}`);
}

export default app;
