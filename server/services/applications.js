
import db from '../config/db.js';

const applicationSelect = `
  select
    a.id,
    a.seeker_id as seekerId,
    a.job_id as jobId,
    a.status,
    a.created_at as createdAt,
    a.updated_at as updatedAt,
    j.title as jobTitle,
    j.location,
    j.job_type as jobType,
    j.experience_level as experienceLevel,
    j.salary_min as salaryMin,
    j.salary_max as salaryMax,
    date_format(j.deadline, '%Y-%m-%d') as deadline,
    j.category_id as categoryId,
    c.name as categoryName,
    comp.id as companyId,
    comp.name as companyName
  from applications a
  inner join jobs j on j.id = a.job_id
  inner join companies comp on comp.id = j.company_id
  inner join job_categories c on c.id = j.category_id
`;

export async function listApplicationsBySeeker(seekerId) {
  const [rows] = await db.query(
    `${applicationSelect}
     where a.seeker_id = ?
     order by a.created_at desc, a.id desc`,
    [seekerId]
  );

  return rows;
}

export async function getApplicationById(id) {
  const [rows] = await db.query(`${applicationSelect} where a.id = ?`, [id]);
  return rows[0] ?? null;
}

export async function getApplicationForSeeker(id, seekerId) {
  const [rows] = await db.query(
    `${applicationSelect} where a.id = ? and a.seeker_id = ?`,
    [id, seekerId]
  );

  return rows[0] ?? null;
}

export async function getApplicationStatusHistory(applicationId) {
  const [rows] = await db.query(
    `select id, status, changed_at as changedAt
     from application_status_history
     where application_id = ?
     order by changed_at asc, id asc`,
    [applicationId]
  );

  return rows;
}

export async function getApplicationWithHistory(id, seekerId) {
  const application = await getApplicationForSeeker(id, seekerId);

  if (!application) {
    return null;
  }

  return {
    ...application,
    history: await getApplicationStatusHistory(id),
  };
}

export async function listAppliedJobIds(seekerId) {
  const [rows] = await db.query(
    'select job_id as jobId from applications where seeker_id = ?',
    [seekerId]
  );

  return rows.map((row) => row.jobId);
}

export async function getApplicationForJob(seekerId, jobId) {
  const [rows] = await db.query(
    `select id, status, created_at as createdAt
     from applications
     where seeker_id = ? and job_id = ?`,
    [seekerId, jobId]
  );

  return rows[0] ?? null;
}

export async function createApplication(seekerId, jobId) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      `insert into applications (seeker_id, job_id, status)
       values (?, ?, 'pending')`,
      [seekerId, jobId]
    );

    await connection.query(
      `insert into application_status_history (application_id, status)
       values (?, 'pending')`,
      [result.insertId]
    );

    await connection.commit();

    return getApplicationById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const companyApplicationSelect = `
  select
    a.id,
    a.status,
    a.created_at as createdAt,
    a.updated_at as updatedAt,
    a.seeker_id as seekerId,
    a.job_id as jobId,
    j.title as jobTitle,
    j.location,
    j.job_type as jobType,
    j.experience_level as experienceLevel,
    j.salary_min as salaryMin,
    j.salary_max as salaryMax,
    date_format(j.deadline, '%Y-%m-%d') as deadline,
    j.status as jobStatus,
    c.name as categoryName,
    comp.id as companyId,
    comp.name as companyName,
    js.headline as seekerHeadline,
    js.location as seekerLocation,
    js.phone as seekerPhone,
    js.cv_url as seekerCvUrl,
    u.id as seekerUserId,
    u.name as seekerName,
    u.email as seekerEmail
  from applications a
  inner join jobs j on j.id = a.job_id
  inner join companies comp on comp.id = j.company_id
  inner join job_categories c on c.id = j.category_id
  inner join job_seekers js on js.id = a.seeker_id
  inner join \`user\` u on u.id = js.user_id
`;

export async function listApplicationsForCompany(
  companyId,
  { jobId = null, status = null } = {}
) {
  const conditions = ['comp.id = ?'];
  const params = [companyId];

  if (jobId) {
    conditions.push('a.job_id = ?');
    params.push(jobId);
  }

  if (status) {
    conditions.push('a.status = ?');
    params.push(status);
  }

  const [rows] = await db.query(
    `${companyApplicationSelect}
     where ${conditions.join(' and ')}
     order by a.created_at desc, a.id desc`,
    params
  );

  return rows;
}

export async function getApplicationForCompany(id, companyId) {
  const [rows] = await db.query(
    `${companyApplicationSelect}
     where a.id = ? and comp.id = ?`,
    [id, companyId]
  );

  return rows[0] ?? null;
}

export async function updateApplicationStatus(id, status) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query('update applications set status = ? where id = ?', [
      status,
      id,
    ]);

    await connection.query(
      `insert into application_status_history (application_id, status)
       values (?, ?)`,
      [id, status]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
