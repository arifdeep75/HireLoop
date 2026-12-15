
import { Router } from 'express';

import { getPublicJobById, searchJobs } from '../services/jobs.js';
import { HttpError } from '../utils/http-error.js';
import {
  enumField,
  integerField,
  positiveId,
  stringField,
} from '../utils/validation.js';

const router = Router();

const JOB_TYPES = ['full_time', 'part_time', 'contract', 'internship', 'freelance'];
const EXPERIENCE_LEVELS = ['entry', 'mid', 'senior', 'lead'];

// Job browsing is public (read-only). Only published jobs from approved
// companies are returned by the service layer.

function readFilters(query) {
  const search = stringField(query.search, 'Search', { max: 100 });
  const location = stringField(query.location, 'Location', { max: 160 });
  const categoryId = query.categoryId
    ? positiveId(query.categoryId, 'Category')
    : null;
  const jobType =
    enumField(query.jobType, 'Job type', JOB_TYPES) ?? null;
  const experienceLevel =
    enumField(query.experienceLevel, 'Experience level', EXPERIENCE_LEVELS) ??
    null;
  const page = integerField(query.page, 'Page', { min: 1 }) ?? 1;
  const limit =
    integerField(query.limit, 'Limit', { min: 1, max: 50 }) ?? 20;

  return {
    search: search ?? null,
    location: location ?? null,
    categoryId,
    jobType,
    experienceLevel,
    page,
    limit,
  };
}

router.get('/', async (req, res) => {
  const filters = readFilters(req.query);
  const { jobs, total } = await searchJobs(filters);

  return res.json({
    success: true,
    jobs,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    },
  });
});

router.get('/:id', async (req, res) => {
  const id = positiveId(req.params.id);
  const job = await getPublicJobById(id);

  if (!job) {
    throw new HttpError(404, 'Job not found.');
  }

  return res.json({ success: true, job });
});

export default router;
