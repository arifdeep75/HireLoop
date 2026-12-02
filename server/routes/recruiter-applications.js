
import { Router } from 'express';

import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  getApplicationForCompany,
  getApplicationStatusHistory,
  listApplicationsForCompany,
  updateApplicationStatus,
} from '../services/applications.js';
import { getCompanyByRecruiterId } from '../services/companies.js';
import { createNotification } from '../services/notifications.js';
import {
  ensureRecruiterProfile,
  getSeekerProfileById,
  getSeekerProfilePayload,
} from '../services/profiles.js';
import { HttpError } from '../utils/http-error.js';
import { enumField, positiveId } from '../utils/validation.js';

const router = Router();

const APPLICATION_STATUSES = [
  'pending',
  'reviewed',
  'shortlisted',
  'interview',
  'offered',
  'hired',
  'rejected',
  'withdrawn',
];

const RECRUITER_STATUSES = [
  'reviewed',
  'shortlisted',
  'interview',
  'offered',
  'hired',
  'rejected',
];

const STATUS_LABELS = {
  reviewed: 'Reviewed',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offered: 'Offered',
  hired: 'Hired',
  rejected: 'Rejected',
};

router.use(requireAuth, requireRole(ROLES.RECRUITER));

async function getCompanyForUser(userId) {
  const recruiter = await ensureRecruiterProfile(userId);
  const company = await getCompanyByRecruiterId(recruiter.id);

  if (!company) {
    throw new HttpError(
      403,
      'Create your company profile before reviewing applicants.'
    );
  }

  return company;
}

async function getApplicationDetail(id, companyId) {
  const application = await getApplicationForCompany(id, companyId);

  if (!application) {
    throw new HttpError(404, 'Application not found.');
  }

  const profile = await getSeekerProfileById(application.seekerId);
  const seeker = profile
    ? await getSeekerProfilePayload(profile)
    : {
        id: application.seekerId,
        cvUrl: application.seekerCvUrl,
        headline: application.seekerHeadline,
        bio: null,
        phone: application.seekerPhone,
        location: application.seekerLocation,
        educations: [],
        experiences: [],
        skills: [],
      };

  return {
    ...application,
    history: await getApplicationStatusHistory(id),
    seeker: {
      ...seeker,
      name: application.seekerName,
      email: application.seekerEmail,
    },
  };
}

router.get('/', async (req, res) => {
  const company = await getCompanyForUser(req.user.id);
  const jobId = req.query.jobId
    ? positiveId(req.query.jobId, 'Job id')
    : null;
  const status = enumField(
    req.query.status,
    'Status',
    APPLICATION_STATUSES
  ) ?? null;

  return res.json({
    success: true,
    company,
    applications: await listApplicationsForCompany(company.id, {
      jobId,
      status,
    }),
  });
});

router.get('/:id', async (req, res) => {
  const id = positiveId(req.params.id);
  const company = await getCompanyForUser(req.user.id);

  return res.json({
    success: true,
    application: await getApplicationDetail(id, company.id),
  });
});

router.patch('/:id/status', async (req, res) => {
  const id = positiveId(req.params.id);
  const status = enumField(req.body.status, 'Status', RECRUITER_STATUSES, {
    required: true,
  });
  const company = await getCompanyForUser(req.user.id);
  const application = await getApplicationForCompany(id, company.id);

  if (!application) {
    throw new HttpError(404, 'Application not found.');
  }

  if (application.status === 'withdrawn') {
    throw new HttpError(
      400,
      'This application was withdrawn by the candidate.'
    );
  }

  if (application.status === status) {
    throw new HttpError(
      400,
      'This application already has that status.'
    );
  }

  await updateApplicationStatus(id, status);

  await createNotification(
    application.seekerUserId,
    `Your application for "${application.jobTitle}" is now ${STATUS_LABELS[status]}.`
  ).catch(() => {});

  return res.json({
    success: true,
    application: await getApplicationDetail(id, company.id),
  });
});

export default router;
