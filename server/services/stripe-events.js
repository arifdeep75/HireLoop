import db from '../config/db.js';
import {
  getSubscriptionIdByStripeId,
  recordPayment,
  recordStripeSubscription,
  updateSubscriptionByStripeId,
} from './subscriptions.js';
import {
  isStripeConfigured,
  mapStripeSubscriptionStatus,
  retrieveStripeSubscription,
} from './stripe.js';

function toDate(seconds) {
  const value = Number(seconds);

  return Number.isFinite(value) && value > 0
    ? new Date(value * 1000)
    : null;
}

// Newer Stripe API versions move billing periods onto subscription items.
function getSubscriptionPeriod(subscription) {
  const item = subscription?.items?.data?.[0];

  return {
    currentPeriodStart: toDate(
      subscription?.current_period_start ?? item?.current_period_start
    ),
    currentPeriodEnd: toDate(
      subscription?.current_period_end ?? item?.current_period_end
    ),
  };
}

export async function activateFromSession(session) {
  const userId = session?.metadata?.userId || session?.client_reference_id;
  const planId = Number(session?.metadata?.planId);

  if (!userId || !Number.isInteger(planId) || planId <= 0) {
    return null;
  }

  let stripeSubscription = null;

  if (session.subscription && isStripeConfigured()) {
    try {
      stripeSubscription = await retrieveStripeSubscription(
        session.subscription
      );
    } catch (error) {
      console.error('Could not retrieve Stripe subscription:', error.message);
    }
  }

  const subscriptionId = await recordStripeSubscription({
    userId,
    planId,
    stripeSubscriptionId: session.subscription,
    stripeCustomerId:
      typeof session.customer === 'string' ? session.customer : null,
    ...getSubscriptionPeriod(stripeSubscription),
    status: 'active',
  });

  await recordPayment({
    subscriptionId,
    stripeRef: session.payment_intent || session.id,
    amountCents: session.amount_total ?? 0,
    currency: session.currency || 'USD',
    status: 'paid',
  });

  return subscriptionId;
}

export async function handleStripeEvent(event) {
  if (event.type === 'checkout.session.completed') {
    await activateFromSession(event.data.object);
    return;
  }

  if (
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    const subscription = event.data.object;

    if (!subscription?.id) {
      return;
    }

    const [[row]] = await db.query(
      'select id from subscriptions where stripe_subscription_id = ?',
      [subscription.id]
    );

    if (!row) {
      return;
    }

    const status =
      event.type === 'customer.subscription.deleted'
        ? 'canceled'
        : mapStripeSubscriptionStatus(subscription.status);

    await updateSubscriptionByStripeId(subscription.id, {
      status,
      ...getSubscriptionPeriod(subscription),
    });
    return;
  }

  if (event.type === 'invoice.paid') {
    const invoice = event.data.object;

    if (!invoice?.subscription) {
      return;
    }

    const subscriptionId = await getSubscriptionIdByStripeId(
      invoice.subscription
    );

    if (!subscriptionId) {
      return;
    }

    await recordPayment({
      subscriptionId,
      stripeRef: invoice.payment_intent || invoice.id,
      amountCents: invoice.amount_paid ?? 0,
      currency: invoice.currency || 'USD',
      status: 'paid',
    });
  }
}
