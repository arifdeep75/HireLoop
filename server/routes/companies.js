
import { Router } from 'express';

import db from '../config/db.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getCompanyByRecruiterId } from '../services/companies.js';
import { ensureRecruiterProfile } from '../services/profiles.js';
import { stringField } from '../utils/validation.js';

const router = Router();

router.use(requireAuth);

router.get('/me', requireRole(ROLES.RECRUITER), async (req, res) => {
  const recruiter = await ensureRecruiterProfile(req.user.id);
  const company = await getCompanyByRecruiterId(recruiter.id);

  return res.json({ success: true, company });
});

router.put('/me', requireRole(ROLES.RECRUITER), async (req, res) => {
  const name = stringField(req.body.name, 'Company name', {
    max: 200,
    required: true,
  });

  const recruiter = await ensureRecruiterProfile(req.user.id);
  const existing = await getCompanyByRecruiterId(recruiter.id);

  if (!existing) {
    await db.query(
      `insert into companies (recruiter_id, name, approval_status)
       values (?, ?, 'pending')`,
      [recruiter.id, name]
    );

    return res.status(201).json({
      success: true,
      company: await getCompanyByRecruiterId(recruiter.id),
    });
  }

  // Changing the company name or resubmitting a rejected company
  // sends it back to the admin approval queue.
  if (existing.name !== name || existing.approvalStatus === 'rejected') {
    await db.query(
      `update companies
       set name = ?, approval_status = 'pending'
       where id = ?`,
      [name, existing.id]
    );
  }

  return res.json({
    success: true,
    company: await getCompanyByRecruiterId(recruiter.id),
  });
});

export default router;
