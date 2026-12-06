import { Router } from 'express';

import { ROLES } from '../constants/roles.js';
import { requireAuth } from '../middleware/auth.js';
import {
  activateFreePlan,
  cancelCurrentSubscription,
  getCurrentSubscription,
  getPlanById,
  listPaymentsForUser,
  listPlansForRole,
} from '../services/subscriptions.js';
import { activateFromSession } from '../services/stripe-events.js';
import {
  cancelStripeSubscription,
  createCheckoutSession,
  isStripeConfigured,
  retrieveCheckoutSession,
} from '../services/stripe.js';
import { HttpError } from '../utils/http-error.js';
import { positiveId } from '../utils/validation.js';

const router = Router();

function successPage(message) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>HireLoop</title>
  </head>
  <body style="font-family:Arial,sans-serif;background:#F8F7F2;margin:0;padding:40px 20px;text-align:center;color:#1C352B">
    <div style="max-width:420px;margin:0 auto;background:#fff;border-radius:16px;padding:32px">
      <div style="width:48px;height:48px;border-radius:14px;background:#1C352B;color:#fff;font-size:26px;font-weight:bold;line-height:48px;margin:0 auto">H</div>
      <h1 style="font-size:20px;margin:20px 0 8px">${message}</h1>
      <p style="color:#666;font-size:13px;line-height:20px">Return to the HireLoop app to see your plan.</p>
      <a href="hireloop://subscription?checkout=success" style="display:inline-block;margin-top:16px;background:#1C352B;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold;font-size:13px">Open HireLoop</a>
    </div>
    <script>setTimeout(function(){window.location.href='hireloop://subscription?checkout=success';},800);</script>
  </body>
</html>`;
}

router.get('/checkout/success', async (req, res) => {
  const sessionId = req.query.session_id;

  if (typeof sessionId === 'string' && sessionId.length > 0) {
    try {
      const session = await retrieveCheckoutSession(sessionId);

      if (session?.status === 'complete') {
        await activateFromSession(session);
      }
    } catch (error) {
      console.error('Could not confirm checkout session:', error.message);
    }
  }

  return res.status(200).send(successPage('Payment successful'));
});

router.get('/checkout/cancel', (req, res) => {
  return res
    .status(200)
    .send(successPage('Payment was canceled'));
});

router.use(requireAuth);

router.get('/plans', async (req, res) => {
  if (
    req.user.role !== ROLES.SEEKER &&
    req.user.role !== ROLES.RECRUITER
  ) {
    throw new HttpError(403, 'Plans are only available to seekers and recruiters.');
  }

  return res.json({
    success: true,
    plans: await listPlansForRole(req.user.role),
  });
});

router.get('/me', async (req, res) => {
  const [subscription, payments] = await Promise.all([
    getCurrentSubscription(req.user.id),
    listPaymentsForUser(req.user.id),
  ]);

  return res.json({
    success: true,
    subscription,
    payments,
  });
});

router.post('/checkout', async (req, res) => {
  const planId = positiveId(req.body.planId, 'Plan id');
  const plan = await getPlanById(planId);

  if (!plan || !plan.isActive) {
    throw new HttpError(404, 'Plan not found.');
  }

  if (plan.targetRole !== req.user.role) {
    throw new HttpError(403, 'This plan is not available for your account.');
  }

  const current = await getCurrentSubscription(req.user.id);

  if (current?.planId === plan.id && current.status === 'active') {
    return res.json({ success: true, subscription: current });
  }

  if (plan.priceCents === 0) {
    const subscription = await activateFreePlan(req.user.id, plan);

    return res.json({ success: true, subscription });
  }

  if (!isStripeConfigured()) {
    throw new HttpError(
      503,
      'Payment is not configured yet. Add STRIPE_SECRET_KEY on the server to enable paid plans.'
    );
  }

  if (current && current.priceCents > 0) {
    throw new HttpError(
      409,
      'You already have an active paid plan. Cancel it before switching plans.'
    );
  }

  const baseUrl =
    process.env.PUBLIC_SERVER_URL || `${req.protocol}://${req.get('host')}`;
  const session = await createCheckoutSession({
    user: req.user,
    plan,
    baseUrl,
  });

  return res.json({
    success: true,
    url: session.url,
    sessionId: session.id,
  });
});

router.post('/cancel', async (req, res) => {
  const current = await getCurrentSubscription(req.user.id);

  if (!current) {
    throw new HttpError(404, 'You do not have an active subscription.');
  }

  if (current.stripeSubscriptionId && isStripeConfigured()) {
    try {
      await cancelStripeSubscription(current.stripeSubscriptionId);
    } catch (error) {
      console.error('Could not cancel Stripe subscription:', error.message);
    }
  }

  await cancelCurrentSubscription(req.user.id);

  return res.json({ success: true });
});

export default router;
