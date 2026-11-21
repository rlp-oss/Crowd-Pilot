import Stripe from 'stripe';
import type { HostSubscriptionStatus, HostSubscriptionTier, User } from '../types/index.js';

export interface ServerStripePlanDefinition {
  id: HostSubscriptionTier;
  name: string;
  priceStr: string;
  amountCents: number;
  currency: 'cad';
  mode: 'payment' | 'subscription';
  billingPeriod: string;
  durationMs: number;
  envPriceKey: string;
  description: string;
  entitlements: {
    youtubeSearch: boolean;
    multiVenue: boolean;
    customStageBranding: boolean;
  };
}

export const STRIPE_PLAN_CATALOG: Record<HostSubscriptionTier, ServerStripePlanDefinition> = {
  party_pass: {
    id: 'party_pass',
    name: 'Party Pass (One Night)',
    priceStr: '$14.99',
    amountCents: 1499,
    currency: 'cad',
    mode: 'payment',
    billingPeriod: 'for 24 hours',
    durationMs: 1000 * 3600 * 24,
    envPriceKey: 'STRIPE_PRICE_PARTY_PASS',
    description: '24-hour CrowdPilot Host Deck license including built-in YouTube karaoke search.',
    entitlements: {
      youtubeSearch: true,
      multiVenue: false,
      customStageBranding: false,
    },
  },
  one_week: {
    id: 'one_week',
    name: 'One Week Pass',
    priceStr: '$29.99',
    amountCents: 2999,
    currency: 'cad',
    mode: 'payment',
    billingPeriod: 'for 7 days',
    durationMs: 1000 * 3600 * 24 * 7,
    envPriceKey: 'STRIPE_PRICE_ONE_WEEK',
    description: '7-day CrowdPilot Host Deck pass including built-in YouTube karaoke search & multi-venue presets.',
    entitlements: {
      youtubeSearch: true,
      multiVenue: true,
      customStageBranding: false,
    },
  },
  creator_streamer: {
    id: 'creator_streamer',
    name: 'Home Streaming & Creator',
    priceStr: '$24.99',
    amountCents: 2499,
    currency: 'cad',
    mode: 'subscription',
    billingPeriod: 'per month',
    durationMs: 1000 * 3600 * 24 * 31,
    envPriceKey: 'STRIPE_PRICE_CREATOR',
    description: 'Monthly CrowdPilot Creator subscription with built-in YouTube search and stream stage overlays.',
    entitlements: {
      youtubeSearch: true,
      multiVenue: false,
      customStageBranding: false,
    },
  },
  pro_dj: {
    id: 'pro_dj',
    name: 'Pro DJ & Karaoke Host',
    priceStr: '$49.99',
    amountCents: 4999,
    currency: 'cad',
    mode: 'subscription',
    billingPeriod: 'per month',
    durationMs: 1000 * 3600 * 24 * 31,
    envPriceKey: 'STRIPE_PRICE_PRO_DJ',
    description: 'Monthly Pro DJ & Karaoke Host subscription with built-in YouTube search, multi-venue management, and competitions.',
    entitlements: {
      youtubeSearch: true,
      multiVenue: true,
      customStageBranding: true,
    },
  },
  business_venue: {
    id: 'business_venue',
    name: 'Commercial Business',
    priceStr: '$149.00',
    amountCents: 14900,
    currency: 'cad',
    mode: 'subscription',
    billingPeriod: 'per month',
    durationMs: 1000 * 3600 * 24 * 31,
    envPriceKey: 'STRIPE_PRICE_BUSINESS',
    description: 'Monthly Commercial Business hospitality license with built-in YouTube search, multi-screen displays, and venue branding.',
    entitlements: {
      youtubeSearch: true,
      multiVenue: true,
      customStageBranding: true,
    },
  },
};

let stripeClient: Stripe | null = null;
let cachedKey = '';

export function isStripeConfigured(): boolean {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  return key.startsWith('sk_live_') || key.startsWith('sk_test_') || key.startsWith('rk_live_') || key.startsWith('rk_test_');
}

