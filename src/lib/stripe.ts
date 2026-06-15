import Stripe from "stripe";
import { env } from "@/lib/env";

let _stripe: Stripe | null = null;

/** Lazily-constructed Stripe client (so the app boots without the key set). */
export function stripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(env.stripe.secretKey(), {
      apiVersion: "2025-02-24.acacia",
      appInfo: { name: "FidVexa", version: "0.1.0" },
    });
  }
  return _stripe;
}

/** Find-or-create the Stripe customer for an owner. */
export async function ensureCustomer(params: {
  ownerId: string;
  email?: string | null;
  name?: string | null;
  existingCustomerId?: string | null;
}): Promise<string> {
  if (params.existingCustomerId) return params.existingCustomerId;

  const customer = await stripe().customers.create({
    email: params.email ?? undefined,
    name: params.name ?? undefined,
    metadata: { owner_id: params.ownerId },
  });
  return customer.id;
}

/**
 * Create a Checkout Session for the $39/mo owner plan with a 14-day trial.
 * Prefers a configured Price; otherwise builds the recurring price inline so
 * the plan works even before a Price object is created in Stripe.
 */
export async function createOwnerSubscriptionCheckout(params: {
  customerId: string;
  ownerId: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<Stripe.Checkout.Session> {
  const priceId = env.stripe.priceId();

  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = priceId
    ? { price: priceId, quantity: 1 }
    : {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: env.stripe.ownerPlanPriceCents(),
          recurring: { interval: "month" },
          product_data: { name: "FidVexa — AI Office Manager" },
        },
      };

  return stripe().checkout.sessions.create({
    mode: "subscription",
    customer: params.customerId,
    line_items: [lineItem],
    subscription_data: {
      trial_period_days: env.stripe.trialDays(),
      metadata: { owner_id: params.ownerId },
    },
    client_reference_id: params.ownerId,
    allow_promotion_codes: true,
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
  });
}
