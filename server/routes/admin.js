
import { Router } from 'express';

import db from '../config/db.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  getCompanyWithRecruiterById,
  listCompanies,
} from '../services/companies.js';
import { logAdminAction, listAdminLogs } from '../services/admin-logs.js';
import { createNotification } from '../services/notifications.js';
import {
  cancelStripeSubscription,
  isStripeConfigured,
} from '../services/stripe.js';
import { HttpError } from '../utils/http-error.js';
import {
  enumField,
  integerField,
  positiveId,
  stringField,
} from '../utils/validation.js';

const router = Router();

const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'];

router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/stats', async (req, res) => {
  const [[stats]] = await db.query(`
    select
      (select count(*) from \`user\`) as users,
      (select count(*) from \`user\` where role = 'seeker') as seekers,
      (select count(*) from \`user\` where role = 'recruiter') as recruiters,
      (select count(*) from companies) as companies,
      (select count(*) from companies where approval_status = 'pending')
        as pendingCompanies
  `);

  return res.json({ success: true, stats });
});

router.get('/users', async (req, res) => {
  const search = stringField(req.query.search, 'Search', { max: 120 }) ?? '';
  const role =
    enumField(req.query.role, 'Role', ['all', ...Object.values(ROLES)]) ??
    'all';
  const limit = integerField(req.query.limit, 'Limit', {
    min: 1,
    max: 100,
  }) ?? 50;
  const offset = integerField(req.query.offset, 'Offset', { min: 0 }) ?? 0;

  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(u.name like ? or u.email like ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  if (role !== 'all') {
    conditions.push('u.role = ?');
    params.push(role);
  }

  const where = conditions.length ? `where ${conditions.join(' and ')}` : '';

  const [[{ total }]] = await db.query(
    `select count(*) as total from \`user\` u ${where}`,
    params
  );

  const [users] = await db.query(
    `select
       u.id,
       u.name,
       u.email,
       u.role,
       u.emailVerified as emailVerified,
       u.createdAt as createdAt
     from \`user\` u
     ${where}
     order by u.createdAt desc, u.id desc
     limit ? offset ?`,
    [...params, limit, offset]
  );

  return res.json({
    success: true,
    users: users.map((user) => ({
      ...user,
      emailVerified: Boolean(user.emailVerified),
    })),
    total,
  });
});

router.delete('/users/:id', async (req, res) => {
  const targetId = stringField(req.params.id, 'User id', {
    max: 36,
    required: true,
  });

  if (targetId === req.user.id) {
    throw new HttpError(400, 'You cannot delete your own account.');
  }

  const [[target]] = await db.query(
    'select id, name, email, role from `user` where id = ?',
    [targetId]
  );

  if (!target) {
    throw new HttpError(404, 'User not found.');
  }

  if (target.role === ROLES.ADMIN) {
    throw new HttpError(403, 'Admin accounts cannot be deleted here.');
  }

  // Stop billing before the user disappears, otherwise Stripe keeps charging.
  if (isStripeConfigured()) {
    const [subscriptions] = await db.query(
      `select stripe_subscription_id as stripeSubscriptionId
       from subscriptions
       where user_id = ?
         and stripe_subscription_id is not null
         and status in ('active', 'past_due', 'incomplete')`,
      [targetId]
    );

    for (const subscription of subscriptions) {
      try {
        await cancelStripeSubscription(subscription.stripeSubscriptionId);
      } catch (error) {
        console.error(
          `Could not cancel Stripe subscription ${subscription.stripeSubscriptionId}:`,
          error.message
        );

        throw new HttpError(
          502,
          'Could not cancel this user\'s Stripe subscription. Please retry before deleting the account.'
        );
      }
    }
  }

  await db.query('delete from `user` where id = ?', [targetId]);

  await logAdminAction(
    req.user.id,
    `Deleted ${target.role} account "${target.name}" (${target.email}).`
  ).catch((error) => console.error('Could not write admin log:', error));

  return res.json({ success: true });
});

router.get('/logs', async (req, res) => {
  const limit = integerField(req.query.limit, 'Limit', {
    min: 1,
    max: 100,
  }) ?? 50;
  const offset = integerField(req.query.offset, 'Offset', { min: 0 }) ?? 0;

  const { logs, total } = await listAdminLogs({ limit, offset });

  return res.json({
    success: true,
    logs,
    total,
    hasMore: offset + logs.length < total,
  });
});

router.get('/companies', async (req, res) => {
  const status = req.query.status;

  if (
    status !== undefined &&
    status !== 'all' &&
    !APPROVAL_STATUSES.includes(status)
  ) {
    throw new HttpError(400, 'Invalid company status filter.');
  }

  return res.json({
    success: true,
    companies: await listCompanies(status === 'all' ? null : status),
  });
});

router.patch('/companies/:id/approval', async (req, res) => {
  const id = positiveId(req.params.id);
  const status = req.body.status;

  if (!APPROVAL_STATUSES.includes(status)) {
    throw new HttpError(
      400,
      "Status must be 'pending', 'approved' or 'rejected'."
    );
  }

  const company = await getCompanyWithRecruiterById(id);

  if (!company) {
    throw new HttpError(404, 'Company not found.');
  }

  await db.query('update companies set approval_status = ? where id = ?', [
    status,
    id,
  ]);

  if (status !== company.approvalStatus) {
    const logLabel =
      status === 'approved'
        ? 'Approved'
        : status === 'rejected'
          ? 'Rejected'
          : 'Moved to pending';

    await logAdminAction(
      req.user.id,
      `${logLabel} company "${company.name}" (ID ${company.id}).`
    ).catch((error) => console.error('Could not write admin log:', error));

    if (status === 'approved' || status === 'rejected') {
      const message =
        status === 'approved'
          ? `Your company "${company.name}" has been approved. You can now post jobs.`
          : `Your company "${company.name}" was rejected. Update it and resubmit for review.`;

      await createNotification(company.recruiterUserId, message).catch(() => {});
    }
  }

  return res.json({
    success: true,
    company: await getCompanyWithRecruiterById(id),
  });
});

export default router;
