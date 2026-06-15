/**
 * Centralized environment-variable access for FidVexa.
 *
 * Every secret/config value the app uses is read here — never hardcoded and
 * never read ad-hoc elsewhere. Access is lazy so the app can build and boot
 * (and serve the health check) even when an integration's secrets are not yet
 * configured; callers that need a value assert presence at the point of use.
 */

function optional(name: string): string | undefined {
  const v = process.env[name];
  return v && v.length > 0 ? v : undefined;
}

function required(name: string): string {
  const v = optional(name);
  if (!v) {
    throw new Error(
      `Missing required environment variable: ${name}. Set it in Railway service variables (or .env.local for local dev).`,
    );
  }
  return v;
}

/** Resolve the public base URL of this server, used for webhooks + redirects. */
export function appUrl(): string {
  return (
    optional("APP_URL") ||
    optional("NEXT_PUBLIC_APP_URL") ||
    (optional("RAILWAY_PUBLIC_DOMAIN")
      ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
      : undefined) ||
    `http://localhost:${optional("PORT") || "3000"}`
  );
}

export const env = {
  appUrl,

  supabase: {
    url: () => required("NEXT_PUBLIC_SUPABASE_URL"),
    anonKey: () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    serviceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY"),
    mediaBucket: () => optional("SUPABASE_MEDIA_BUCKET") || "lead-media",
  },

  twilio: {
    accountSid: () => required("TWILIO_ACCOUNT_SID"),
    authToken: () => required("TWILIO_AUTH_TOKEN"),
    messagingServiceSid: () => optional("TWILIO_MESSAGING_SERVICE_SID"),
    apiKeySid: () => optional("TWILIO_API_KEY_SID"),
    apiKeySecret: () => optional("TWILIO_API_KEY_SECRET"),
  },

  stripe: {
    secretKey: () => required("STRIPE_SECRET_KEY"),
    webhookSecret: () => required("STRIPE_WEBHOOK_SECRET"),
    publishableKey: () => optional("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"),
    priceId: () => optional("STRIPE_PRICE_ID"),
    ownerPlanPriceCents: () =>
      parseInt(optional("STRIPE_OWNER_PLAN_PRICE_CENTS") || "3900", 10),
    trialDays: () => parseInt(optional("STRIPE_TRIAL_DAYS") || "14", 10),
  },

  anthropic: {
    apiKey: () => required("ANTHROPIC_API_KEY"),
    model: () => optional("ANTHROPIC_MODEL") || "claude-sonnet-4-6",
  },

  google: {
    placesApiKey: () => required("GOOGLE_PLACES_API_KEY"),
  },

  push: {
    vapidPublicKey: () => optional("NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
    vapidPrivateKey: () => optional("VAPID_PRIVATE_KEY"),
    vapidSubject: () => optional("VAPID_SUBJECT") || "mailto:owner@example.com",
  },
};

/**
 * Non-secret integration readiness report for the health check.
 * Reports only whether config is present — never the values themselves.
 */
export function integrationStatus() {
  const has = (name: string) => Boolean(optional(name));
  return {
    supabase:
      has("NEXT_PUBLIC_SUPABASE_URL") &&
      has("NEXT_PUBLIC_SUPABASE_ANON_KEY") &&
      has("SUPABASE_SERVICE_ROLE_KEY"),
    twilio: has("TWILIO_ACCOUNT_SID") && has("TWILIO_AUTH_TOKEN"),
    stripe: has("STRIPE_SECRET_KEY"),
    anthropic: has("ANTHROPIC_API_KEY"),
    googlePlaces: has("GOOGLE_PLACES_API_KEY"),
    webPush: has("NEXT_PUBLIC_VAPID_PUBLIC_KEY") && has("VAPID_PRIVATE_KEY"),
  };
}
