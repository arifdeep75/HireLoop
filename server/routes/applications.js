
import { Router } from 'express';

import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  createApplication,
  getApplicationForJob,
  getApplicationWithHistory,
  listAppliedJobIds,
  listApplicationsBySeeker,
} from '../services/applications.js';
import { getPublicJobById, getJobOwnerUserId } from '../services/jobs.js';
import { ensureSeekerProfile } from '../services/profiles.js';
import { createNotification } from '../services/notifications.js';
import { HttpError } from '../utils/http-error.js';
import { positiveId } from '../utils/validation.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.SEEKER));

async function getSeekerId(userId) {
  const seeker = await ensureSeekerProfile(userId);
  return seeker.id;
}

async function requireVisibleJob(jobId) {
  const job = await getPublicJobById(jobId);

  if (!job) {
    throw new HttpError(404, 'Job not found.');
  }

  return job;
}

// A deadline like "2026-03-01" stays open until the end of that day (UTC).
function isDeadlinePassed(deadline) {
  if (!deadline) {
    return false;
  }

  const endOfDay = new Date(`${String(deadline).slice(0, 10)}T23:59:59.999Z`);

  return Number.isFinite(endOfDay.getTime()) && endOfDay.getTime() < Date.now();
}

router.get('/', async (req, res) => {
  const seekerId = await getSeekerId(req.user.id);

  return res.json({
    success: true,
    applications: await listApplicationsBySeeker(seekerId),
  });
});

router.get('/ids', async (req, res) => {
  const seekerId = await getSeekerId(req.user.id);

  return res.json({
    success: true,
    jobIds: await listAppliedJobIds(seekerId),
  });
});

router.get('/job/:jobId', async (req, res) => {
  const jobId = positiveId(req.params.jobId, 'Job id');
  const seekerId = await getSeekerId(req.user.id);
  const application = await getApplicationForJob(seekerId, jobId);

  return res.json({
    success: true,
    applied: Boolean(application),
    application: application ?? null,
  });
});

router.post('/', async (req, res) => {
  const jobId = positiveId(req.body.jobId, 'Job id');
  const seekerId = await getSeekerId(req.user.id);

  const job = await requireVisibleJob(jobId);

  if (isDeadlinePassed(job.deadline)) {
    throw new HttpError(
      400,
      'This job is no longer accepting applications.'
    );
  }

  if (await getApplicationForJob(seekerId, jobId)) {
    throw new HttpError(409, 'You have already applied to this job.');
  }

  try {
    const application = await createApplication(seekerId, jobId);
    const recruiterUserId = await getJobOwnerUserId(jobId);

    await createNotification(
      recruiterUserId,
      `${req.user.name} applied for "${job.title}".`
    ).catch(() => {});

    return res.status(201).json({ success: true, application });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'You have already applied to this job.');
    }

    throw error;
  }
});

router.get('/:id', async (req, res) => {
  const id = positiveId(req.params.id);
  const seekerId = await getSeekerId(req.user.id);
  const application = await getApplicationWithHistory(id, seekerId);

  if (!application) {
    throw new HttpError(404, 'Application not found.');
  }

  return res.json({ success: true, application });
});

export default router;