export function isStripeWebhookConfigured(): boolean {
  const secret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  return secret.startsWith('whsec_');
}

export function getStripeClient(): Stripe | null {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!isStripeConfigured()) return null;
  if (!stripeClient || cachedKey !== key) {
    stripeClient = new Stripe(key);
    cachedKey = key;
  }
  return stripeClient;
}

export function resolveSafeAppBaseUrl(reqHost?: string, reqProto?: string): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to request host
    }
  }

  if (reqHost) {
    const cleanHost = reqHost.replace(/[^a-zA-Z0-9.:-]/g, '');
    const proto = reqProto === 'https' || (!cleanHost.startsWith('localhost') && !cleanHost.startsWith('127.0.0.1'))
      ? 'https'
      : 'http';
    if (cleanHost) {
      return `${proto}://${cleanHost}`;
    }
  }

  return 'https://crowdpilotpro.ca';
}

export function isValidTier(tierId: unknown): tierId is HostSubscriptionTier {
  return typeof tierId === 'string' && Object.prototype.hasOwnProperty.call(STRIPE_PLAN_CATALOG, tierId);
}

export function isSubscriptionActivePaid(sub: HostSubscriptionStatus | null | undefined): boolean {
  if (!sub || !sub.active) return false;
  if (typeof sub.expiresAt === 'number' && sub.expiresAt > 0 && sub.expiresAt < Date.now()) {
    return false;
  }
  return isValidTier(sub.tier);
}

export function buildSubscriptionRecord(params: {
  tier: HostSubscriptionTier;
  email: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  isTrial?: boolean;
  expiresAtOverride?: number;
}): HostSubscriptionStatus {
  const plan = STRIPE_PLAN_CATALOG[params.tier];
  const now = Date.now();
  return {
    active: true,
    tier: plan.id,
    tierName: plan.name,
    price: plan.priceStr,
    billingPeriod: plan.billingPeriod,
    startedAt: now,
    expiresAt: params.expiresAtOverride || now + (params.isTrial ? 1000 * 3600 * 24 : plan.durationMs),
    isTrial: Boolean(params.isTrial),
    stripeEmail: params.email,
    stripeCustomerId: params.stripeCustomerId,
    stripeSubscriptionId: params.stripeSubscriptionId,
  };
}

export async function createRealStripeCheckoutSession(params: {
  tierId: HostSubscriptionTier;
  user: Pick<User, 'id' | 'email' | 'username'>;
  existingCustomerId?: string;
  baseUrl: string;
}): Promise<{ sessionId: string; url: string }> {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error('Stripe is not configured on the server.');
  }

  const plan = STRIPE_PLAN_CATALOG[params.tierId];
  const configuredPriceId = (process.env[plan.envPriceKey] || '').trim();

  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = configuredPriceId.startsWith('price_')
    ? {
        price: configuredPriceId,
        quantity: 1,
      }
    : {
        price_data: {
          currency: plan.currency,
          unit_amount: plan.amountCents,
          product_data: {
            name: `CrowdPilot — ${plan.name}`,
            description: plan.description,
          },
          ...(plan.mode === 'subscription' ? { recurring: { interval: 'month' as const } } : {}),
        },
        quantity: 1,
      };

  const automaticTaxEnabled = process.env.STRIPE_AUTOMATIC_TAX === 'true';

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: plan.mode,
    line_items: [lineItem],
    client_reference_id: params.user.id,
    allow_promotion_codes: true,
    billing_address_collection: 'auto',
    ...(automaticTaxEnabled ? { automatic_tax: { enabled: true } } : {}),
    custom_text: {
      submit: {
        message:
          plan.mode === 'subscription'
            ? 'All prices in CAD. Applicable Canadian taxes (GST/HST/QST/PST) apply where required. Monthly plans renew automatically and may be cancelled anytime via Manage Billing. Support: contact@greatcanadianhub.ca'
            : 'One-time non-renewing pass in CAD. Applicable Canadian taxes (GST/HST/QST/PST) apply where required. Support: contact@greatcanadianhub.ca',
      },
    },
    metadata: {
      userId: params.user.id,
      userEmail: params.user.email,
      tierId: plan.id,
    },
    ...(plan.mode === 'subscription'
      ? {
          subscription_data: {
            metadata: {
              userId: params.user.id,
              tierId: plan.id,
            },
          },
        }
      : {
          customer_creation: params.existingCustomerId ? undefined : 'always',
        }),
    ...(params.existingCustomerId
      ? { customer: params.existingCustomerId }
      : { customer_email: params.user.email }),
    success_url: `${params.baseUrl}/?view=host&checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${params.baseUrl}/?view=host&checkout=cancelled`,
  };

  const session = await stripe.checkout.sessions.create(sessionParams);
  if (!session.url) {
    throw new Error('Stripe did not return a checkout URL.');
  }

  return {
    sessionId: session.id,
    url: session.url,
  };
}

