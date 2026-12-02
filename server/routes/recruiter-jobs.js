
import { Router } from 'express';

import db from '../config/db.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getCompanyByRecruiterId } from '../services/companies.js';
import {
  createJob,
  deleteJob,
  getCategoryById,
  getJobById,
  getJobWithSkillsById,
  listJobsByCompany,
  setJobStatus,
  updateJob,
} from '../services/jobs.js';
import { ensureRecruiterProfile } from '../services/profiles.js';
import { HttpError } from '../utils/http-error.js';
import {
  dateField,
  enumField,
  idArray,
  integerField,
  positiveId,
  stringField,
} from '../utils/validation.js';

const router = Router();

const JOB_TYPES = ['full_time', 'part_time', 'contract', 'internship', 'freelance'];
const EXPERIENCE_LEVELS = ['entry', 'mid', 'senior', 'lead'];
const JOB_STATUSES = ['published', 'closed'];

router.use(requireAuth, requireRole(ROLES.RECRUITER));

async function getCompanyForUser(userId) {
  const recruiter = await ensureRecruiterProfile(userId);
  return getCompanyByRecruiterId(recruiter.id);
}

async function requireApprovedCompany(userId) {
  const company = await getCompanyForUser(userId);

  if (!company) {
    throw new HttpError(
      403,
      'Create your company profile before posting jobs.'
    );
  }

  if (company.approvalStatus !== 'approved') {
    throw new HttpError(
      403,
      'Your company must be approved by an admin before posting jobs.'
    );
  }

  return company;
}

async function getOwnedJob(id, companyId) {
  const job = await getJobById(id);

  if (!job || job.companyId !== companyId) {
    throw new HttpError(404, 'Job not found.');
  }

  return job;
}

function readJob(body) {
  const title = stringField(body.title, 'Job title', {
    max: 200,
    required: true,
  });
  const description = stringField(body.description, 'Description', {
    max: 5000,
  });
  const location = stringField(body.location, 'Location', { max: 160 });
  const categoryId = positiveId(body.categoryId, 'Category');
  const jobType = enumField(body.jobType, 'Job type', JOB_TYPES, {
    required: true,
  });
  const experienceLevel = enumField(
    body.experienceLevel,
    'Experience level',
    EXPERIENCE_LEVELS
  );
  const salaryMin = integerField(body.salaryMin, 'Minimum salary', {
    min: 0,
    max: 100000000,
  });
  const salaryMax = integerField(body.salaryMax, 'Maximum salary', {
    min: 0,
    max: 100000000,
  });
  const deadline = dateField(body.deadline, 'Deadline');
  const skillIds = idArray(body.skillIds ?? [], 'Skill ids', { max: 30 });

  if (
    salaryMin != null &&
    salaryMax != null &&
    salaryMax < salaryMin
  ) {
    throw new HttpError(
      400,
      'Maximum salary cannot be less than minimum salary.'
    );
  }

  return {
    title,
    description: description ?? null,
    location: location ?? null,
    categoryId,
    jobType,
    experienceLevel: experienceLevel ?? null,
    salaryMin: salaryMin ?? null,
    salaryMax: salaryMax ?? null,
    deadline: deadline ?? null,
    skillIds,
  };
}

async function assertCategoryExists(categoryId) {
  if (!(await getCategoryById(categoryId))) {
    throw new HttpError(400, 'Selected category does not exist.');
  }
}

async function assertSkillsExist(skillIds) {
  if (skillIds.length === 0) {
    return;
  }

  const placeholders = skillIds.map(() => '?').join(', ');
  const [found] = await db.query(
    `select id from skills where id in (${placeholders})`,
    skillIds
  );

  if (found.length !== skillIds.length) {
    throw new HttpError(400, 'One or more skills do not exist.');
  }
}

router.get('/', async (req, res) => {
  const company = await getCompanyForUser(req.user.id);

  return res.json({
    success: true,
    company,
    jobs: company ? await listJobsByCompany(company.id) : [],
  });
});

router.post('/', async (req, res) => {
  const company = await requireApprovedCompany(req.user.id);
  const input = readJob(req.body);

  await assertCategoryExists(input.categoryId);
  await assertSkillsExist(input.skillIds);

  return res.status(201).json({
    success: true,
    job: await createJob(company.id, input),
  });
});

router.get('/:id', async (req, res) => {
  const id = positiveId(req.params.id);
  const company = await getCompanyForUser(req.user.id);

  if (!company) {
    throw new HttpError(404, 'Job not found.');
  }

  await getOwnedJob(id, company.id);

  return res.json({
    success: true,
    job: await getJobWithSkillsById(id),
  });
});

router.put('/:id', async (req, res) => {
  const id = positiveId(req.params.id);
  const company = await requireApprovedCompany(req.user.id);

  await getOwnedJob(id, company.id);

  const input = readJob(req.body);

  await assertCategoryExists(input.categoryId);
  await assertSkillsExist(input.skillIds);

  return res.json({
    success: true,
    job: await updateJob(id, input),
  });
});

router.patch('/:id/status', async (req, res) => {
  const id = positiveId(req.params.id);
  const status = enumField(req.body.status, 'Status', JOB_STATUSES, {
    required: true,
  });
  const company = await getCompanyForUser(req.user.id);

  if (!company) {
    throw new HttpError(404, 'Job not found.');
  }

  await getOwnedJob(id, company.id);

  return res.json({
    success: true,
    job: await setJobStatus(id, status),
  });
});

router.delete('/:id', async (req, res) => {
  const id = positiveId(req.params.id);
  const company = await getCompanyForUser(req.user.id);

  if (!company) {
    throw new HttpError(404, 'Job not found.');
  }

  await getOwnedJob(id, company.id);

  return res.json({ success: true, deleted: await deleteJob(id) });
});

export default router;
