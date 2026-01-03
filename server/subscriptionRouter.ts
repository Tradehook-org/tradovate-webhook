import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import Stripe from 'stripe';

// Lazy Stripe initialization to prevent test failures when STRIPE_SECRET_KEY is not set
let _stripe: Stripe | null = null;

function getStripe(): Stripe {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('STRIPE_SECRET_KEY environment variable is required');
    }
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return _stripe;
}

// Price ID for the $100/month subscription
const SUBSCRIPTION_PRICE_ID = process.env.STRIPE_PRICE_ID || 'price_1SkzdMGSNmpM7cHllfD2AOGZ';

// Plan details
const PLAN_DETAILS = {
  name: 'TradeHook Pro',
  amount: 10000, // $100.00 in cents
  currency: 'usd',
  interval: 'month' as const,
  features: [
    'Unlimited webhook executions',
    'Multiple Tradovate accounts',
    'Real-time trade execution',
    'Advanced analytics',
    'Priority support',
    'Position calculator',
    'Economic calendar',
  ],
};

export const subscriptionRouter = router({
  // Get subscription status
  status: protectedProcedure.query(async ({ ctx }) => {
    const subscription = await db.getSubscriptionByUser(ctx.user.id);

    if (!subscription) {
      return {
        hasSubscription: false,
        status: null,
        plan: PLAN_DETAILS,
      };
    }

    return {
      hasSubscription: true,
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      planName: subscription.planName,
      planAmount: subscription.planAmount,
      planInterval: subscription.planInterval,
      plan: PLAN_DETAILS,
    };
  }),

  // Create checkout session
  createCheckout: protectedProcedure.mutation(async ({ ctx }) => {
    const user = ctx.user;
    
    // Get the user's personal email - REQUIRED for checkout
    const personalEmail = await db.getUserPersonalEmail(user.id);
    
    // Check if user has a personal email set
    if (!personalEmail) {
      throw new TRPCError({ 
        code: 'BAD_REQUEST', 
        message: 'Please add a personal email address in your Profile before subscribing. Tradovate account emails cannot receive billing communications.' 
      });
    }

    // Validate it's not a Tradovate email
    if (personalEmail.toLowerCase().includes('@tradovate')) {
      throw new TRPCError({ 
        code: 'BAD_REQUEST', 
        message: 'Please use a personal email address, not your Tradovate account email.' 
      });
    }

    // Check if already subscribed
    const existingSubscription = await db.getSubscriptionByUser(user.id);
    if (existingSubscription?.status === 'active') {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Already subscribed' });
    }

    const baseUrl = process.env.APP_URL || 'https://tradehook.org';

    try {
      const sessionParams: Stripe.Checkout.SessionCreateParams = {
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: SUBSCRIPTION_PRICE_ID,
            quantity: 1,
          },
        ],
        success_url: `${baseUrl}/subscription?success=true`,
        cancel_url: `${baseUrl}/subscription?canceled=true`,
        metadata: {
          userId: user.id.toString(),
        },
        subscription_data: {
          metadata: {
            userId: user.id.toString(),
          },
        },
        allow_promotion_codes: true,
      };

      if (existingSubscription?.stripeCustomerId) {
        sessionParams.customer = existingSubscription.stripeCustomerId;
      } else {
        // Use personal email for Stripe customer, NOT Tradovate email
        sessionParams.customer_email = personalEmail;
      }

      const session = await getStripe().checkout.sessions.create(sessionParams);
      return { checkoutUrl: session.url };
    } catch (error: any) {
      console.error('Checkout session error:', error);
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }),

  // Create customer portal session
  createPortal: protectedProcedure.mutation(async ({ ctx }) => {
    const subscription = await db.getSubscriptionByUser(ctx.user.id);

    if (!subscription?.stripeCustomerId) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'No subscription found' });
    }

    const baseUrl = process.env.APP_URL || 'https://tradehook.org';

    try {
      const session = await getStripe().billingPortal.sessions.create({
        customer: subscription.stripeCustomerId,
        return_url: `${baseUrl}/subscription`,
      });

      return { portalUrl: session.url };
    } catch (error: any) {
      console.error('Portal session error:', error);
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }),

  // Cancel subscription
  cancel: protectedProcedure.mutation(async ({ ctx }) => {
    const subscription = await db.getSubscriptionByUser(ctx.user.id);

    if (!subscription?.stripeSubscriptionId) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'No subscription found' });
    }

    try {
      await getStripe().subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });

      await db.updateSubscription(subscription.id, { cancelAtPeriodEnd: true });

      return { success: true, message: 'Subscription will cancel at period end' };
    } catch (error: any) {
      console.error('Cancel subscription error:', error);
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }),

  // Reactivate subscription
  reactivate: protectedProcedure.mutation(async ({ ctx }) => {
    const subscription = await db.getSubscriptionByUser(ctx.user.id);

    if (!subscription?.stripeSubscriptionId) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'No subscription found' });
    }

    try {
      await getStripe().subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: false,
      });

      await db.updateSubscription(subscription.id, { cancelAtPeriodEnd: false });

      return { success: true, message: 'Subscription reactivated' };
    } catch (error: any) {
      console.error('Reactivate subscription error:', error);
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }),

  // Get payment history
  payments: protectedProcedure.query(async ({ ctx }) => {
    const paymentHistory = await db.getPaymentsByUser(ctx.user.id);
    return { payments: paymentHistory };
  }),

  // Get invoices from Stripe
  invoices: protectedProcedure.query(async ({ ctx }) => {
    const subscription = await db.getSubscriptionByUser(ctx.user.id);

    if (!subscription?.stripeCustomerId) {
      return { invoices: [] };
    }

    try {
      const invoices = await getStripe().invoices.list({
        customer: subscription.stripeCustomerId,
        limit: 10,
      });

      return {
        invoices: invoices.data.map((inv) => ({
          id: inv.id,
          amount: inv.amount_paid,
          currency: inv.currency,
          status: inv.status,
          created: inv.created,
          invoiceUrl: inv.hosted_invoice_url,
          invoicePdf: inv.invoice_pdf,
        })),
      };
    } catch (error: any) {
      console.error('Get invoices error:', error);
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    }
  }),

  // Check if user has active subscription (for paywall)
  isActive: protectedProcedure.query(async ({ ctx }) => {
    const subscription = await db.getSubscriptionByUser(ctx.user.id);
    return {
      isActive: subscription?.status === 'active' || subscription?.status === 'trialing',
      status: subscription?.status || null,
    };
  }),
});
