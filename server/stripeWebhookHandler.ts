import { Request, Response } from 'express';
import Stripe from 'stripe';
import * as db from './db';

// Lazy Stripe initialization to prevent test failures when STRIPE_SECRET_KEY is not set
let _stripe: Stripe | null = null;

function getStripe(): Stripe {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('STRIPE_SECRET_KEY environment variable is required');
    }
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-04-30.basil',
    });
  }
  return _stripe;
}

export async function handleStripeWebhook(req: Request, res: Response) {
  const signature = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature) {
    console.error('Missing stripe-signature header');
    return res.status(400).json({ error: 'Missing signature' });
  }

  let event: Stripe.Event;

  try {
    if (webhookSecret) {
      event = getStripe().webhooks.constructEvent(req.body, signature, webhookSecret);
    } else {
      // For development without webhook secret
      event = JSON.parse(req.body.toString()) as Stripe.Event;
      console.warn('⚠️ Webhook signature verification skipped (no secret configured)');
    }
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).json({ error: 'Invalid signature' });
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

    return res.json({ received: true });
  } catch (error: any) {
    console.error('Webhook handler error:', error);
    return res.status(500).json({ error: error.message });
  }
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId = parseInt(session.metadata?.userId || '0');
  if (!userId) {
    console.error('No userId in checkout session metadata');
    return;
  }

  const subscriptionId = session.subscription as string;
  const customerId = session.customer as string;

  // Get subscription details from Stripe
  const stripeSubscription = await getStripe().subscriptions.retrieve(subscriptionId);

  await db.upsertSubscription(userId, {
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
    planInterval: 'month',
  });

  console.log(`✅ Subscription created/updated for user ${userId}`);
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const userId = parseInt(subscription.metadata?.userId || '0');
  
  let existingSubscription;
  if (userId) {
    existingSubscription = await db.getSubscriptionByUser(userId);
  } else {
    existingSubscription = await db.getSubscriptionByStripeSubscriptionId(subscription.id);
  }

  if (!existingSubscription) {
    console.error('Subscription not found for update:', subscription.id);
    return;
  }

  await db.updateSubscription(existingSubscription.id, {
    status: subscription.status as any,
    currentPeriodStart: new Date(subscription.current_period_start * 1000),
    currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : undefined,
  });

  console.log(`✅ Subscription updated: ${subscription.id} -> ${subscription.status}`);
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const existingSubscription = await db.getSubscriptionByStripeSubscriptionId(subscription.id);

  if (!existingSubscription) {
    console.error('Subscription not found for deletion:', subscription.id);
    return;
  }

  await db.updateSubscription(existingSubscription.id, {
    status: 'canceled',
    canceledAt: new Date(),
  });

  console.log(`✅ Subscription canceled: ${subscription.id}`);
}

async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  const subscription = await db.getSubscriptionByStripeCustomerId(customerId);

  if (!subscription) {
    console.error('Subscription not found for payment:', customerId);
    return;
  }

  await db.createPayment({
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

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  const subscription = await db.getSubscriptionByStripeCustomerId(customerId);

  if (!subscription) {
    console.error('Subscription not found for failed payment:', customerId);
    return;
  }

  await db.createPayment({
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

  await db.updateSubscription(subscription.id, { status: 'past_due' });

  console.log(`⚠️ Payment failed: ${invoice.id}`);
}
