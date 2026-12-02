
import { Router } from 'express';

import db from '../config/db.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  getCompanyWithRecruiterById,
  listCompanies,
} from '../services/companies.js';
import { createNotification } from '../services/notifications.js';
import { HttpError } from '../utils/http-error.js';
import { positiveId } from '../utils/validation.js';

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

  if (
    status !== company.approvalStatus &&
    (status === 'approved' || status === 'rejected')
  ) {
    const message =
      status === 'approved'
        ? `Your company "${company.name}" has been approved. You can now post jobs.`
        : `Your company "${company.name}" was rejected. Update it and resubmit for review.`;

    await createNotification(company.recruiterUserId, message).catch(() => {});
  }

  return res.json({
    success: true,
    company: await getCompanyWithRecruiterById(id),
  });
});

export default router;
