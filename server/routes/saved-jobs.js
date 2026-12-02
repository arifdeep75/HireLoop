
import { Router } from 'express';

import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getPublicJobById } from '../services/jobs.js';
import { ensureSeekerProfile } from '../services/profiles.js';
import {
  isJobSaved,
  listSavedJobIds,
  listSavedJobs,
  saveJob,
  unsaveJob,
} from '../services/saved-jobs.js';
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

router.get('/', async (req, res) => {
  const seekerId = await getSeekerId(req.user.id);

  return res.json({
    success: true,
    jobs: await listSavedJobs(seekerId),
  });
});

router.get('/ids', async (req, res) => {
  const seekerId = await getSeekerId(req.user.id);

  return res.json({
    success: true,
    jobIds: await listSavedJobIds(seekerId),
  });
});

router.post('/:jobId', async (req, res) => {
  const jobId = positiveId(req.params.jobId, 'Job id');
  const seekerId = await getSeekerId(req.user.id);

  await requireVisibleJob(jobId);
  await saveJob(seekerId, jobId);

  return res.status(201).json({ success: true, saved: true });
});

router.delete('/:jobId', async (req, res) => {
  const jobId = positiveId(req.params.jobId, 'Job id');
  const seekerId = await getSeekerId(req.user.id);

  return res.json({
    success: true,
    removed: await unsaveJob(seekerId, jobId),
  });
});

router.get('/:jobId/status', async (req, res) => {
  const jobId = positiveId(req.params.jobId, 'Job id');
  const seekerId = await getSeekerId(req.user.id);

  return res.json({
    success: true,
    saved: await isJobSaved(seekerId, jobId),
  });
});

export default router;
