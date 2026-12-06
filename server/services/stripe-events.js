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
    currentPeriodStart: stripeSubscription
      ? new Date(stripeSubscription.current_period_start * 1000)
      : null,
    currentPeriodEnd: stripeSubscription
      ? new Date(stripeSubscription.current_period_end * 1000)
      : null,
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
      currentPeriodStart: subscription.current_period_start
        ? new Date(subscription.current_period_start * 1000)
        : null,
      currentPeriodEnd: subscription.current_period_end
        ? new Date(subscription.current_period_end * 1000)
        : null,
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