export async function verifyStripeCheckoutSessionForUser(
  sessionId: string,
  expectedUserId: string
): Promise<{
  verified: boolean;
  subscription?: HostSubscriptionStatus;
  error?: string;
}> {
  const stripe = getStripeClient();
  if (!stripe) {
    return { verified: false, error: 'Stripe is not configured on the server.' };
  }

  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId.trim())) {
    return { verified: false, error: 'Invalid Stripe Checkout session ID.' };
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId.trim(), {
    expand: ['subscription'],
  });

  const sessionUserId = session.metadata?.userId || session.client_reference_id;
  if (sessionUserId !== expectedUserId) {
    return { verified: false, error: 'This checkout session belongs to a different account.' };
  }

  const isPaid =
    session.payment_status === 'paid' ||
    session.payment_status === 'no_payment_required' ||
    session.status === 'complete';

  if (!isPaid) {
    return { verified: false, error: `Payment is not completed yet (status: ${session.payment_status}).` };
  }

  const rawTier = session.metadata?.tierId;
  const tier: HostSubscriptionTier = isValidTier(rawTier) ? rawTier : 'pro_dj';

  const customerId =
    typeof session.customer === 'string'
      ? session.customer
      : session.customer?.id || undefined;

  let stripeSubId: string | undefined;
  let expiresAtOverride: number | undefined;

  if (session.subscription) {
    if (typeof session.subscription === 'string') {
      stripeSubId = session.subscription;
    } else {
      stripeSubId = session.subscription.id;
      const itemPeriodEnd = session.subscription.items?.data?.[0]?.current_period_end;
      if (typeof itemPeriodEnd === 'number' && itemPeriodEnd > 0) {
        expiresAtOverride = itemPeriodEnd * 1000;
      }
    }
  }

  const customerEmail = session.customer_details?.email || session.customer_email || session.metadata?.userEmail || '';

  const sub = buildSubscriptionRecord({
    tier,
    email: customerEmail,
    stripeCustomerId: customerId,
    stripeSubscriptionId: stripeSubId,
    isTrial: false,
    expiresAtOverride,
  });

  return { verified: true, subscription: sub };
}

export async function createStripeBillingPortalSession(
  stripeCustomerId: string,
  baseUrl: string
): Promise<string> {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error('Stripe is not configured on the server.');
  }

  const portal = await stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${baseUrl}/?view=host`,
  });

  return portal.url;
}

export function verifyStripeWebhookSignature(rawBody: Buffer, signatureHeader: string): Stripe.Event {
  const stripe = getStripeClient();
  const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  if (!stripe || !webhookSecret) {
    throw new Error('Stripe webhook signing secret is not configured.');
  }
  return stripe.webhooks.constructEvent(rawBody, signatureHeader, webhookSecret);
}

export async function cancelStripeSubscriptionNow(stripeSubscriptionId?: string): Promise<void> {
  if (!stripeSubscriptionId) return;
  const stripe = getStripeClient();
  if (!stripe) return;
  try {
    await stripe.subscriptions.cancel(stripeSubscriptionId);
  } catch (err) {
    console.warn('[Stripe] Could not cancel subscription during account deletion:', err instanceof Error ? err.message : err);
  }
}
