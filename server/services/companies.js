
import db from '../config/db.js';

const companySelect = `
  select
    c.id,
    c.recruiter_id as recruiterId,
    c.name,
    c.approval_status as approvalStatus,
    c.created_at as createdAt,
    c.updated_at as updatedAt
  from companies c
`;

export async function getCompanyByRecruiterId(recruiterId) {
  const [rows] = await db.query(`${companySelect} where c.recruiter_id = ?`, [
    recruiterId,
  ]);

  return rows[0] ?? null;
}

export async function getCompanyWithRecruiterById(id) {
  const [rows] = await db.query(
    `select
       c.id,
       c.recruiter_id as recruiterId,
       c.name,
       c.approval_status as approvalStatus,
       c.created_at as createdAt,
       c.updated_at as updatedAt,
       r.user_id as recruiterUserId,
       u.name as recruiterName,
       u.email as recruiterEmail
     from companies c
     inner join recruiters r on r.id = c.recruiter_id
     inner join \`user\` u on u.id = r.user_id
     where c.id = ?`,
    [id]
  );

  return rows[0] ?? null;
}

export async function listCompanies(status = null) {
  const params = [];
  let where = '';

  if (status) {
    where = 'where c.approval_status = ?';
    params.push(status);
  }

  const [rows] = await db.query(
    `select
       c.id,
       c.recruiter_id as recruiterId,
       c.name,
       c.approval_status as approvalStatus,
       c.created_at as createdAt,
       c.updated_at as updatedAt,
       r.user_id as recruiterUserId,
       u.name as recruiterName,
       u.email as recruiterEmail
     from companies c
     inner join recruiters r on r.id = c.recruiter_id
     inner join \`user\` u on u.id = r.user_id
     ${where}
     order by field(c.approval_status, 'pending', 'rejected', 'approved'),
              c.created_at desc`,
    params
  );

  return rows;
}
