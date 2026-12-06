import { handleStripeEvent } from '../services/stripe-events.js';
import {
  isStripeWebhookConfigured,
  verifyStripeWebhookSignature,
} from '../services/stripe.js';

export async function stripeWebhookHandler(req, res) {
  if (!isStripeWebhookConfigured()) {
    return res
      .status(503)
      .json({ error: 'Stripe webhook is not configured.' });
  }

  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).json({ error: 'Invalid webhook payload.' });
  }

  const payload = req.body.toString('utf8');

  if (
    !verifyStripeWebhookSignature(
      payload,
      req.headers['stripe-signature']
    )
  ) {
    return res.status(400).json({ error: 'Invalid webhook signature.' });
  }

  let event = null;

  try {
    event = JSON.parse(payload);
  } catch {
    return res.status(400).json({ error: 'Invalid webhook payload.' });
  }

  try {
    await handleStripeEvent(event);
  } catch (error) {
    console.error('Stripe webhook handling failed:', error);
    return res.status(500).json({ error: 'Webhook handling failed.' });
  }

  return res.json({ received: true });
}
