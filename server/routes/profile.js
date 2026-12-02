
import { Router } from 'express';

import db from '../config/db.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  ensureRecruiterProfile,
  ensureSeekerProfile,
  getEducationById,
  getExperienceById,
  getSeekerProfileById,
  getSeekerProfilePayload,
} from '../services/profiles.js';
import { HttpError } from '../utils/http-error.js';
import {
  booleanField,
  dateField,
  idArray,
  integerField,
  positiveId,
  stringField,
  urlField,
} from '../utils/validation.js';

const router = Router();

router.use(requireAuth);

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    image: user.image ?? null,
  };
}

function readEducation(body) {
  const degree = stringField(body.degree, 'Degree', {
    max: 160,
    required: true,
  });
  const institution = stringField(body.institution, 'Institution', {
    max: 200,
  });
  const fieldOfStudy = stringField(body.fieldOfStudy, 'Field of study', {
    max: 160,
  });
  const startYear = integerField(body.startYear, 'Start year', {
    min: 1950,
    max: 2100,
  });
  const endYear = integerField(body.endYear, 'End year', {
    min: 1950,
    max: 2100,
  });

  if (startYear != null && endYear != null && endYear < startYear) {
    throw new HttpError(400, 'End year cannot be before start year.');
  }

  return {
    degree,
    institution: institution ?? null,
    fieldOfStudy: fieldOfStudy ?? null,
    startYear: startYear ?? null,
    endYear: endYear ?? null,
  };
}

function readExperience(body) {
  const jobTitle = stringField(body.jobTitle, 'Job title', {
    max: 160,
    required: true,
  });
  const companyName = stringField(body.companyName, 'Company name', {
    max: 200,
  });
  const location = stringField(body.location, 'Location', { max: 160 });
  const startDate = dateField(body.startDate, 'Start date');
  const endDate = dateField(body.endDate, 'End date');
  const isCurrent = booleanField(body.isCurrent, 'Current position');
  const description = stringField(body.description, 'Description', {
    max: 2000,
  });
  const finalEndDate = isCurrent ? null : (endDate ?? null);

  if (startDate && finalEndDate && finalEndDate < startDate) {
    throw new HttpError(400, 'End date cannot be before start date.');
  }

  return {
    jobTitle,
    companyName: companyName ?? null,
    location: location ?? null,
    startDate: startDate ?? null,
    endDate: finalEndDate,
    isCurrent,
    description: description ?? null,
  };
}

router.get('/', async (req, res) => {
  if (req.user.role === ROLES.SEEKER) {
    const profile = await ensureSeekerProfile(req.user.id);

    return res.json({
      success: true,
      role: ROLES.SEEKER,
      user: publicUser(req.user),
      profile: await getSeekerProfilePayload(profile),
    });
  }

  if (req.user.role === ROLES.RECRUITER) {
    const profile = await ensureRecruiterProfile(req.user.id);

    return res.json({
      success: true,
      role: ROLES.RECRUITER,
      user: publicUser(req.user),
      profile,
    });
  }

  throw new HttpError(403, 'No profile is available for this role.');
});

router.put('/', requireRole(ROLES.SEEKER), async (req, res) => {
  const headline = stringField(req.body.headline, 'Headline', { max: 160 });
  const bio = stringField(req.body.bio, 'Bio', { max: 2000 });
  const phone = stringField(req.body.phone, 'Phone', { max: 32 });
  const location = stringField(req.body.location, 'Location', { max: 160 });
  const cvUrl = urlField(req.body.cvUrl, 'CV URL');

  const updates = [];
  const values = [];

  if (headline !== undefined) {
    updates.push('headline = ?');
    values.push(headline);
  }

  if (bio !== undefined) {
    updates.push('bio = ?');
    values.push(bio);
  }

  if (phone !== undefined) {
    updates.push('phone = ?');
    values.push(phone);
  }

  if (location !== undefined) {
    updates.push('location = ?');
    values.push(location);
  }

  if (cvUrl !== undefined) {
    updates.push('cv_url = ?');
    values.push(cvUrl);
  }

  if (updates.length === 0) {
    throw new HttpError(400, 'No profile fields were provided.');
  }

  const profile = await ensureSeekerProfile(req.user.id);

  await db.query(
    `update job_seekers set ${updates.join(', ')} where id = ?`,
    [...values, profile.id]
  );

  return res.json({
    success: true,
    profile: await getSeekerProfilePayload(
      await getSeekerProfileById(profile.id)
    ),
  });
});

router.post('/educations', requireRole(ROLES.SEEKER), async (req, res) => {
  const input = readEducation(req.body);
  const profile = await ensureSeekerProfile(req.user.id);

  const [result] = await db.query(
    `insert into educations
       (seeker_id, degree, institution, field_of_study, start_year, end_year)
     values (?, ?, ?, ?, ?, ?)`,
    [
      profile.id,
      input.degree,
      input.institution,
      input.fieldOfStudy,
      input.startYear,
      input.endYear,
    ]
  );

  return res.status(201).json({
    success: true,
    education: await getEducationById(result.insertId),
  });
});

