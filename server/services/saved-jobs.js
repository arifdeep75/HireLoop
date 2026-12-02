
import db from '../config/db.js';

const savedJobSelect = `
  select
    j.id,
    j.title,
    j.location,
    j.job_type as jobType,
    j.experience_level as experienceLevel,
    j.salary_min as salaryMin,
    j.salary_max as salaryMax,
    date_format(j.deadline, '%Y-%m-%d') as deadline,
    j.status,
    j.category_id as categoryId,
    c.name as categoryName,
    comp.id as companyId,
    comp.name as companyName,
    sj.saved_at as savedAt
  from saved_jobs sj
  inner join jobs j on j.id = sj.job_id
  inner join companies comp on comp.id = j.company_id
  inner join job_categories c on c.id = j.category_id
`;

export async function listSavedJobs(seekerId) {
  const [rows] = await db.query(
    `${savedJobSelect}
     where sj.seeker_id = ?
       and j.status = 'published'
       and comp.approval_status = 'approved'
     order by sj.saved_at desc, sj.job_id desc`,
    [seekerId]
  );

  return rows;
}

export async function listSavedJobIds(seekerId) {
  const [rows] = await db.query(
    'select job_id as jobId from saved_jobs where seeker_id = ?',
    [seekerId]
  );

  return rows.map((row) => row.jobId);
}

export async function isJobSaved(seekerId, jobId) {
  const [rows] = await db.query(
    'select 1 from saved_jobs where seeker_id = ? and job_id = ? limit 1',
    [seekerId, jobId]
  );

  return rows.length > 0;
}

export async function saveJob(seekerId, jobId) {
  await db.query(
    'insert ignore into saved_jobs (seeker_id, job_id) values (?, ?)',
    [seekerId, jobId]
  );

  return true;
}

export async function unsaveJob(seekerId, jobId) {
  const [result] = await db.query(
    'delete from saved_jobs where seeker_id = ? and job_id = ?',
    [seekerId, jobId]
  );

  return result.affectedRows > 0;
}
