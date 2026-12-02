
import db from '../config/db.js';

const seekerProfileSelect = `
  select
    id,
    user_id as userId,
    cv_url as cvUrl,
    headline,
    bio,
    phone,
    location,
    created_at as createdAt,
    updated_at as updatedAt
  from job_seekers
`;

const recruiterProfileSelect = `
  select
    id,
    user_id as userId,
    created_at as createdAt,
    updated_at as updatedAt
  from recruiters
`;

const educationSelect = `
  select
    id,
    seeker_id as seekerId,
    degree,
    institution,
    field_of_study as fieldOfStudy,
    start_year as startYear,
    end_year as endYear,
    created_at as createdAt,
    updated_at as updatedAt
  from educations
`;

const experienceSelect = `
  select
    id,
    seeker_id as seekerId,
    job_title as jobTitle,
    company_name as companyName,
    location,
    date_format(start_date, '%Y-%m-%d') as startDate,
    date_format(end_date, '%Y-%m-%d') as endDate,
    is_current as isCurrent,
    description,
    created_at as createdAt,
    updated_at as updatedAt
  from experiences
`;

export async function ensureSeekerProfile(userId) {
  const [existing] = await db.query(
    `${seekerProfileSelect} where user_id = ?`,
    [userId]
  );

  if (existing[0]) {
    return existing[0];
  }

  try {
    await db.query('insert into job_seekers (user_id) values (?)', [userId]);
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') {
      throw error;
    }
  }

  const [created] = await db.query(
    `${seekerProfileSelect} where user_id = ?`,
    [userId]
  );

  return created[0];
}

export async function ensureRecruiterProfile(userId) {
  const [existing] = await db.query(
    `${recruiterProfileSelect} where user_id = ?`,
    [userId]
  );

  if (existing[0]) {
    return existing[0];
  }

  try {
    await db.query('insert into recruiters (user_id) values (?)', [userId]);
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') {
      throw error;
    }
  }

  const [created] = await db.query(
    `${recruiterProfileSelect} where user_id = ?`,
    [userId]
  );

  return created[0];
}

export async function getSeekerProfileById(id) {
  const [rows] = await db.query(`${seekerProfileSelect} where id = ?`, [id]);
  return rows[0] ?? null;
}

export async function getEducationById(id) {
  const [rows] = await db.query(`${educationSelect} where id = ?`, [id]);
  return rows[0] ?? null;
}

export async function getExperienceById(id) {
  const [rows] = await db.query(`${experienceSelect} where id = ?`, [id]);
  const experience = rows[0];

  if (!experience) {
    return null;
  }

  return {
    ...experience,
    isCurrent: Boolean(experience.isCurrent),
  };
}

export async function getSeekerProfilePayload(profile) {
  const [educations] = await db.query(
    `${educationSelect}
     where seeker_id = ?
     order by start_year is null, start_year desc, id desc`,
    [profile.id]
  );

  const [experiences] = await db.query(
    `${experienceSelect}
     where seeker_id = ?
     order by is_current desc, start_date is null, start_date desc, id desc`,
    [profile.id]
  );

  const [skills] = await db.query(
    `select s.id, s.name
     from skills s
     inner join seeker_skills ss on ss.skill_id = s.id
     where ss.seeker_id = ?
     order by s.name`,
    [profile.id]
  );

  return {
    ...profile,
    educations,
    experiences: experiences.map((experience) => ({
      ...experience,
      isCurrent: Boolean(experience.isCurrent),
    })),
    skills,
  };
}
