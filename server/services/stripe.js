import crypto from 'node:crypto';

import { HttpError } from '../utils/http-error.js';

const STRIPE_API = 'https://api.stripe.com/v1';

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function isStripeWebhookConfigured() {
  return Boolean(process.env.STRIPE_WEBHOOK_SECRET);
}

async function stripeRequest(path, { method = 'GET', body } = {}) {
  const key = process.env.STRIPE_SECRET_KEY;

  if (!key) {
    throw new HttpError(503, 'Payment is not configured yet.');
  }

  const response = await fetch(`${STRIPE_API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      ...(body
        ? { 'content-type': 'application/x-www-form-urlencoded' }
        : {}),
    },
    body: body ? new URLSearchParams(body).toString() : undefined,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new HttpError(
      502,
      data?.error?.message || `Stripe request failed (${response.status}).`
    );
  }

  return data;
}

export function getServerBaseUrl() {
  const base =
    process.env.PUBLIC_SERVER_URL ||
    process.env.BETTER_AUTH_URL ||
    `http://localhost:${process.env.PORT || 5001}`;

  return base.replace(/\/+$/, '');
}

export async function createCheckoutSession({ user, plan, baseUrl }) {
  const resolvedBaseUrl = (baseUrl || getServerBaseUrl()).replace(/\/+$/, '');

  return stripeRequest('/checkout/sessions', {
    method: 'POST',
    body: {
      mode: 'subscription',
      customer_email: user.email,
      client_reference_id: user.id,
      'metadata[userId]': user.id,
      'metadata[planId]': String(plan.id),
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': plan.currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': String(plan.priceCents),
      'line_items[0][price_data][recurring][interval]': plan.billingInterval,
      'line_items[0][price_data][product_data][name]': `HireLoop ${plan.name}`,
      success_url: `${resolvedBaseUrl}/api/subscriptions/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${resolvedBaseUrl}/api/subscriptions/checkout/cancel`,
    },
  });
}

export async function retrieveCheckoutSession(sessionId) {
  return stripeRequest(
    `/checkout/sessions/${encodeURIComponent(sessionId)}`
  );
}

export async function retrieveStripeSubscription(stripeSubscriptionId) {
  return stripeRequest(
    `/subscriptions/${encodeURIComponent(stripeSubscriptionId)}`
  );
}

export async function cancelStripeSubscription(stripeSubscriptionId) {
  return stripeRequest(
    `/subscriptions/${encodeURIComponent(stripeSubscriptionId)}`,
    { method: 'DELETE' }
  );
}

export function verifyStripeWebhookSignature(payload, signatureHeader) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) {
    return false;
  }

  if (!signatureHeader) {
    return false;
  }

  const parts = {};

  for (const part of signatureHeader.split(',')) {
    const separator = part.indexOf('=');

    if (separator === -1) {
      continue;
    }

    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (!key || !value) {
      continue;
    }

    if (!parts[key]) {
      parts[key] = [];
    }

    parts[key].push(value);
  }

  const timestamp = parts.t?.[0];
  const signatures = parts.v1 ?? [];

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const timestampSeconds = Number(timestamp);

  if (!Number.isFinite(timestampSeconds)) {
    return false;
  }

  if (Math.abs(Date.now() / 1000 - timestampSeconds) > 300) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${payload}`)
    .digest('hex');

  const expectedBuffer = Buffer.from(expected, 'utf8');

  return signatures.some((signature) => {
    const signatureBuffer = Buffer.from(signature, 'utf8');

    return (
      signatureBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
    );
  });
}

export function mapStripeSubscriptionStatus(status) {
  if (status === 'active' || status === 'trialing') {
    return 'active';
  }

  if (status === 'past_due') {
    return 'past_due';
  }

  if (status === 'canceled') {
    return 'canceled';
  }

  if (status === 'incomplete' || status === 'incomplete_expired') {
    return 'incomplete';
  }

  return 'expired';
}