router.put(
  '/educations/:id',
  requireRole(ROLES.SEEKER),
  async (req, res) => {
    const id = positiveId(req.params.id);
    const input = readEducation(req.body);
    const profile = await ensureSeekerProfile(req.user.id);

    const [existing] = await db.query(
      'select id from educations where id = ? and seeker_id = ?',
      [id, profile.id]
    );

    if (!existing[0]) {
      throw new HttpError(404, 'Education not found.');
    }

    await db.query(
      `update educations
       set degree = ?, institution = ?, field_of_study = ?,
           start_year = ?, end_year = ?
       where id = ? and seeker_id = ?`,
      [
        input.degree,
        input.institution,
        input.fieldOfStudy,
        input.startYear,
        input.endYear,
        id,
        profile.id,
      ]
    );

    return res.json({
      success: true,
      education: await getEducationById(id),
    });
  }
);

router.delete(
  '/educations/:id',
  requireRole(ROLES.SEEKER),
  async (req, res) => {
    const id = positiveId(req.params.id);
    const profile = await ensureSeekerProfile(req.user.id);

    const [result] = await db.query(
      'delete from educations where id = ? and seeker_id = ?',
      [id, profile.id]
    );

    if (result.affectedRows === 0) {
      throw new HttpError(404, 'Education not found.');
    }

    return res.json({ success: true });
  }
);

router.post('/experiences', requireRole(ROLES.SEEKER), async (req, res) => {
  const input = readExperience(req.body);
  const profile = await ensureSeekerProfile(req.user.id);

  const [result] = await db.query(
    `insert into experiences
       (seeker_id, job_title, company_name, location, start_date, end_date,
        is_current, description)
     values (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      profile.id,
      input.jobTitle,
      input.companyName,
      input.location,
      input.startDate,
      input.endDate,
      input.isCurrent ? 1 : 0,
      input.description,
    ]
  );

  return res.status(201).json({
    success: true,
    experience: await getExperienceById(result.insertId),
  });
});

router.put(
  '/experiences/:id',
  requireRole(ROLES.SEEKER),
  async (req, res) => {
    const id = positiveId(req.params.id);
    const input = readExperience(req.body);
    const profile = await ensureSeekerProfile(req.user.id);

    const [existing] = await db.query(
      'select id from experiences where id = ? and seeker_id = ?',
      [id, profile.id]
    );

    if (!existing[0]) {
      throw new HttpError(404, 'Experience not found.');
    }

    await db.query(
      `update experiences
       set job_title = ?, company_name = ?, location = ?,
           start_date = ?, end_date = ?, is_current = ?, description = ?
       where id = ? and seeker_id = ?`,
      [
        input.jobTitle,
        input.companyName,
        input.location,
        input.startDate,
        input.endDate,
        input.isCurrent ? 1 : 0,
        input.description,
        id,
        profile.id,
      ]
    );

    return res.json({
      success: true,
      experience: await getExperienceById(id),
    });
  }
);

router.delete(
  '/experiences/:id',
  requireRole(ROLES.SEEKER),
  async (req, res) => {
    const id = positiveId(req.params.id);
    const profile = await ensureSeekerProfile(req.user.id);

    const [result] = await db.query(
      'delete from experiences where id = ? and seeker_id = ?',
      [id, profile.id]
    );

    if (result.affectedRows === 0) {
      throw new HttpError(404, 'Experience not found.');
    }

    return res.json({ success: true });
  }
);

router.put('/skills', requireRole(ROLES.SEEKER), async (req, res) => {
  const skillIds = idArray(req.body.skillIds, 'Skill ids');
  const profile = await ensureSeekerProfile(req.user.id);

  if (skillIds.length > 0) {
    const placeholders = skillIds.map(() => '?').join(', ');
    const [found] = await db.query(
      `select id from skills where id in (${placeholders})`,
      skillIds
    );

    if (found.length !== skillIds.length) {
      throw new HttpError(400, 'One or more skills do not exist.');
    }
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    await connection.query(
      'delete from seeker_skills where seeker_id = ?',
      [profile.id]
    );

    if (skillIds.length > 0) {
      const rows = skillIds.map((skillId) => [profile.id, skillId]);
      await connection.query(
        'insert into seeker_skills (seeker_id, skill_id) values ?',
        [rows]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  const [skills] = await db.query(
    `select s.id, s.name
     from skills s
     inner join seeker_skills ss on ss.skill_id = s.id
     where ss.seeker_id = ?
     order by s.name`,
    [profile.id]
  );

  return res.json({ success: true, skills });
});

export default router;
