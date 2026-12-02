
import db from '../config/db.js';

const jobSelect = `
  select
    j.id,
    j.company_id as companyId,
    j.category_id as categoryId,
    c.name as categoryName,
    j.title,
    j.description,
    j.location,
    j.job_type as jobType,
    j.experience_level as experienceLevel,
    j.salary_min as salaryMin,
    j.salary_max as salaryMax,
    date_format(j.deadline, '%Y-%m-%d') as deadline,
    j.status,
    j.created_at as createdAt,
    j.updated_at as updatedAt
  from jobs j
  inner join job_categories c on c.id = j.category_id
`;

export async function listCategories() {
  const [rows] = await db.query(
    'select id, name from job_categories order by name'
  );

  return rows;
}

export async function getCategoryById(id) {
  const [rows] = await db.query(
    'select id, name from job_categories where id = ?',
    [id]
  );

  return rows[0] ?? null;
}

export async function getJobById(id) {
  const [rows] = await db.query(`${jobSelect} where j.id = ?`, [id]);
  return rows[0] ?? null;
}

export async function getJobSkills(jobId) {
  const [rows] = await db.query(
    `select s.id, s.name
     from skills s
     inner join job_skills js on js.skill_id = s.id
     where js.job_id = ?
     order by s.name`,
    [jobId]
  );

  return rows;
}

export async function getJobWithSkillsById(id) {
  const job = await getJobById(id);

  if (!job) {
    return null;
  }

  return {
    ...job,
    skills: await getJobSkills(id),
  };
}

export async function listJobsByCompany(companyId) {
  const [rows] = await db.query(
    `select
       j.id,
       j.company_id as companyId,
       j.category_id as categoryId,
       c.name as categoryName,
       j.title,
       j.location,
       j.job_type as jobType,
       j.experience_level as experienceLevel,
       j.salary_min as salaryMin,
       j.salary_max as salaryMax,
       date_format(j.deadline, '%Y-%m-%d') as deadline,
       j.status,
       j.created_at as createdAt,
       (select count(*) from job_skills js where js.job_id = j.id)
         as skillCount
     from jobs j
     inner join job_categories c on c.id = j.category_id
     where j.company_id = ?
     order by j.created_at desc`,
    [companyId]
  );

  return rows;
}

export async function createJob(companyId, input) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      `insert into jobs
         (company_id, category_id, title, description, location, job_type,
          experience_level, salary_min, salary_max, deadline, status)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
      [
        companyId,
        input.categoryId,
        input.title,
        input.description,
        input.location,
        input.jobType,
        input.experienceLevel,
        input.salaryMin,
        input.salaryMax,
        input.deadline,
      ]
    );

    if (input.skillIds.length > 0) {
      const rows = input.skillIds.map((skillId) => [
        result.insertId,
        skillId,
      ]);
      await connection.query(
        'insert into job_skills (job_id, skill_id) values ?',
        [rows]
      );
    }

    await connection.commit();

    return getJobWithSkillsById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateJob(id, input) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query(
      `update jobs
       set category_id = ?, title = ?, description = ?, location = ?,
           job_type = ?, experience_level = ?, salary_min = ?,
           salary_max = ?, deadline = ?
       where id = ?`,
      [
        input.categoryId,
        input.title,
        input.description,
        input.location,
        input.jobType,
        input.experienceLevel,
        input.salaryMin,
        input.salaryMax,
        input.deadline,
        id,
      ]
    );

    await connection.query('delete from job_skills where job_id = ?', [id]);

    if (input.skillIds.length > 0) {
      const rows = input.skillIds.map((skillId) => [id, skillId]);
      await connection.query(
        'insert into job_skills (job_id, skill_id) values ?',
        [rows]
      );
    }

    await connection.commit();

    return getJobWithSkillsById(id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function setJobStatus(id, status) {
  await db.query('update jobs set status = ? where id = ?', [status, id]);
  return getJobById(id);
}

export async function deleteJob(id) {
  const [result] = await db.query('delete from jobs where id = ?', [id]);
  return result.affectedRows > 0;
}

export async function getJobOwnerUserId(jobId) {
  const [rows] = await db.query(
    `select r.user_id as userId
     from jobs j
     inner join companies c on c.id = j.company_id
     inner join recruiters r on r.id = c.recruiter_id
     where j.id = ?`,
    [jobId]
  );

  return rows[0]?.userId ?? null;
}

export async function searchJobs({
  search,
  categoryId,
  jobType,
  experienceLevel,
  location,
  page,
  limit,
}) {
  const conditions = [
    "j.status = 'published'",
    "comp.approval_status = 'approved'",
  ];
  const params = [];

  if (search) {
    const like = `%${search}%`;
    conditions.push(
      '(j.title like ? or comp.name like ? or j.description like ?)'
    );
    params.push(like, like, like);
  }

  if (categoryId) {
    conditions.push('j.category_id = ?');
    params.push(categoryId);
  }

  if (jobType) {
    conditions.push('j.job_type = ?');
    params.push(jobType);
  }

  if (experienceLevel) {
    conditions.push('j.experience_level = ?');
    params.push(experienceLevel);
  }

  if (location) {
    conditions.push('j.location like ?');
    params.push(`%${location}%`);
  }

  const whereSql = conditions.join(' and ');

  const [[countRow]] = await db.query(
    `select count(*) as total
     from jobs j
     inner join companies comp on comp.id = j.company_id
     where ${whereSql}`,
    params
  );

  const total = countRow.total;
  const offset = (page - 1) * limit;

  const [rows] = await db.query(
    `select
       j.id,
       j.title,
       j.location,
       j.job_type as jobType,
       j.experience_level as experienceLevel,
       j.salary_min as salaryMin,
       j.salary_max as salaryMax,
       date_format(j.deadline, '%Y-%m-%d') as deadline,
       j.created_at as createdAt,
       j.category_id as categoryId,
       c.name as categoryName,
       comp.id as companyId,
       comp.name as companyName,
       (select count(*) from job_skills js where js.job_id = j.id)
         as skillCount
     from jobs j
     inner join companies comp on comp.id = j.company_id
     inner join job_categories c on c.id = j.category_id
     where ${whereSql}
     order by j.created_at desc
     limit ? offset ?`,
    [...params, limit, offset]
  );

  return { jobs: rows, total };
}

export async function getPublicJobById(id) {
  const [rows] = await db.query(
    `select
       j.id,
       j.company_id as companyId,
       comp.name as companyName,
       j.category_id as categoryId,
       c.name as categoryName,
       j.title,
       j.description,
       j.location,
       j.job_type as jobType,
       j.experience_level as experienceLevel,
       j.salary_min as salaryMin,
       j.salary_max as salaryMax,
       date_format(j.deadline, '%Y-%m-%d') as deadline,
       j.status,
       j.created_at as createdAt,
       j.updated_at as updatedAt
     from jobs j
     inner join companies comp on comp.id = j.company_id
     inner join job_categories c on c.id = j.category_id
     where j.id = ?
       and j.status = 'published'
       and comp.approval_status = 'approved'`,
    [id]
  );

  const job = rows[0];

  if (!job) {
    return null;
  }

  return {
    ...job,
    skills: await getJobSkills(id),
  };
}
