import db from '../config/db.js';
import { HttpError } from '../utils/http-error.js';

function planRow(row) {
  if (!row) {
    return null;
  }

  return {
    ...row,
    isActive: Boolean(row.isActive),
    priceCents: Number(row.priceCents),
  };
}

export async function listPlansForRole(role) {
  const [rows] = await db.query(
    `select
       id,
       name,
       target_role as targetRole,
       price_cents as priceCents,
       currency,
       billing_interval as billingInterval,
       is_active as isActive
     from subscription_plans
     where target_role = ? and is_active = 1
     order by price_cents asc, id asc`,
    [role]
  );

  return rows.map(planRow);
}

export async function getPlanById(id) {
  const [[row]] = await db.query(
    `select
       id,
       name,
       target_role as targetRole,
       price_cents as priceCents,
       currency,
       billing_interval as billingInterval,
       is_active as isActive
     from subscription_plans
     where id = ?`,
    [id]
  );

  return planRow(row);
}

export async function getCurrentSubscription(userId) {
  const [[row]] = await db.query(
    `select
       s.id,
       s.plan_id as planId,
       s.status,
       s.stripe_subscription_id as stripeSubscriptionId,
       s.current_period_start as currentPeriodStart,
       s.current_period_end as currentPeriodEnd,
       s.created_at as createdAt,
       p.name as planName,
       p.target_role as targetRole,
       p.price_cents as priceCents,
       p.currency,
       p.billing_interval as billingInterval
     from subscriptions s
     inner join subscription_plans p on p.id = s.plan_id
     where s.user_id = ?
       and s.status in ('active', 'past_due', 'incomplete')
     order by s.created_at desc, s.id desc
     limit 1`,
    [userId]
  );

  return row
    ? { ...row, priceCents: Number(row.priceCents) }
    : null;
}

export async function listPaymentsForUser(userId, limit = 20) {
  const [rows] = await db.query(
    `select
       p.id,
       p.stripe_ref as stripeRef,
       p.amount_cents as amountCents,
       p.currency,
       p.status,
       p.created_at as createdAt,
       sp.name as planName
     from payments p
     inner join subscriptions s on s.id = p.subscription_id
     inner join subscription_plans sp on sp.id = s.plan_id
     where s.user_id = ?
     order by p.created_at desc, p.id desc
     limit ?`,
    [userId, limit]
  );

  return rows.map((row) => ({
    ...row,
    amountCents: Number(row.amountCents),
  }));
}

export async function activateFreePlan(userId, plan) {
  const current = await getCurrentSubscription(userId);

  if (current) {
    if (current.planId === plan.id) {
      return current;
    }

    throw new HttpError(
      409,
      'You already have an active subscription. Cancel it before switching plans.'
    );
  }

  const [result] = await db.query(
    `insert into subscriptions
       (user_id, plan_id, status, current_period_start)
     values (?, ?, 'active', now())`,
    [userId, plan.id]
  );

  const [[created]] = await db.query(
    `select
       s.id,
       s.plan_id as planId,
       s.status,
       s.current_period_start as currentPeriodStart,
       s.current_period_end as currentPeriodEnd,
       s.created_at as createdAt,
       p.name as planName,
       p.target_role as targetRole,
       p.price_cents as priceCents,
       p.currency,
       p.billing_interval as billingInterval
     from subscriptions s
     inner join subscription_plans p on p.id = s.plan_id
     where s.id = ?`,
    [result.insertId]
  );

  return created
    ? { ...created, priceCents: Number(created.priceCents) }
    : null;
}

export async function cancelCurrentSubscription(userId) {
  const current = await getCurrentSubscription(userId);

  if (!current) {
    throw new HttpError(404, 'You do not have an active subscription.');
  }

  await db.query(
    "update subscriptions set status = 'canceled' where id = ?",
    [current.id]
  );

  return current;
}

export async function recordStripeSubscription({
  userId,
  planId,
  stripeSubscriptionId,
  stripeCustomerId = null,
  currentPeriodStart = null,
  currentPeriodEnd = null,
  status = 'active',
}) {
  const [existingRows] = await db.query(
    'select id from subscriptions where stripe_subscription_id = ?',
    [stripeSubscriptionId]
  );

  let subscriptionId = existingRows[0]?.id ?? null;

  if (subscriptionId) {
    await db.query(
      `update subscriptions
       set plan_id = ?, status = ?, stripe_customer_id = coalesce(?, stripe_customer_id),
           current_period_start = coalesce(?, current_period_start),
           current_period_end = coalesce(?, current_period_end)
       where id = ?`,
      [
        planId,
        status,
        stripeCustomerId,
        currentPeriodStart,
        currentPeriodEnd,
        subscriptionId,
      ]
    );
  } else {
    const [result] = await db.query(
      `insert into subscriptions
         (user_id, plan_id, status, stripe_subscription_id, stripe_customer_id,
          current_period_start, current_period_end)
       values (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        planId,
        status,
        stripeSubscriptionId,
        stripeCustomerId,
        currentPeriodStart,
        currentPeriodEnd,
      ]
    );

    subscriptionId = result.insertId;

    await db.query(
      `update subscriptions
       set status = 'canceled'
       where user_id = ? and id <> ?
         and status in ('active', 'past_due', 'incomplete')`,
      [userId, subscriptionId]
    );
  }

  return subscriptionId;
}

export async function updateSubscriptionByStripeId(
  stripeSubscriptionId,
  { status, currentPeriodStart, currentPeriodEnd }
) {
  const [result] = await db.query(
    `update subscriptions
     set status = ?,
         current_period_start = coalesce(?, current_period_start),
         current_period_end = coalesce(?, current_period_end)
     where stripe_subscription_id = ?`,
    [status, currentPeriodStart, currentPeriodEnd, stripeSubscriptionId]
  );

  return result.affectedRows > 0;
}

export async function recordPayment({
  subscriptionId,
  stripeRef,
  amountCents,
  currency = 'USD',
  status = 'paid',
}) {
  if (!subscriptionId || !stripeRef) {
    return null;
  }

  const [result] = await db.query(
    `insert ignore into payments
       (subscription_id, stripe_ref, amount_cents, currency, status)
     values (?, ?, ?, ?, ?)`,
    [subscriptionId, stripeRef, amountCents, currency.toUpperCase(), status]
  );

  return result.insertId || null;
}

export async function getSubscriptionIdByStripeId(stripeSubscriptionId) {
  const [[row]] = await db.query(
    'select id from subscriptions where stripe_subscription_id = ?',
    [stripeSubscriptionId]
  );

  return row?.id ?? null;
}
